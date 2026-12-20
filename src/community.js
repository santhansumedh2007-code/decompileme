(function (dcm) {
  const { challenges, modes, escapeHTML: esc } = dcm;
  const topics = {
    discount: 'Which tests would prove that the checkout handles both a missing discount and an explicit zero?',
    weekend: 'How would you explain the difference between “or” and “and” with a single Saturday delivery?',
    inventory: 'Should we silently clamp negative stock to zero, or tell someone the shipment was too large?',
    labels: 'What would you change if repeated tags were a problem? Would you do it before or after trimming?',
    playlist: 'What would a safe preview look like if each song were a dictionary instead of a string?',
    cart: 'Which smallest possible cart exposes this bug? How would you avoid handling indices altogether?',
    checkpoints: 'How would you remove the continue statement while keeping the same log?',
    counts: 'What should happen if a missing page name appears in the list?',
    rank: 'Can you find three scores that sort correctly by accident? What would make the test more reliable?',
    notes: 'When might a shared list actually be useful? How would you make that choice explicit?',
    buffer: 'If the window had a million entries, how could you update the total without adding them all again?',
    cache: 'What should the wrapper do if the first call throws an error? Would the current code retry?',
    'late-binding': 'Where should each job capture its own value? Compare a default argument with a helper function.',
    snapshot: 'Which parts of the original state can safely stay shared after a theme update?',
    pipeline: 'If C were a timer instead of a microtask, what would change in the output?',
    dedupe: 'Could this generator handle an endless stream? Explain which part might keep growing.'
  };
  for (const item of challenges) if (item.topic) topics[item.id] = item.topic;
  const maxNotes = 8;
  const maxLength = 360;
  function fromQuery(query, preferred) {
    const params = new URLSearchParams(query);
    // Existing shared links used each challenge's original language.
    const language = dcm.validLanguage(params.get('language')) ? params.get('language') : params.has('topic') ? undefined : preferred;
    const item = dcm.variant(params.get('topic'), language) || dcm.library(language)[0];
    const notes = params.getAll('note').slice(0, maxNotes)
      .map(note => note.trim().slice(0, maxLength)).filter(Boolean);
    return { item, notes };
  }
  function linkFor(item, notes = []) {
    const params = new URLSearchParams({ topic: item.id, language: item.language });
    for (const note of notes.slice(0, maxNotes)) params.append('note', note.trim().slice(0, maxLength));
    return '#community?' + params.toString();
  }

  async function copy(text, status, success) {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = success;
    } catch {
      status.innerHTML = '<label>Copy this text manually<textarea readonly rows="3"></textarea></label>';
      const area = status.querySelector('textarea');
      area.value = text;
      area.focus();
      area.select();
    }
  }

  function render(query, preferred) {
    const { item, notes } = fromQuery(query, preferred);
    const language = document.querySelector('#topic-language');
    language.innerHTML = dcm.languageOptions(item.language);
    language.value = item.language;
    const question = item.topic || topics[item.id];
    const panel = document.querySelector('#thread');
    const select = document.querySelector('#topic-mode');
    const list = document.querySelector('#topic-list');
    const skill = document.querySelector('#topic-skill');
    const search = document.querySelector('#topic-search');
    const previous = document.querySelector('#older-topics');
    const next = document.querySelector('#more-topics');
    const local = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
    const webLink = () => location.origin + location.pathname + linkFor(item, notes);
    const params = new URLSearchParams(query);
    search.value = params.get('search') || '';
    skill.innerHTML = '<option value="">All skills</option>' + Object.entries(dcm.skills)
      .map(([value, name]) => `<option value="${value}">${esc(name)}</option>`).join('');
    skill.value = params.get('skill') === item.skill ? item.skill : '';
    select.innerHTML = '<option value="">All modes</option>' + Object.entries(modes)
      .map(([value, mode]) => `<option value="${value}">${mode.title}</option>`).join('');
    select.value = params.get('mode') === item.mode ? item.mode : '';

    const filters = () => {
      const query = new URLSearchParams();
      if (select.value) query.set('mode', select.value);
      if (skill.value) query.set('skill', skill.value);
      if (search.value.trim()) query.set('search', search.value.trim());
      return query.size ? '&' + query : '';
    };
    function renderList(number) {
      const text = search.value.trim().toLowerCase();
      const pool = dcm.library(item.language).filter(c => (!select.value || c.mode === select.value) &&
        (!skill.value || c.skill === skill.value) && c.title.toLowerCase().includes(text));
      const requested = number ?? 1 + Math.floor(Math.max(0, pool.indexOf(item)) / dcm.paginate(pool).size);
      const { rows, start, page, pages } = dcm.paginate(pool, requested);
      const suffix = filters();
      list.innerHTML = rows.map(c =>
        `<a href="${esc(linkFor(c) + suffix)}" class="${c.mode}" ${c === item ? 'aria-current="true"' : ''}>
          <span class="thumbnail"><span class="landscape"></span></span>
          <span>${esc(c.title)}<small>${c.language} · ${esc(dcm.skills[c.skill])}</small></span>
        </a>`).join('') || '<p class="subtle" role="status">No topics match these filters.</p>';
      list.scrollTop = list.scrollLeft = 0;
      document.querySelector('#topic-pages').hidden = pages === 1;
      document.querySelector('#topic-range').textContent = `${start+1}–${start+rows.length} of ${pool.length}`;
      previous.disabled = page === 1;
      next.disabled = page === pages;
      const turn = n => {
        renderList(n);
        list.querySelector('a').focus();
      };
      previous.onclick = () => turn(page - 1);
      next.onclick = () => turn(page + 1);
    }
    renderList();
    language.onchange = () => {
      location.hash = linkFor(dcm.variant(item.id, language.value), notes) + filters();
    };
    select.onchange = skill.onchange = search.oninput = () => renderList(1);

    const full = notes.length === maxNotes;
    panel.innerHTML = `
      <div class="topic-intro ${item.mode}">
        <div class="metadata"><span>${modes[item.mode].title}</span>${item.language} · ${esc(dcm.skills[item.skill])}</div>
        <h2 tabindex="-1">${esc(item.title)}</h2>
        <p>${esc(question)}</p>
        ${item.code ? `<details><summary>Read the snippet</summary><pre tabindex="0"><code>${item.code.split('\n').map(line =>
          '<span class="line">' + dcm.highlight(line) + '</span>').join('\n')}</code></pre></details>
        <button class="btn secondary" data-action="open" data-id="${item.id}" data-language="${item.language}">Try this challenge</button>` :
          `<a class="btn secondary" href="#challenges?exercise=${encodeURIComponent(item.id)}&amp;language=${encodeURIComponent(item.language)}">Sign in to try this challenge</a>`}
      </div>
      <div class="thread-body">
        <h3>Compare notes</h3>
        <p class="subtle">${local ? 'Copy the discussion to share it with a friend. The online version can also create a link.' :
          'Each link contains a snapshot of the conversation. Send a new link after adding a note. Anyone with it can read, edit and forward the text.'}</p>
        ${notes.length ? '<ol>' + notes.map(note => `<li dir="auto">${esc(note)}</li>`).join('') + '</ol>' : ''}
        ${full ? '<p>This discussion has reached eight notes. <a class="inline-link" href="' + linkFor(item) + '">Start fresh</a></p>' :
          `<form id="add-note">
            <label for="note">Your reasoning</label>
            <textarea id="note" maxlength="${maxLength}" required rows="3" autocomplete="off" aria-describedby="note-guidance" placeholder="I’d check what happens when…"></textarea>
            <p class="subtle" id="note-guidance">Use up to ${maxLength} characters. Leave out names, private code and other personal details. Notes become part of the page address.</p>
          </form>`}
        <div class="actions">
          ${full ? '' : '<button class="btn primary" form="add-note" type="submit">Add note</button>'}
          <button class="btn secondary" type="button" id="share-thread">${local ? 'Copy discussion' : 'Copy discussion link'}</button>
          ${notes.length ? '<a class="text-link" href="' + linkFor(item) + '">Clear notes</a>' : ''}
        </div>
        <div id="community-status" role="status"></div>
      </div>`;
    const form = document.querySelector('#add-note');
    const status = document.querySelector('#community-status');
    if (form) {
      form.onsubmit = event => {
        event.preventDefault();
        const text = document.querySelector('#note').value.trim();
        if (!text) { status.textContent = 'Enter your reasoning before adding a note.'; return; }
        location.hash = linkFor(item, [...notes, text]) + filters();
      };
    }
    document.querySelector('#share-thread').onclick = () => {
      const value = local
        ? [item.title + ' · ' + item.language, item.code, question, ...notes].filter(Boolean).join('\n\n')
        : webLink();
      copy(value, status, local ? 'Discussion copied.' : 'Link copied. Send it to a friend to compare notes.');
    };
  }
  dcm.community = { render, fromQuery, linkFor, topics, copy };
})(globalThis.DeComplieMe);
