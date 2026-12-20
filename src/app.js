(() => {
  'use strict';
  const dcm = globalThis.DeComplieMe;
  const { modes, skills, challenges, escapeHTML: esc } = dcm;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const dialog = $('#dialog');
  const filters = $('#filters');
  const navigation = $('#navigation');
  let user = dcm.restore();
  let destination;
  const account = dcm.createAccount({
    notify,
    siteChanged() {
      renderNotice();
      renderDaily();
    },
    preferredLanguage: () => user.language,
    changed(player, reason) {
      user = player || dcm.restore();
      if (dialog.open) dialog.close();
      dailyItem = null;
      currentPool = null;
      if (!player) {
        previousFocus = null;
        filters.reset();
        for (const id of ['dialog', 'report', 'daily-workspace', 'results', 'modes', 'pagination',
          'library-score', 'results-count', 'thread', 'topic-list', 'account-content']) $('#' + id).replaceChildren();
        for (const id of ['topic-mode', 'topic-skill', 'topic-language', 'topic-search', 'older-topics', 'more-topics']) {
          const el = $('#' + id);
          el.oninput = el.onchange = el.onclick = null;
        }
      }
      // Render once so following a discussion link through signup keeps its dialog open.
      if (reason === 'signin' || reason === 'signout') {
        const landing = account.isAdmin ? '#admin' : account.canClaimAdmin ? '#login' : '#home';
        const target = reason === 'signin' ? destination || landing : '#home';
        history.replaceState(null, '', target);
      }
      destination = null;
      refreshPlayer();
      route(reason === 'restore' ? undefined : true);
    }
  });
  let page;
  let libraryPage = 1;
  let dailyItem;
  let activeDefault;
  let currentPool;
  let toastTimeout;
  const policyTitles = { privacy: 'Privacy Policy', cookies: 'Cookie Policy', terms: 'Terms of Service', contact: 'Contact DeComplieMe' };
  let previousFocus;

  const icons = {
    arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
    diagonal: '<path d="M5 19 19 5M6.5 5H19v12.5"/>',
    fire: '<path d="M12 22c-5 0-8-3-8-8a11 11 0 0 1 3-7c0 3 1 4 2 5 3-3 4-6 3-10 4 2 8 7 8 12 0 4-3 8-8 8Z" fill="var(--accent)"/><path d="M9.5 21c-1-3 .5-4.5 2.5-7 2.5 3 3 5 2.5 7"/>',
    bolt: '<path d="M13 2 3 14h7l-1 8 12-13h-8l1-7Z" fill="var(--accent)"/>',
    settings: '<path d="M3 7h3m4 0h11M3 17h10m4 0h4"/><circle cx="8" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
    play: '<path d="M5 4.4A1.8 1.8 0 0 1 7.7 3l12 7.5a1.8 1.8 0 0 1 0 3l-12 7.5A1.8 1.8 0 0 1 5 19.6Z" fill="currentColor" stroke="none"/>',
    book: '<path d="M12 6C9 4 6 4 2 4v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2Zm0 0v15"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    done: '<circle cx="12" cy="12" r="9.5"/><path d="m8 12 3 3 5-6"/>',
    close: '<path d="m6 6 12 12m0-12L6 18"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M7 3v4m10-4v4M8 14h2m4 0h2m-8 3h2"/>',
    search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
    bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/>',
    chart: '<path d="M4 20v-6m8 6V4m8 16V9" stroke-width="3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    bulb: '<path d="M9 18v-2a7 7 0 1 1 6 0v2ZM10 21h4"/>',
    code: '<path d="m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16"/>',
    pencil: '<path d="m3 21 5-1L21 7l-4-4L4 16ZM14 6l4 4"/>'
  };
  const sprites = {
    avatar: '<path fill="var(--ink)" d="M6 1h6v1h2v2h1v3h-1v5h-1v1h2v3H1v-2h1v-2H1V7h1V5h1V4h1V3h2Z"/><path fill="var(--hood)" d="M6 2h6v1h1v1h1v2h-2v1h1v4h-1v1h-1v1H4v-1H3v-1H2V7h1V5h2V4h1Z"/><path fill="var(--paper)" d="M6 2h5v1H7v1H6v1H5v1H4v1H3V5h1V4h2ZM3 8h1v3H3Z"/><path fill="var(--ink)" d="M5 6h4v1h2v1h1v3h-2v1H5v-1H4V7h1Z"/><path fill="var(--mint)" d="M5 8h1v2H5Zm4 0h1v2H9Z"/><path fill="var(--hood)" d="M5 13h6v-1h2v2h-2v2H2v-2h3Z"/><path fill="var(--paper)" d="M4 13h6v1H9v1H6v-1H4Z"/>'
  };
  function icon(name) {
    if (sprites[name]) return `<svg aria-hidden="true" class="pixel pixel-${name}" viewBox="0 0 16 16" shape-rendering="crispEdges">${sprites[name]}</svg>`;
    return `<svg aria-hidden="true" class="icon ${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
  }
  $$('[data-icon]').forEach(node => { node.outerHTML = icon(node.dataset.icon); });

  function notify(message) {
    $('#notice').textContent = message;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => { $('#notice').textContent = ''; }, 2700);
  }
  function save() {
    if (!account.username) return;
    account.save(user);
    refreshPlayer();
  }

  function storageText() {
    return account.syncFailed ? 'Some changes could not sync.' : 'Progress syncs to your DeComplieMe account.';
  }

  function renderNotice() {
    const notice = $('#site-notice');
    notice.textContent = account.site?.notice || '';
    notice.hidden = !notice.textContent;
  }

  function refreshPlayer() {
    const signedIn = !!account.username;
    renderNotice();
    $$('[data-admin]').forEach(el => { el.hidden = !account.isAdmin; });
    $$('[data-private]').forEach(el => { el.hidden = !signedIn; });
    $$('[data-public]').forEach(el => { el.hidden = signedIn; });
    if (!signedIn) {
      activeDefault = null;
      $('#avatar').replaceChildren();
      $('#username').textContent = '';
      $('#profile-toggle').setAttribute('aria-label', 'Your profile');
      $('#xp').textContent = '0 XP';
      $('#streak').textContent = '0';
      $('.stats-link').setAttribute('aria-label', 'Your streak and experience');
      return;
    }
    if (activeDefault !== user.language) {
      activeDefault = user.language;
      $('#home-language').value = user.language;
      const params = new URLSearchParams(location.hash.split('?')[1]);
      if (page === 'challenges' && !dcm.validLanguage(params.get('language'))) filters.elements.language.value = user.language;
      if (page === 'community' && !params.has('topic')) dcm.community.render(params.toString(), user.language);
      renderDaily(user.language);
    }
    const { streak, xp } = dcm.score(user);
    $('#avatar').innerHTML = icon('avatar');
    $('#avatar').dataset.tint = user.tint;
    $('#username').textContent = user.name;
    $('#profile-toggle').setAttribute('aria-label', 'Profile for ' + account.username);
    $('#xp').textContent = xp + ' XP';
    $('#streak').textContent = streak;
    $('.stats-link').setAttribute('aria-label', `${streak} day streak, ${xp} experience points. View progress`);
    $('#start-label').textContent = dcm.solvedCount(user, user.language) ? 'Keep practicing' : 'Start practicing';
    $('#modes').innerHTML = Object.entries(modes).map(([id, mode]) =>
      `<a href="#challenges?mode=${id}" class="mode-card ${id}">
        <span class="corner" aria-hidden="true">${icon('diagonal')}</span>
        <span class="landscape" aria-hidden="true"></span>
        <div class="mode-copy">
          <h3>${mode.title}</h3>
          <p>${mode.description}</p>
          ${user.solved.length ? meter(id) : ''}
        </div>
      </a>`).join('');
    if (page === 'challenges') renderLibrary();
    if (page === 'progress') renderReport();
    for (const badge of $$('.code-solved')) {
      badge.hidden = !dcm.hasSolved(user, badge.dataset.id, badge.dataset.language);
    }
    for (const button of $$('[data-action="prefer"]')) button.hidden = button.dataset.language === user.language;
    $$('[data-action="save"]').forEach(button => {
      const saved = user.saved.includes(button.dataset.id);
      button.setAttribute('aria-pressed', saved);
      button.title = saved ? 'Remove bookmark' : 'Save challenge';
    });
  }

  function meter(id, group = 'mode') {
    const language = group === 'language' ? id : user.language;
    const items = group === 'language' ? challenges : challenges.filter(c => c[group] === id);
    const completed = items.filter(c => dcm.hasSolved(user, c.id, language)).length;
    return `<div class="mode-count"><span class="meter"><span style="width: ${100 * completed / items.length}%"></span></span>${completed} / ${items.length} solved</div>`;
  }
  function bookmark(item) {
    const saved = user.saved.includes(item.id);
    return `<button type="button" class="icon-btn" data-action="save" data-id="${item.id}"
      aria-pressed="${saved}" title="${saved ? 'Remove bookmark' : 'Save challenge'}"
      aria-label="Save ${esc(item.title)}">${icon('bookmark')}</button>`;
  }
  function xpBadge(item) {
    return `<span class="xp">${icon('bolt')}${dcm.points(item)} XP</span>`;
  }
  function level(item) {
    return `<span class="level ${item.difficulty.toLowerCase()}">${item.difficulty}</span>`;
  }
  function row(item) {
    const solved = dcm.hasSolved(user, item.id, item.language);
    return `<div class="challenge-row ${item.mode}">
      <button class="row-main" data-action="open" data-id="${item.id}" data-language="${item.language}">
        <span class="thumbnail"><span class="landscape"></span></span>
        <span class="row-name">
          <span class="row-title">${esc(item.title)}${solved ? '<span class="solved" aria-label="Solved" title="Solved">' + icon('done') + '</span>' : ''}</span>
          <span class="row-description">${modes[item.mode].title} · ${esc(skills[item.skill])}</span>
        </span>
        <span class="language">${item.language}</span>${level(item)}${xpBadge(item)}
      </button>
      ${bookmark(item)}
    </div>`;
  }
  function filteredItems() {
    const values = Object.fromEntries(new FormData(filters));
    return dcm.library(values.language || user.language).filter(c => dcm.matches(c, values, user));
  }
  function renderPages(number, count) {
    const nav = $('#pagination');
    nav.hidden = count <= 1;
    if (nav.hidden) {
      nav.replaceChildren();
      return;
    }
    const button = (n, text, label) =>
      `<button type="button" data-action="library-page" data-page="${n}" aria-label="${label}"
        ${n === number ? 'aria-current="page"' : ''} ${n < 1 || n > count ? 'disabled' : ''}>${text}</button>`;
    const links = [button(number - 1, '‹', 'Previous page')];
    let previous = 0;
    for (let i = 1; i <= count; i++) {
      if (i > 1 && i < count && Math.abs(i - number) > 1) continue;
      if (previous + 1 < i) links.push('<span aria-hidden="true">…</span>');
      links.push(button(i, i, 'Page ' + i));
      previous = i;
    }
    links.push(button(number + 1, '›', 'Next page'));
    nav.innerHTML = links.join('');
  }
  function renderLibrary() {
    if (!account.username) return;
    const items = filteredItems();
    const { rows, page: number, pages, start } = dcm.paginate(items, libraryPage);
    if (number !== libraryPage) {
      libraryPage = number;
      syncFilters();
    }
    for (const button of $$('#skill-picker button')) {
      button.setAttribute('aria-pressed', button.dataset.skill === filters.elements.skill.value);
    }
    const language = filters.elements.language.value || user.language;
    $('#library-score').textContent = `${dcm.solvedCount(user, language)} of ${challenges.length} solved in ${language}`;
    const range = pages > 1 ? `${start+1}–${start+rows.length} of ` : '';
    $('#results-count').textContent = `${range}${items.length} challenge${items.length === 1 ? '' : 's'}`;
    renderPages(number, pages);
    const isSaved = filters.elements.saved.checked;
    const noSaved = isSaved && !user.saved.length;
    $('#results').innerHTML = items.length ? rows.map(row).join('') :
      `<div class="empty">${icon(noSaved ? 'bookmark' : 'search')}
        <h3>${noSaved ? 'No saved challenges yet' : 'No matches found'}</h3>
        <p>${noSaved ? 'Use the bookmark beside a challenge to save it here.' : 'Try a different search or clear the filters.'}</p>
        <button data-action="clear" class="btn secondary">Show all challenges</button>
      </div>`;
  }
  function syncFilters() {
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(filters)) {
      if (value && !(key === 'language' && value === user.language)) params.set(key, value);
    }
    if (libraryPage > 1) params.set('page', libraryPage);
    try {
      history.replaceState(null, '', '#challenges' + (params.size ? '?' + params : ''));
    } catch { /* File previews can prohibit rewriting the address. Filtering still works. */ }
  }
  function updateFilters() {
    if (!account.username) return;
    libraryPage = 1;
    syncFilters();
    renderLibrary();
  }
  $('#catalog-size').textContent = `${challenges.length} challenges across ${Object.keys(skills).length} skills in ${dcm.languages.length} languages`;
  $('#cover-languages').innerHTML = dcm.languages.map(name =>
    `<li><span class="lang-icon" aria-hidden="true" data-lang="${name}">${dcm.labels[name]}</span>${name}</li>`).join('');
  $('#preview-modes').innerHTML = Object.entries(modes).map(([id, mode]) => {
    const topic = challenges.find(item => item.mode === id);
    return `<a href="${esc(dcm.community.linkFor(topic) + '&mode=' + id)}" class="mode-card ${id}">
        <span class="corner" aria-hidden="true">${icon('diagonal')}</span>
      <span class="landscape" aria-hidden="true"></span>
      <div class="mode-copy">
        <h3>${mode.title}</h3><p>${mode.description}</p>
        <span class="topic-link">View topics ${icon('arrow')}</span>
      </div>
    </a>`;
  }).join('');
  $('#home-language').innerHTML = filters.elements.language.innerHTML = dcm.languageOptions(user.language);
  function setDefault(language) {
    if (!account.username || !dcm.validLanguage(language)) return;
    user.language = language;
    if (page === 'challenges' && filters.elements.language.value !== language) {
      filters.elements.language.value = language;
      updateFilters();
    }
    save();
    if (page === 'login') account.render();
  }
  $('#home-language').onchange = event => {
    setDefault(event.target.value);
    notify('Default language set to ' + user.language);
  };
  $('#skill-picker').innerHTML = Object.entries({ '': 'All skills', ...skills }).map(([id, label]) => {
    const size = id ? challenges.filter(c => c.skill === id).length : challenges.length;
    if (id) filters.elements.skill.add(new Option(label + ' (' + size + ')', id));
    return `<button type="button" data-action="skill" data-skill="${id}" aria-pressed="false">
      ${esc(label)} <span>${size}</span></button>`;
  }).join('');
  Object.entries(modes).forEach(([id, mode]) => filters.elements.mode.add(new Option(mode.title, id)));
  filters.addEventListener('submit', event => event.preventDefault());
  filters.addEventListener('input', updateFilters);

  function renderReport() {
    if (!account.username) return;
    const { streak, xp } = dcm.score(user);
    const recent = user.solved.slice(0, 5).map(id => dcm.variant(id, dcm.lastLanguage(user,id)));
    $('#report').innerHTML = `
      <div class="scores">
        <div>${icon('done')}<strong>${user.solved.length} / ${challenges.length}</strong>Challenges solved</div>
        <div>${icon('bolt')}<strong>${xp} XP</strong>Experience earned</div>
        <div>${icon('fire')}<strong>${streak} day${streak === 1 ? '' : 's'}</strong>Current streak</div>
      </div>
      <p class="subtle">${storageText()} <a class="inline-link" href="#cookies">Data settings</a>. Your overall total and XP count each challenge once, even if you solve it in several languages.</p>
      <div class="section-title"><h2>Progress by language</h2><button class="text-link" data-action="profile">Change default</button></div>
      <div class="skill-progress language-progress">${dcm.languages.map(lang =>
        `<a href="#challenges?language=${encodeURIComponent(lang)}" class="${lang === user.language ? 'preferred' : ''}">
          <h3><span class="lang-icon" data-lang="${lang}">${dcm.labels[lang]}</span>${lang}${lang === user.language ? '<small>Default</small>' : ''}</h3>
          ${meter(lang, 'language')}</a>`).join('')}</div>
      <h2>${user.language} skills</h2>
      <div class="skill-progress">${Object.entries(skills).map(([id, title]) =>
        `<a href="#challenges?skill=${id}"><h3>${esc(title)}</h3>${meter(id, 'skill')}</a>`).join('')}</div>
      <h2>${user.language} practice modes</h2>
      <div class="skills">${Object.entries(modes).map(([id, mode]) =>
        `<a class="skill ${id}" href="#challenges?mode=${id}"><span class="thumbnail"><span class="landscape"></span></span>
          <div><h3>${mode.title}</h3>${meter(id)}</div></a>`).join('')}</div>
      <div class="section-title"><h2>Recently solved</h2><a class="text-link" href="#challenges?saved=1">${icon('bookmark')}Saved (${user.saved.length})</a></div>
      <div class="challenge-list">${recent.length ? recent.map(row).join('') :
        '<div class="empty"><h3>Complete your first challenge</h3><p>Come back here to revisit the problems you’ve solved.</p><button data-action="start" class="btn primary">Start practicing</button></div>'}
      </div>`;
  }

  const closeButton = `<button class="icon-btn" data-action="close" aria-label="Close dialog">${icon('close')}</button>`;
  function openDialog(type, html) {
    if (!dialog.open) previousFocus = document.activeElement;
    dialog.className = type;
    dialog.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $('#dialog-title', dialog).focus({ preventScroll: true });
  }

  function showProfile() {
    if (!account.username) return;
    const colors = ['Spring green', 'Forest green', 'Mint', 'Ivory'];
    openDialog('compact', `<div class="dialog-heading"><h2 id="dialog-title" tabindex="-1">Edit profile</h2>${closeButton}</div>
      <form id="edit-profile">
        <label>Display nickname<input type="text" name="nickname" value="${esc(user.name)}" maxlength="26" autocomplete="off" required></label>
        <label>Default practice language<span class="select"><select name="language" required>${dcm.languageOptions(user.language)}</select>${icon('chevron')}</span></label>
        <fieldset><legend>Choose your hood</legend>
          <div class="avatars">${colors.map((color, i) =>
            `<label><input aria-label="${color}" type="radio" name="tint" value="${i}" ${user.tint === i ? 'checked' : ''}>
              <span class="avatar" data-tint="${i}">${icon('avatar')}</span></label>`).join('')}</div>
        </fieldset>
        <p class="subtle">${storageText()} Choose a nickname to keep your real name private.</p>
        <button class="btn primary" type="submit">Save profile</button>
      </form>`);
    $('#edit-profile').addEventListener('submit', event => {
      event.preventDefault();
      const values = new FormData(event.target);
      user.name = values.get('nickname').trim() || 'Adventurer';
      user.tint = Number(values.get('tint'));
      setDefault(values.get('language') || user.language);
      dialog.close();
      notify('Profile updated');
    });
  }

  function workspace(item, modal) {
    const written = item.mode === 'explain';
    const action = written ? 'Compare explanation' : 'Check answer';
    const key = modal ? 'exercise' : 'daily';
    const options = written
      ? `<textarea aria-label="Your explanation" name="reason" maxlength="2500" rows="5" placeholder="Explain it as if you were reviewing this code with a teammate…" required></textarea>`
      : item.choices.map((choice, index) => `<label class="choice">
        <input type="radio" name="option" value="${index}">
        <span class="letter">${String.fromCharCode(65 + index)}</span>
        <span>${esc(choice)}</span>
      </label>`).join('');
    return `<div class="workshop-head">
        <div>
          <div class="metadata ${item.mode}"><span>${modes[item.mode].title}</span>${level(item)}${xpBadge(item)}</div>
          <h${modal ? 2 : 3} id="${modal ? 'dialog-title' : 'daily-title'}" tabindex="-1">${esc(item.title)}</h${modal ? 2 : 3}>
        </div>
        <div class="utilities">${bookmark(item)}${modal ? closeButton : ''}</div>
      </div>
      <div class="workshop-body">
        <div class="source">
          <div class="file">
            <span class="lang-icon" data-lang="${item.language}">${dcm.labels[item.language]}</span>
            <label class="select code-language"><select aria-label="Challenge language">${dcm.languageOptions(item.language)}</select>${icon('chevron')}</label>
            <span>${esc(skills[item.skill])}</span>
            <span class="solved code-solved" data-id="${item.id}" data-language="${item.language}" ${dcm.hasSolved(user,item.id,item.language) ? '' : 'hidden'}>${icon('done')}Solved</span>
            <button class="text-link make-default" type="button" data-action="prefer" data-language="${item.language}" ${item.language === user.language ? 'hidden' : ''}>Make default</button>
          </div>
          <pre tabindex="0" aria-label="Code snippet"><code>${item.code.split('\n').map((line, index) =>
            `<span class="line" data-line="${index + 1}">${dcm.highlight(line)}</span>`).join('\n')}</code></pre>
          <div class="trace-steps" hidden></div>
        </div>
        <div class="response">
          <form class="answer-form">
            <fieldset class="answers">
              <legend>${esc(item.prompt)}</legend>
              ${options}
            </fieldset>
            <div class="feedback" role="status"></div>
            <div class="response-actions">
              <button class="btn primary" type="submit" disabled>${action}</button>
              <button type="button" class="text-link" data-hint aria-controls="${key}-hint" aria-expanded="false">${icon('bulb')}Hint</button>
            </div>
            <p class="hint" id="${key}-hint" hidden>${esc(item.hint)}</p>
          </form>
          <div class="review" hidden></div>
        </div>
      </div>`;
  }

  function connectWorkspace(root, item, drafts = new Map()) {
    const form = $('.answer-form', root);
    const response = $('.review', root);
    const hintButton = $('[data-hint]', root);
    const hint = $('.hint', root);
    const submit = $('[type="submit"]', form);
    const feedback = $('.feedback', form);
    const source = $('.source', root);
    const notes = $('.trace-steps', root);
    let reviewing = false;
    let finished = false;
    const language = $('.code-language select', root);
    language.value = item.language;
    language.onchange = () => {
      const next = dcm.variant(item.id, language.value);
      if (!next || next === item) return;
      const value = item.choices ? form.elements.option.value : form.elements.reason.value;
      drafts.set(item.language, finished ? '' : value);
      if (root !== dialog) dailyItem = next;
      root.innerHTML = workspace(next, root === dialog);
      connectWorkspace(root, next, drafts);
      $('.code-language select', root).focus();
    };

    hintButton.onclick = () => {
      hint.hidden = !hint.hidden;
      hintButton.setAttribute('aria-expanded', !hint.hidden);
    };
    form.oninput = () => {
      feedback.textContent = '';
      const value = item.choices ? form.elements.option.value : form.elements.reason.value.trim();
      submit.disabled = !value;
    };
    const draft = drafts.get(item.language);
    if (draft) {
      if (item.choices) $(`input[name="option"][value="${draft}"]`, form).checked = true;
      else form.elements.reason.value = draft;
      form.oninput();
    }

    function walkthrough(index) {
      const [line, note] = item.steps[index];
      notes.hidden = false;
      const lines = $$('.line', source);
      lines.forEach(el => el.classList.toggle('current', Number(el.dataset.line) === line));
      const pre = $('pre', source);
      const active = lines[line - 1];
      if (active.offsetTop < pre.scrollTop || active.offsetTop + active.offsetHeight > pre.scrollTop + pre.clientHeight) {
        pre.scrollTop = active.offsetTop - pre.clientHeight / 2;
      }
      notes.innerHTML = `<div class="walk-controls">
          <button class="text-link" type="button" data-step="-1" ${index === 0 ? 'disabled' : ''}>Back</button>
          <span>Step ${index + 1} of ${item.steps.length}</span>
          <button class="text-link" type="button" data-step="1" ${index === item.steps.length - 1 ? 'disabled' : ''}>Next step</button>
        </div>
        <p aria-live="polite"><strong>Line ${line}</strong> ${esc(note)}</p>`;
      $$('[data-step]', notes).forEach(button => {
        button.onclick = () => {
          const direction = Number(button.dataset.step);
          walkthrough(index + direction);
          const same = $('[data-step="' + direction + '"]', notes);
          (same.disabled ? $('[data-step]:not(:disabled)', notes) : same).focus({ preventScroll: true });
        };
      });
    }

    function reveal() {
      form.hidden = true;
      response.hidden = false;
      walkthrough(0);
    }

    function finish() {
      if (!account.username || finished) return;
      finished = true;
      const earned = dcm.complete(user, item);
      save();
      reveal();
      const answer = item.choices ? item.choices[item.answer] : form.elements.reason.value.trim();
      response.innerHTML = `<h3 class="success" tabindex="-1">${icon('done')}${item.choices ? 'Correct!' : 'Explanation reviewed'} ${earned ? '<span>+' + earned + ' XP</span>' : ''}</h3>
        <div class="your-answer">${esc(answer)}</div>
        <p>${esc(item.solution)}</p>
        <div class="response-actions">
          <button class="btn primary" data-action="next" data-id="${item.id}" data-language="${item.language}">Next challenge</button>
          <button class="text-link" data-again>Try again</button>
        </div>
        <div class="follow-up"><a class="inline-link" href="${dcm.community.linkFor(item)}">Discuss this challenge</a>
          <a class="inline-link" href="#contact">Give feedback</a></div>`;
      $('.success', response).focus();
      $('[data-again]', response).onclick = () => {
        form.reset();
        submit.disabled = true;
        hint.hidden = true;
        hintButton.setAttribute('aria-expanded', 'false');
        editAnswer();
        finished = false;
      };
    }

    function editAnswer() {
      reviewing = false;
      response.hidden = true;
      form.hidden = false;
      notes.hidden = true;
      $$('.line', source).forEach(el => el.classList.remove('current'));
      $('textarea, input', form).focus();
    }

    function compare() {
      reviewing = true;
      reveal();
      response.innerHTML = `<h3 tabindex="-1">Compare your explanation</h3>
        <div class="your-answer">${esc(form.elements.reason.value.trim())}</div>
        <p>${esc(item.solution)}</p>
        <fieldset class="checklist">
          <legend>Check your reasoning</legend>
          ${item.checklist.map(point => `<label><input type="checkbox">${esc(point)}</label>`).join('')}
        </fieldset>
        <div class="response-actions"><button class="btn primary" data-complete disabled>Mark complete</button>
          <button class="text-link" data-edit>Edit answer</button></div>`;
      $('h3', response).focus();
      $('[data-edit]', response).onclick = editAnswer;
      const complete = $('[data-complete]', response);
      $('.checklist', response).onchange = () => {
        complete.disabled = !!$('input:not(:checked)', response);
      };
      complete.onclick = finish;
    }

    form.onsubmit = event => {
      event.preventDefault();
      if (!account.username || finished || reviewing || submit.disabled) return;
      if (item.mode === 'explain') { compare(); return; }
      if (Number(form.elements.option.value) === item.answer) { finish(); return; }
      feedback.textContent = 'Try again. ' + item.hint;
      hint.hidden = true;
      hintButton.setAttribute('aria-expanded', 'false');
      submit.disabled = true;
      form.reset();
      $('input', form).focus({ preventScroll: true });
    };
  }

  function openChallenge(item, pool = challenges) {
    if (!account.username || !item?.code) return;
    currentPool = pool;
    openDialog('workshop', workspace(item, true));
    connectWorkspace(dialog, item);
  }

  function renderDaily(language) {
    if (!account.username) return;
    const date = new Date();
    const day = dcm.dayKey(date);
    const selected = account.site?.day === day && dcm.variant(account.site.challenge, language || user.language);
    const item = selected || dcm.daily(day, language || user.language);
    if (!language && dailyItem?.id === item.id) return;
    if (dailyItem === item) return;
    dailyItem = item;
    $('#today').textContent = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const root = $('#daily-workspace');
    root.innerHTML = workspace(item, false);
    connectWorkspace(root, item);
  }

  function closeMenus() {
    $('#profile-panel').hidden = true;
    $('#profile-toggle').setAttribute('aria-expanded', 'false');
    $('#nav-toggle').setAttribute('aria-expanded', 'false');
    navigation.classList.remove('mobile-open');
  }

  $('#profile-toggle').addEventListener('click', event => {
    if (!account.username) return;
    const opening = $('#profile-panel').hidden;
    closeMenus();
    $('#profile-panel').hidden = !opening;
    event.currentTarget.setAttribute('aria-expanded', opening);
  });
  $('#nav-toggle').addEventListener('click', event => {
    const opening = !navigation.classList.contains('mobile-open');
    closeMenus();
    navigation.classList.toggle('mobile-open', opening);
    event.currentTarget.setAttribute('aria-expanded', opening);
    if (opening) $('a', navigation).focus();
  });
  document.addEventListener('keydown', event => {
    if (!dialog.open && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      const profile = event.target.closest('.profile');
      if (profile || event.target.closest('#navigation')) {
        if (profile && $('#profile-panel').hidden) $('#profile-toggle').click();
        const entries = (profile ? $$('#profile-panel a, #profile-panel button') : $$('a', navigation)).filter(link => !link.hidden);
        const index = entries.indexOf(event.target);
        const position = event.key === 'Home' ? 0 : event.key === 'End' ? entries.length - 1 :
          (index + (event.key === 'ArrowUp' ? -1 : 1) + entries.length) % entries.length;
        event.preventDefault();
        entries[position].focus();
      }
    }
    if (event.key === 'Escape' && !dialog.open) {
      if (!$('#profile-panel').hidden) $('#profile-toggle').focus();
      else if (navigation.classList.contains('mobile-open')) $('#nav-toggle').focus();
      closeMenus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.profile, #navigation, #nav-toggle')) closeMenus();
    if (navigation.classList.contains('mobile-open') && !event.target.closest('#navigation, #nav-toggle')) closeMenus();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.replaceChildren();
    if (previousFocus && !previousFocus.isConnected && previousFocus.dataset?.id) {
      const replacement = $('#'+ page + ' [data-action="open"][data-id="' + previousFocus.dataset.id + '"]');
      (replacement || $('#main')).focus({ preventScroll: true });
    }
  });

  document.addEventListener('click', event => {
    if (!event.target.closest('#profile-toggle, #nav-toggle')) closeMenus();
    const button = event.target.closest('[data-action]');
    if (!button) {
      const link = event.target.closest('a[href^="#"]');
      if (link?.hash === '#main') {
        event.preventDefault();
        $('#main').focus();
        return;
      }
      if (link && link.hash === location.hash && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        if (dialog.open) dialog.close();
        if (link.hash === '#daily') $('#daily').scrollIntoView({ behavior: motion() });
        else window.scrollTo({ top: 0, behavior: motion() });
      }
      return;
    }
    const { action, id } = button.dataset;
    if (!account.username && !['delete', 'confirm-delete', 'junior', 'adult', 'close'].includes(action)) {
      location.hash = '#login';
      return;
    }
    const item = id ? dcm.variant(id, button.dataset.language || user.language) : null;
    switch (action) {
      case 'delete': {
        openDialog('compact', `<div class="dialog-heading"><h2 tabindex="-1" id="dialog-title">Delete older local data?</h2>${closeButton}</div>
          <p>This permanently clears your old guest profile, bookmarks, practice history and storage choice in this browser. Accounts, shared links and messages you have sent are unaffected.</p>
          <div class="actions deletion-actions"><button class="btn secondary" data-action="close">Cancel</button>
          <button class="btn secondary" data-action="confirm-delete">Delete local data</button></div>`);
        break;
      }
      case 'confirm-delete': {
        const cleared = dcm.clearLegacyData();
        $('#contact-form').reset();
        dialog.close();
        notify(cleared ? 'Local DeComplieMe data deleted.' : 'Clear site data in your browser to remove any saved copy.');
        break;
      }
      case 'junior':
      case 'adult':
        $('#age-choice').hidden = true;
        $('#junior-note').hidden = action !== 'junior';
        $('#contact-form').hidden = action !== 'adult';
        if (action === 'junior') $('#junior-note').focus();
        else $('#contact-form select').focus();
        break;
      case 'logout': account.logout(); break;
      case 'start': openChallenge(dcm.next(user)); break;
      case 'profile': showProfile(); break;
      case 'prefer': {
        const picker = $('.code-language select', button.closest('.source'));
        setDefault(button.dataset.language);
        picker.focus();
        notify('Default language set to ' + user.language);
        break;
      }
      case 'open': openChallenge(item, page === 'challenges' ? filteredItems() : challenges); break;
      case 'next': {
        const pool = dialog.open && currentPool?.length > 1 ? currentPool : challenges;
        openChallenge(dcm.next(user, item, pool, item.language), pool);
        break;
      }
      case 'close': dialog.close(); break;
      case 'skill':
        filters.elements.skill.value = button.dataset.skill;
        updateFilters();
        break;
      case 'library-page':
        libraryPage = Number(button.dataset.page);
        renderLibrary();
        syncFilters();
        $('#results-count').focus({ preventScroll: true });
        $('#results-count').scrollIntoView({ block: 'start' });
        break;
      case 'save': {
        const isSaved = user.saved.includes(id);
        user.saved = isSaved ? user.saved.filter(key => key !== id) : [id, ...user.saved];
        save();
        if (!dialog.open) {
          const replacement = $('#'+ page + ' [data-action="save"][data-id="' + id + '"]');
          if (!button.isConnected) (replacement || $('.saved-toggle input')).focus({ preventScroll: true });
          notify(isSaved ? 'Bookmark removed' : 'Challenge saved');
        }
        break;
      }
      case 'clear':
        filters.reset();
        filters.elements.language.value = user.language;
        updateFilters();
        filters.elements.search.focus();
        break;
    }
  });

  function setupContact(query) {
    const form = $('#contact-form');
    const status = $('#message-status');
    const submit = $('#send-message');
    const copy = $('#copy-message');
    const choice = new URLSearchParams(query).get('topic');
    const topic = form.elements.topic;
    const message = form.elements.message;
    // Only offer delivery after Netlify's form detector has registered this form.
    const online = location.protocol === 'https:' && !!$('input[name="form-name"][value="decomplieme-feedback"]', form);
    topic.value = ['issue', 'privacy', 'deletion'].includes(choice) ? choice : 'feedback';
    $('#contact-method').textContent = online
      ? 'Messages go privately to the DeComplieMe site operator. There is no mailing list.'
      : 'Review the draft in your email app before sending. Your email address will be visible to the creator if you send it. You can also copy the message to use elsewhere.';
    copy.hidden = online;
    $('#send-consent input').checked = false;
    const buttonLabel = online ? 'Send message' : 'Open email draft';
    submit.textContent = buttonLabel;
    status.textContent = '';
    const updateHelp = () => {
      $('#message-help').textContent = topic.value === 'deletion'
        ? 'Give the date and a short excerpt of the message to remove. Leave out sensitive details.'
        : 'Do not include personal, payment or login details.';
    };
    updateHelp();
    topic.onchange = updateHelp;
    copy.onclick = () => {
      const body = message.value.trim();
      if (!body) { status.textContent = 'Enter a message first.'; message.focus(); return; }
      dcm.community.copy('DeComplieMe · ' + topic.value + '\n' + body, status, 'Message copied. No message was sent.');
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const body = message.value.trim();
      if (!body) { status.textContent = 'Enter a message first.'; message.focus(); return; }
      if (!$('#send-consent input').checked) { status.textContent = 'Review the consent choice before sending.'; return; }
      if (!online) {
        const recipient = $('#creator-email').getAttribute('href');
        status.textContent = 'Send the draft from your email app. If it did not open, copy your message and use the address above.';
        location.href = dcm.feedbackDraft(recipient, topic.value, body);
        return;
      }
      submit.disabled = true;
      submit.textContent = 'Sending…';
      try {
        const result = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(new FormData(form)).toString()
        });
        if (!result.ok) throw new Error('Delivery failed');
        message.value = '';
        $('#send-consent input').checked = false;
        status.textContent = 'Thank you. Your message was submitted.';
      } catch {
        status.textContent = 'The message could not be sent. Your text is still here. Please try again.';
      } finally {
        submit.disabled = false;
        submit.textContent = buttonLabel;
      }
    };
  }

  const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  function route(event) {
    const [path, query] = location.hash.slice(1).split('?');
    if (dialog.open) dialog.close();
    closeMenus();
    const policy = Object.hasOwn(policyTitles, path);
    const restricted = ['challenges', 'progress', 'daily', 'admin'].includes(path);
    const visible = ['community', 'how-it-works', 'login', 'signup'];
    page = policy || restricted || visible.includes(path) ? path : 'home';
    if (!account.username && restricted) {
      destination = location.hash;
      page = 'login';
    } else if (!['login', 'signup'].includes(page)) destination = null;
    if (page === 'admin' && !account.isAdmin) {
      page = account.canClaimAdmin ? 'login' : 'home';
      history.replaceState(null, '', '#' + page);
      if (!account.canClaimAdmin) notify('Administrator access required. This account has no active invitation.');
    }
    if (page === 'signup' && account.username) page = 'login';
    const primary = policy ? 'policies' : page === 'daily' ? 'home' : page === 'signup' ? 'login' :
      page === 'home' && !account.username ? 'cover' : page;
    for (const id of ['cover', 'how-it-works', 'home', 'challenges', 'progress', 'community', 'policies', 'login', 'admin']) {
      $('#' + id).hidden = id !== primary;
    }
    for (const id of Object.keys(policyTitles)) $('#' + id).hidden = id !== page;
    $$('.policy-nav a').forEach(link => {
      if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    $$('a', navigation).forEach(link => {
      if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const titles = { 'how-it-works': 'How it works', home: 'Practice reading code', daily: 'Daily quest', challenges: 'Challenges', progress: 'My progress', community: 'Community',
      admin: 'Admin dashboard', login: account.username ? 'Your account' : 'Sign in', signup: 'Create account', ...policyTitles };
    document.title = 'DeComplieMe — ' + titles[page];
    if (primary !== 'login') $('#account-content').replaceChildren();
    $('#admin-content').replaceChildren();
    if (page === 'challenges') {
      filters.reset();
      const params = new URLSearchParams(query);
      libraryPage = Number(params.get('page') || 1);
      filters.elements.language.value = dcm.validLanguage(params.get('language')) ? params.get('language') : user.language;
      for (const name of ['skill', 'mode', 'difficulty', 'status', 'search']) {
        const target = filters.elements[name];
        target.value = params.get(name) || '';
        if (target.selectedIndex === -1) target.selectedIndex = 0;
      }
      filters.elements.saved.checked = params.has('saved');
      renderLibrary();
      const exercise = dcm.variant(params.get('exercise'), filters.elements.language.value);
      if (exercise) {
        syncFilters();
        openChallenge(exercise, filteredItems());
        return;
      }
    } else if (page === 'progress') renderReport();
    else if (page === 'admin') dcm.renderAdmin($('#admin-content'), account);
    else if (primary === 'login') account.render();
    else if (page === 'community') dcm.community.render(query, user.language);
    else if (page === 'contact') setupContact(query);
    else if (primary === 'home') renderDaily();
    if (event && page !== 'daily') {
      const heading = $('#' + (policy ? page : primary) + ' h1');
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    if (page === 'community' && query) {
      const target = new URLSearchParams(query).has('note') ? $('#thread h3') : $('#thread h2');
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (page === 'daily') {
      $('#daily-heading').setAttribute('tabindex', '-1');
      if (event) $('#daily-heading').focus({ preventScroll: true });
      $('#daily').scrollIntoView({ block: 'start' });
    }
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }

  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && account.username) { renderDaily(); refreshPlayer(); }
  });
  refreshPlayer();
  account.init();
  route();
})();
