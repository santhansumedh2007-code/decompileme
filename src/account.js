(function (dcm) {
  const esc = dcm.escapeHTML;

  dcm.createAccount = ({ changed, siteChanged, notify, preferredLanguage }) => {
    const panel = document.querySelector('#account-content');
    const local = location.protocol === 'file:';
    const loopback = location.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(location.hostname);
    const canConnect = location.protocol === 'https:' || loopback;
    let status = canConnect ? 'checking' : 'offline';
    let active = null;
    let pending = Promise.resolve();
    let generation = 0;
    let busy = false;
    let syncFailed = false;
    let signupOpen = true;
    let signupRequest;
    let expiryTimer;
    let resendTimer;
    const channel = canConnect && typeof window.BroadcastChannel === 'function'
      ? new window.BroadcastChannel('decomplieme-sessions') : null;
    if (channel) channel.onmessage = checkSession;

    async function request(body, practice = false) {
      const result = await fetch('/api/account' + (practice ? '?practice=1' : ''), {
        method: body ? 'POST' : 'GET',
        cache: 'no-store', credentials: 'same-origin', redirect: 'error', referrerPolicy: 'same-origin',
        ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
      });
      const data = await result.json().catch(() => ({}));
      if (!result.ok) {
        const error = new Error(data.error || (result.status === 429 ? 'Please wait a minute before trying again.' : 'Please try again.'));
        error.status = result.status;
        throw error;
      }
      if (body?.action === 'register' || body?.action === 'requestAdminCode') {
        if (!data.ticket) throw new Error('No verification ticket.');
      } else if (!['save', 'admin'].includes(body?.action) && !Object.hasOwn(data, 'account')) throw new Error('Account server unavailable.');
      if (practice && data.account && !data.practice) throw new Error('Challenge library unavailable.');
      return data;
    }
    function setAccount(data, reason) {
      dcm.setPractice(data.account ? data.practice : null);
      generation++;
      clearTimeout(expiryTimer);
      signupRequest = null;
      signupOpen = data.site?.signupOpen ?? data.signupOpen ?? active?.site?.signupOpen ?? signupOpen;
      active = data.account ? { username: data.account, revision: data.revision, isAdmin: data.isAdmin === true,
        canClaimAdmin: data.canClaimAdmin === true, site: data.site } : null;
      if (active) expiryTimer = setTimeout(expire, data.expiresIn * 1000);
      syncFailed = false;
      changed(active ? dcm.restore(JSON.stringify(data.player)) : null, reason);
      if (reason === 'signin' || reason === 'signout') channel?.postMessage('changed');
    }
    function expire() {
      if (!active) return;
      setAccount({ account: null }, 'expired');
      notify('Your session ended. Sign in again to continue.');
    }
    async function checkSession() {
      if (!active || busy) return;
      const session = active;
      try {
        const data = await request();
        if (active !== session) return;
        if (data.account !== session.username || (data.isAdmin === true) !== session.isAdmin) return expire();
        updateSite(data.site);
      } catch { /* The local expiry timer stays active while offline. */ }
    }
    function updateSite(site) {
      if (site && site.revision > (active.site?.revision ?? -1)) {
        active.site = site;
        siteChanged();
      }
    }
    async function admin(fields) {
      const session = active;
      if (!session?.isAdmin) throw new Error('Administrator access required.');
      try {
        const result = await request({ ...fields, action: 'admin', account: session.username });
        if (active !== session) throw new Error('Session changed.');
        updateSite(result.site);
        return result;
      } catch (error) {
        if (active === session && (error.status === 401 ||
            (error.status === 403 && fields.operation === 'dashboard'))) expire();
        throw new Error(notifyIssue(error));
      }
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkSession(); });
    window.addEventListener('pageshow', event => { if (event.persisted) checkSession(); });
    function notifyIssue(error) {
      return error.status ? error.message : 'Could not connect to DeComplieMe. Please try again.';
    }
    async function init() {
      if (!canConnect) return;
      status = 'checking';
      const version = generation;
      try {
        const data = await request(null, true);
        if (version !== generation) return;
        status = 'ready';
        signupOpen = data.signupOpen !== false;
        if (data.account || active) return setAccount(data, 'restore');
      } catch { status = 'offline'; }
      if (!document.querySelector('#login').hidden) render();
    }

    function save(player) {
      const session = active;
      if (!session) return;
      const state = dcm.restore(JSON.stringify(player));
      pending = pending.then(async () => {
        if (active !== session) return;
        try {
          const result = await request({ action: 'save', account: session.username, player: state, revision: session.revision });
          session.revision = result.revision;
          syncFailed = false;
        } catch (error) {
          if (active !== session) return;
          if (error.status === 401) expire();
          else syncFailed = true;
          notify(error.status ? error.message : 'Progress could not sync. Check your connection before leaving.');
        }
      });
    }

    async function leave(action, password, newPassword) {
      if (!active || busy) return;
      busy = true;
      try {
        await pending;
        if (!active) return;
        const result = await request({ action, account: active.username, password, newPassword });
        setAccount(result, 'signout');
        notify({ logout: 'Signed out', delete: 'Account deleted', password: 'Passphrase changed. Sign in again.' }[action]);
      } catch (error) {
        if (error.status === 401) return expire();
        const message = notifyIssue(error);
        const field = panel.querySelector('#account-alert');
        if (field && location.hash === '#login') field.textContent = message;
        else notify(message);
      } finally { busy = false; }
    }

    function invitationForm() {
      const verify = !!active.adminTicket;
      return `<form id="activate-admin" method="post" aria-labelledby="invite-title">
        <h2 id="invite-title">Activate admin access</h2>
        ${verify ? `<p role="status">We sent a six-digit code to the invited admin email. Enter it within 10 minutes. This will sign out your other sessions and keep your progress.</p>
          <label>Admin code<input type="text" name="code" inputmode="numeric" autocomplete="one-time-code"
            pattern="[0-9]{6}" minlength="6" maxlength="6" placeholder="000000" required></label>` :
          `<p>Confirm your passphrase to send a one-time code to the email configured by the site owner.</p>
          <input type="hidden" name="username" autocomplete="username" value="${esc(active.username)}">
          <label>Current passphrase<input name="password" type="password" autocomplete="current-password" minlength="15" maxlength="128" required></label>`}
        <div role="alert"></div>
        <button type="submit" class="btn primary">${verify ? 'Verify and open dashboard' : 'Email me an admin code'}</button>
        ${verify ? '<button id="restart-admin" type="button" class="inline-link">Request another code</button>' : ''}
      </form>`;
    }

    function bindInvitation() {
      const form = panel.querySelector('#activate-admin');
      const session = active;
      const restart = form.querySelector('#restart-admin');
      if (restart) restart.onclick = () => {
        if (busy) return;
        delete session.adminTicket;
        render();
        panel.querySelector('#activate-admin [name="password"]').focus();
      };
      form.onsubmit = async event => {
        event.preventDefault();
        if (busy || active !== session) return;
        const account = session.username;
        const ticket = session.adminTicket;
        const body = ticket ? { action: 'claimAdmin', account, ticket, code: form.elements.code.value }
          : { action: 'requestAdminCode', account, password: form.elements.password.value };
        form.reset();
        const result = await submitRequest(form.querySelector('button[type="submit"]'), body);
        if (!result || active !== session) return;
        if (ticket) {
          setAccount(result, 'signin');
          notify('Admin access activated');
        } else {
          session.adminTicket = result.ticket;
          if (!document.querySelector('#login').hidden) {
            render();
            panel.querySelector('#activate-admin [name="code"]').focus();
          }
        }
      };
    }

    function render() {
      clearTimeout(resendTimer);
      const signup = location.hash.split('?')[0] === '#signup';
      const heading = signup ? 'Create account' : 'Sign in';
      if (status !== 'ready') {
        panel.innerHTML = `<h1>${heading}</h1>${status === 'checking' ? '<p role="status">Connecting to DeComplieMe…</p>' : local ?
          '<p>Sign-in requires the account server. In the DeComplieMe folder, run <code>npm run dev</code> and open the local site.</p><a class="btn primary" href="http://127.0.0.1:5173/#login">Open local sign-in</a>' :
          '<p role="status">The account server is unavailable. Sign-in is required to practice.</p><button class="btn secondary" id="reconnect">Try again</button>'}
          <a class="inline-link" href="#home">Back to home</a>`;
        const reconnect = panel.querySelector('#reconnect');
        if (reconnect) reconnect.onclick = () => { init(); render(); };
        return;
      }
      if (active) {
        panel.innerHTML = `<h1>Your account</h1>
          <p>Signed in as <strong>${esc(active.username)}</strong>. ${syncFailed ? 'Some changes could not sync. Refresh to see the saved version.' : 'Your progress is saved to this account.'}</p>
          ${active.isAdmin ? '<a class="btn primary" href="#admin">Admin dashboard</a>' : ''}
          ${active.canClaimAdmin ? invitationForm() : ''}
          <button class="btn secondary" data-action="profile">Edit profile · ${preferredLanguage()}</button>
          <a class="btn primary" href="#progress">View progress</a>
          <button class="btn secondary" data-action="logout">Sign out</button>
          <details class="delete-account">
            <summary>Change passphrase</summary>
            <p>Choose a new passphrase of 15–128 characters. Changing it signs you out on every device.</p>
            <form id="change-password" method="post">
              <input type="hidden" name="username" autocomplete="username" value="${esc(active.username)}">
              <label>Current passphrase<input type="password" name="password" maxlength="128" autocomplete="current-password" required></label>
              <label>New passphrase<input type="password" name="newPassword" minlength="15" maxlength="128" autocomplete="new-password" required></label>
              <button class="btn secondary" type="submit">Change passphrase</button>
            </form>
          </details>
          <details class="delete-account">
            <summary>Delete account</summary>
            <p>This permanently deletes your account, saved progress and sessions. Messages you sent are separate.</p>
            <form id="remove-account" method="post" autocomplete="off">
              <label>Confirm passphrase<input type="password" name="password" maxlength="128" autocomplete="current-password" required></label>
              <button class="btn secondary danger" type="submit">Permanently delete account</button>
            </form>
          </details><div id="account-alert" role="alert"></div>`;
        if (active.canClaimAdmin) bindInvitation();
        const change = panel.querySelector('#change-password');
        change.onsubmit = event => {
          event.preventDefault();
          const { password, newPassword } = change.elements;
          leave('password', password.value, newPassword.value);
          change.reset();
        };
        const remove = panel.querySelector('#remove-account');
        remove.onsubmit = event => {
          event.preventDefault();
          const password = remove.elements.password.value;
          remove.reset();
          leave('delete', password);
        };
        return;
      }
      if (signup && !signupOpen) {
        panel.innerHTML = '<h1>Registration paused</h1><p>New accounts are temporarily unavailable. You can still sign in or explore Community.</p>' +
          '<a class="btn primary" href="#login">Sign in</a><a class="inline-link" href="#community">Visit Community</a>';
        return;
      }
      if (signup && signupRequest) return renderVerification();
      panel.innerHTML = `<h1>${heading}</h1>
        <p>${signup ? 'Choose your username and practice language. We’ll email you a code to verify your address.' : 'Sign in to open challenges, your daily quest and saved progress.'}</p>
        <form id="credentials" method="post">
          <label>Username
            <input name="username" type="text" required pattern="[A-Za-z0-9_]{3,24}" minlength="3" maxlength="24"
              autocomplete="username" spellcheck="false" autocapitalize="none" aria-describedby="username-help">
          </label>
          <p id="username-help">Use 3–24 characters from A–Z, a–z, 0–9 or underscore. Capitalization doesn’t matter.</p>
          ${signup ? `<label>Email address
            <input name="email" type="email" required maxlength="254" autocomplete="email" spellcheck="false" autocapitalize="none">
          </label>
          <label>Practice language
            <span class="select"><select name="language" required aria-describedby="language-help">${dcm.languageOptions(preferredLanguage())}</select></span>
          </label>
          <p id="language-help">Every challenge starts in this language. Change it anytime in your profile.</p>
          <label class="consent"><input type="checkbox" name="agree" required>
            <span>I am 18 or older, agree to the <a href="#terms" class="inline-link">Terms of Service</a> and understand how my information is used under the <a class="inline-link" href="#privacy">Privacy Policy</a>.</span></label>` :
          `<label>Passphrase<input name="password" type="password" required minlength="${loopback ? 12 : 15}" maxlength="128" autocomplete="current-password"></label>`}
          <div id="auth-message" role="alert"></div>
          <button class="btn primary" type="submit">${signup ? 'Email me a code' : 'Sign in'}</button>
        </form>
        <p>${signup ? 'Already registered? <a class="inline-link" href="#login">Sign in</a>' :
          'New to DeComplieMe? <a class="inline-link" href="#signup">Create account</a>'}</p>`;
      const form = panel.querySelector('#credentials');
      form.onsubmit = async event => {
        event.preventDefault();
        const username = form.elements.username.value.trim();
        const body = signup ? { action: 'register', username, email: form.elements.email.value.trim(),
          language: form.elements.language.value, agree: form.elements.agree.checked }
          : { action: 'login', username, password: form.elements.password.value };
        const response = await submitRequest(form.querySelector('button'), body);
        if (!response) return;
        form.reset();
        if (signup) startVerification(body, response);
        else signIn(response);
      };
    }
    async function submitRequest(button, body) {
      if (busy) return;
      const alert = button.form?.querySelector('[role="alert"]') || panel.querySelector('[role="alert"]');
      const label = button.textContent;
      busy = true;
      button.disabled = true;
      button.textContent = { login: 'Signing in…', register: 'Sending code…', verify: 'Verifying…',
        requestAdminCode: 'Sending code…', claimAdmin: 'Verifying…' }[body.action];
      alert.textContent = '';
      try {
        if (body.action === 'claimAdmin') await pending;
        return await request(body, ['login', 'verify', 'claimAdmin'].includes(body.action));
      } catch (error) {
        alert.textContent = notifyIssue(error);
        if (body.action === 'login') {
          const field = panel.querySelector('[name="password"]');
          if (field) { field.value = ''; field.focus(); }
        }
        if (body.action === 'verify' || body.action === 'claimAdmin') panel.querySelector('[name="code"]')?.focus();
        if (body.action === 'requestAdminCode') panel.querySelector('#activate-admin [name="password"]')?.focus();
      } finally {
        busy = false;
        button.disabled = false;
        button.textContent = label;
      }
    }
    function signIn(data) {
      setAccount(data, 'signin');
      notify('Signed in');
    }
    function startVerification(details, { ticket, expiresIn, resendAfter }) {
      signupRequest = { details, ticket, expiresAt: Date.now() + expiresIn * 1000,
        resendAt: Date.now() + resendAfter * 1000 };
      if (location.hash.split('?')[0] !== '#signup') return;
      render();
      panel.querySelector('[name="code"]').focus();
    }
    function renderVerification() {
      const current = signupRequest;
      const { details, ticket, expiresAt, resendAt } = current;
      panel.innerHTML = `<h1>Check your email</h1>
        <p role="status">We sent a six-digit code to <strong>${esc(details.email)}</strong>. Use the latest code within 10 minutes.</p>
        <form id="verify-email" method="post">
          <input type="hidden" name="username" value="${esc(details.username)}" autocomplete="username">
          <label>Verification code
            <input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required minlength="6" maxlength="6" placeholder="000000">
          </label>
          <label>Create a passphrase
            <input name="password" type="password" minlength="15" maxlength="128" required autocomplete="new-password" aria-describedby="password-help">
          </label>
          <p id="password-help">Use 15–128 characters. Save your username and passphrase in a password manager. Email recovery is unavailable.</p>
          <div id="auth-message" role="alert"></div>
          <button type="submit" class="btn primary">Verify and create account</button>
        </form>
        <div class="actions">
          <button type="button" id="resend" class="text-link">Resend code</button>
          <button type="button" id="change-email" class="text-link">Change details</button>
        </div>`;
      const form = panel.querySelector('#verify-email');
      const resend = panel.querySelector('#resend');
      const change = panel.querySelector('#change-email');
      const submit = form.querySelector('button');
      const tick = () => {
        if (current !== signupRequest || panel.querySelector('#resend') !== resend) return;
        const seconds = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
        resend.disabled = seconds > 0;
        resend.textContent = seconds ? `Resend in ${seconds}s` : 'Resend code';
        if (Date.now() >= expiresAt) {
          submit.disabled = true;
          panel.querySelector('[role="alert"]').textContent = 'Your code expired. Request a new code to continue.';
        } else {
          resendTimer = setTimeout(tick, seconds ? 1000 : expiresAt - Date.now());
        }
      };
      tick();
      change.onclick = () => {
        if (busy) return;
        signupRequest = null;
        render();
        const fields = panel.querySelector('#credentials').elements;
        fields.username.value = details.username;
        fields.email.value = details.email;
        fields.language.value = details.language;
        fields.email.focus();
      };
      resend.onclick = async () => {
        const result = await submitRequest(resend, details);
        if (result) startVerification(details, result);
      };
      form.onsubmit = async event => {
        event.preventDefault();
        const data = await submitRequest(submit, { ...details, action: 'verify', ticket,
          password: form.elements.password.value, code: form.elements.code.value });
        if (data) {
          form.reset();
          signIn(data);
        }
      };
    }
    return {
      init, save, admin, render, logout: () => leave('logout'),
      get username() { return active?.username; },
      get isAdmin() { return active?.isAdmin === true; },
      get canClaimAdmin() { return active?.canClaimAdmin === true; },
      get site() { return active?.site; },
      get syncFailed() { return syncFailed; }
    };
  };
})(globalThis.DeComplieMe);
