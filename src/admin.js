(function (dcm) {
  'use strict';
  const esc = dcm.escapeHTML;
  const actions = { suspend: 'Suspend', restore: 'Restore', revoke: 'End sessions' };

  dcm.renderAdmin = async (root, account) => {
    if (!account.isAdmin) return;
    root.innerHTML = '<div id="admin-console"><p role="status">Loading accounts and settings…</p></div>';
    const panel = root.querySelector('#admin-console');
    const current = () => account.isAdmin && panel === root.querySelector('#admin-console');
    const find = selector => panel.querySelector(selector);
    let data;
    try {
      data = await account.admin({ operation: 'dashboard' });
    } catch (error) {
      if (!current()) return;
      panel.innerHTML = '<p role="alert"></p><button class="btn secondary" type="button">Try again</button>';
      find('p').textContent = error.message;
      find('button').onclick = () => dcm.renderAdmin(root, account);
      return;
    }
    if (!current()) return;
    const { site } = data;
    const day = dcm.dayKey();
    const options = [...dcm.challenges].sort((a, b) => a.title.localeCompare(b.title))
      .map(c => `<option value="${esc(c.id)}">${esc(c.title)} · ${esc(c.difficulty)}</option>`).join('');
    panel.innerHTML = `
      <section class="admin-settings" aria-labelledby="practice-settings">
        <h2 id="practice-settings">Practice settings</h2>
        <form id="admin-settings" method="post">
          <label class="consent"><input type="checkbox" name="signupOpen">Allow new accounts</label>
          <label>Announcement
            <textarea name="notice" maxlength="240" rows="3" placeholder="Write a message for signed-in learners" aria-describedby="notice-help"></textarea>
          </label>
          <p id="notice-help" class="subtle">Up to 240 characters. Leave blank to remove it.</p>
          <label>Today’s quest
            <select name="challenge" aria-describedby="quest-help">
              <option value="">Automatic · ${esc(dcm.daily(day).title)}</option>${options}
            </select>
          </label>
          <p id="quest-help" class="subtle">Learners see the quest in their chosen language. The rotation resumes tomorrow.</p>
          <button class="btn primary" type="submit">Save settings</button>
          <p role="status"></p>
        </form>
      </section>
      <section class="admin-users" aria-labelledby="user-heading">
        <div class="admin-tools">
          <h2 id="user-heading">Accounts</h2>
          <button id="refresh-users" class="text-link" type="button">Refresh accounts</button>
        </div>
        <p id="user-summary" class="subtle"></p>
        <input type="search" id="user-search" placeholder="Search by username" aria-label="Search by username">
        <p id="user-status" role="status"></p>
        <ul id="user-list"></ul>
      </section>`;
    const form = find('#admin-settings');
    const fields = form.elements;
    const message = form.querySelector('[role="status"]');
    fields.signupOpen.checked = site.signupOpen;
    fields.notice.value = site.notice;
    fields.challenge.value = site.day === day ? site.challenge : '';
    let revision = site.revision;
    form.onsubmit = async event => {
      event.preventDefault();
      const save = form.querySelector('button');
      if (save.disabled) return;
      if (dcm.dayKey() !== day) {
        message.textContent = 'The date changed. Reload this page to set today’s quest.';
        return;
      }
      save.disabled = true;
      message.textContent = 'Saving…';
      try {
        const result = await account.admin({ operation: 'settings', revision, day,
          signupOpen: fields.signupOpen.checked, notice: fields.notice.value, challenge: fields.challenge.value });
        revision = result.site.revision;
        message.textContent = 'Saved. Learners will see changes on their next visit or refresh.';
      } catch (error) {
        message.textContent = error.message;
      } finally { save.disabled = false; }
    };

    const list = find('#user-list');
    const search = find('#user-search');
    const status = find('#user-status');
    const refresh = find('#refresh-users');
    let users = data.users;
    function renderList() {
      const learners = users.filter(u => !u.isAdmin);
      const count = learners.length;
      const suspended = learners.filter(u => u.suspended).length;
      const sessions = users.reduce((total, u) => total + u.sessions, 0);
      find('#user-summary').textContent = `${count} learner${count === 1 ? '' : 's'} · ${suspended} suspended · ${sessions} active session${sessions === 1 ? '' : 's'}`;
      const query = search.value.trim().toLowerCase();
      list.innerHTML = users.filter(u => u.username.includes(query)).map(u => {
        const name = esc(u.username);
        const button = op => `<button class="btn secondary" type="button" data-operation="${op}" data-target="${name}"
          aria-label="${actions[op]}${op === 'revoke' ? ' for' : ''} ${name}">${actions[op]}</button>`;
        const controls = u.isAdmin ? (u.username === account.username ? '<a class="inline-link" href="#login">Your account</a>' : '') :
          u.suspended ? button('restore') : (u.sessions ? button('revoke') : '') + button('suspend');
        return `<li>
          <div><strong>${name}</strong>${u.isAdmin ? ' · Admin' : u.suspended ? ' · Suspended' : ''}
            <p class="subtle">${esc(u.language)} · ${u.solved} solved · ${u.sessions} session${u.sessions === 1 ? '' : 's'}</p>
          </div>
          <div class="user-controls">${controls}</div>
        </li>`;
      }).join('') || '<li>No accounts match that username.</li>';
    }
    async function change(operation, target) {
      if (refresh.disabled) return;
      if (operation === 'suspend' && !window.confirm(`Suspend ${target} and sign them out on all devices? Their progress will be kept.`)) return;
      if (operation === 'revoke' && !window.confirm(`Sign ${target} out on all devices? They can sign in again.`)) return;
      refresh.disabled = true;
      status.textContent = 'Updating accounts…';
      let updated = false;
      try {
        if (operation) {
          await account.admin({ operation, target });
          updated = true;
        }
        if (!current()) return;
        users = (await account.admin({ operation: 'dashboard' })).users;
        if (!current()) return;
        renderList();
        status.textContent = updated ? `Account updated for ${target}.` : 'Accounts refreshed.';
        if (updated) search.focus({ preventScroll: true });
      } catch (error) {
        status.textContent = (updated ? 'Change saved. Refresh accounts to see it. ' : '') + error.message;
      } finally { refresh.disabled = false; }
    }
    list.onclick = event => {
      const button = event.target.closest('button[data-operation]');
      if (button) return change(button.dataset.operation, button.dataset.target);
    };
    refresh.onclick = () => change();
    search.oninput = renderList;
    renderList();
  };
})(globalThis.DeComplieMe);
