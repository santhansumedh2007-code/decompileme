// Shared by the browser and the tests. Dates are local calendar days, even across DST.
(function (dcm) {
  const { challenges } = dcm;
  const originals = new Map(challenges.map(c => [c.id, c]));
  // Stable one-letter keys keep a full multilingual account within the 64 KiB
  // save limit. The first letter for a challenge is its latest solved language.
  const codes = { JavaScript: 's', Python: 'p', C: 'c', 'C++': 'x', Java: 'j', TypeScript: 't' };
  const languages = Object.keys(codes);
  const labels = { JavaScript: 'JS', Python: 'Py', C: 'C', 'C++': 'C++', Java: 'J', TypeScript: 'TS' };
  const validLanguage = value => languages.includes(value);
  const languageOptions = selected => languages.map(lang =>
    `<option value="${lang}"${lang === selected ? ' selected' : ''}>${lang}</option>`).join('');
  const libraries = new Map();
  const topics = challenges.slice();
  function setPractice(data) {
    if (data && (!Array.isArray(data.challenges) || data.challenges.length !== topics.length ||
        data.challenges.some((c, i) => c.id !== topics[i].id || !c.code) ||
        !languages.every(language => data.translations?.[language]))) {
      throw new Error('Could not load challenges. Refresh DeComplieMe and try again.');
    }
    challenges.splice(0, challenges.length, ...(data ? data.challenges : topics));
    dcm.translations = data?.translations;
    libraries.clear();
  }
  function library(language) {
    if (!validLanguage(language)) return challenges;
    if (!libraries.has(language)) {
      const patches = dcm.translations?.[language];
      libraries.set(language, challenges.map(c => c.language === language ? c : { ...c, ...patches?.[c.id], language }));
    }
    return libraries.get(language);
  }
  const indices = new Map(challenges.map((c, index) => [c.id, index]));
  const variant = (id, language) => library(language)[indices.get(id)];
  const hasSolved = (user, id, language) => language
    ? !!user.solvedIn[id]?.includes(codes[language]) : user.solved.includes(id);
  const solvedCount = (user, language) => user.solved.filter(id => hasSolved(user, id, language)).length;
  const lastLanguage = (user, id) => languages.find(l => codes[l] === user.solvedIn[id]?.[0]);
  function clearLegacyData(getStore = () => window.localStorage) {
    try {
      const storage = getStore();
      storage.removeItem('decomplieme.player.v1');
      storage.removeItem('decomplieme.storage.v1');
      return true;
    } catch { return false; }
  }
  const points = c => ({ Easy: 10, Medium: 20, Hard: 30 })[c.difficulty];
  const dayKey = (d = new Date()) =>
    Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

  function daily(day = dayKey(), language) {
    return library(language)[day % challenges.length];
  }

  function restore(raw = '') {
    let data;
    try { data = JSON.parse(raw); } catch { data = null; }
    const validList = (items, check) => Array.isArray(items) ? [...new Set(items.filter(check))] : [];
    const validId = id => originals.has(id);
    const solved = validList(data?.solved, validId);
    const solvedIn = {};
    for (const id of solved) {
      const marks = data?.solvedIn?.[id];
      const valid = typeof marks === 'string' ? [...new Set(marks)].filter(key => Object.values(codes).includes(key)) : [];
      solvedIn[id] = valid.join('') || codes[originals.get(id).language];
    }
    return {
      name: typeof data?.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 26) : 'Adventurer',
      tint: [0, 1, 2, 3].includes(data?.tint) ? data.tint : 0,
      language: validLanguage(data?.language) ? data.language : 'JavaScript',
      solved, solvedIn,
      saved: validList(data?.saved, validId),
      days: validList(data?.days, Number.isInteger)
    };
  }

  function score(user, today = dayKey()) {
    const days = new Set(user.days);
    let day = days.has(today) ? today : today - 1;
    let streak = 0;
    while (days.has(day--)) streak++;
    const solved = new Set(user.solved);
    const xp = challenges.reduce((sum, item) => sum + (solved.has(item.id) ? points(item) : 0), 0);
    return { streak, xp };
  }

  function complete(user, item, day = dayKey()) {
    const firstTime = !user.solved.includes(item.id);
    const key = codes[item.language];
    user.solvedIn[item.id] = key + (user.solvedIn[item.id] || '').replace(key, '');
    user.solved = [item.id, ...user.solved.filter(id => id !== item.id)];
    if (!user.days.includes(day)) user.days.push(day);
    return firstTime ? points(item) : 0;
  }

  function matches(item, filters, user) {
    const query = filters.search?.trim().toLowerCase();
    if (query && ![item.title, item.prompt, item.language, dcm.modes[item.mode].title, dcm.skills[item.skill], item.code]
      .some(field => field.toLowerCase().includes(query))) return false;
    if (['mode', 'difficulty', 'language', 'skill'].some(k => filters[k] && filters[k] !== item[k])) return false;
    if (filters.saved && !user.saved.includes(item.id)) return false;
    return !filters.status || (filters.status === 'done') === hasSolved(user, item.id, item.language);
  }

  function paginate(items, requested = 1) {
    const size = 20;
    const pages = Math.max(1, Math.ceil(items.length / size));
    const page = Number.isInteger(requested) ? Math.max(1, Math.min(pages, requested)) : 1;
    const start = (page - 1) * size;
    return { page, pages, size, start, rows: items.slice(start, start + size) };
  }

  function next(user, current, pool = challenges, language = user.language) {
    if (!pool.length) pool = challenges;
    const index = pool.findIndex(c => c.id === current?.id) + 1;
    const ordered = [...pool.slice(index), ...pool.slice(0, index)];
    const candidate = ordered.find(c => !hasSolved(user, c.id, language)) || ordered[0];
    return variant(candidate.id, language);
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
  }

  function feedbackDraft(recipient, topic, body) {
    const subject = encodeURIComponent('DeComplieMe · ' + topic);
    return recipient + '?subject=' + subject + '&body=' + encodeURIComponent(body.replace(/\r?\n/g, '\r\n'));
  }

  function highlight(line) {
    const tokens = /("[^"]*"|'[^']*'|\b(?:function|return|const|let|if|else|while|break|def|for|in|of|or|and|not|continue|yield|lambda|from|import|new|delete|nonlocal|int|char|double|class|public|static|void|String|boolean|consteval|using|namespace|include|number|string|var|auto|typedef)\b|\b(?:true|false|True|False|None|\d+)\b|\b[a-zA-Z_]\w*(?=\())/g;
    return line.split(tokens).map((word, index) => {
      if (index % 2 === 0) return escapeHTML(word);
      let scope = 'keyword';
      if (/^["']/.test(word)) scope = 'string';
      else if (/^(true|false|True|False|None|\d+)/.test(word)) scope = 'literal';
      else if (!/^(function|return|const|let|if|else|while|break|def|for|in|of|or|and|not|continue|yield|lambda|from|import|new|delete|nonlocal|int|char|double|class|public|static|void|String|boolean|consteval|using|namespace|include|number|string|var|auto|typedef)$/.test(word)) scope = 'call';
      return '<span class="tok-' + scope + '">' + escapeHTML(word) + '</span>';
    }).join('');
  }

  Object.assign(dcm, { languages, labels, validLanguage, languageOptions, library, variant, setPractice,
    hasSolved, solvedCount, lastLanguage, clearLegacyData,
    daily, points, dayKey, score, restore, matches, paginate, next, complete, escapeHTML, highlight, feedbackDraft });
})(globalThis.DeComplieMe);
