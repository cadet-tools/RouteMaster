'use strict';

const paths = {
  brand: '<rect x="1" y="1" width="22" height="22" rx="6" fill="var(--accent)" stroke="none"/><path d="M5 17l4-6 4 3 5-7" stroke="var(--accent-ink)"/><circle cx="18" cy="7" r="2" fill="var(--accent)" stroke="var(--accent-ink)"/>',
  home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
  list: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h4"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>',
  grade: '<path d="M4 20h16M6 16v-4m6 4V8m6 8V4"/>',
  scan: '<path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m4-4h10"/>',
  write: '<path d="m5 17-1 3 3-1L20 6l-2-2L5 17zm10-10 2 2"/>',
  go: '<circle cx="5" cy="17" r="2"/><circle cx="19" cy="5" r="2"/><path d="m7 17 4-5 4 1 3-6"/>',
  lab: '<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  moon: '<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z"/>',
  next: '<path d="M4 12h15m-6-6 6 6-6 6"/>'
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const text = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const modes = {
  master: ['RouteMaster', 'Sagatavošana un gala vērtējumi', 'home'],
  check: ['RouteCheck', 'Iesniegumu pārbaude', 'scan'],
  write: ['RouteWrite', 'Maršruta kartītes izpilde', 'write'],
  go: ['RouteGo', 'Kontrolpunkta uzdevums', 'go'],
  lab: ['RouteLab', 'Virtuālais kompass', 'lab']
};
const definitions = {
  write: { label: 'Maršruta kartīte', prompt: 'Sākumpunkta koordinātes', value: '12345678', pattern: '[0-9]{8}' },
  go: { label: 'Orientēšanās maršruts', prompt: 'Kontrolpunkta kods', value: 'KP1', pattern: '[A-Za-z0-9-]{1,24}' },
  lab: { label: 'Kompasa vingrinājums', prompt: 'Mērķa leņķis grādos', value: '90', pattern: '[0-9]{1,3}' }
};
const groups = ['9.A grupa', '9.B grupa'];
const initial = {
  selected: 'grizinkalns',
  tasks: [
    { id: 'grizinkalns', title: 'Maršruta kartīte Grīziņkalns', group: groups[0], type: 'write', expected: '12345678', live: true },
    { id: 'virziens', title: 'Virziens pēc kartes', group: groups[1], type: 'lab', expected: '90', live: true },
    { id: 'parks', title: 'Kontrolpunkts parkā', group: groups[0], type: 'go', expected: 'KP1', live: true }
  ],
  submissions: []
};
const storageKey = 'route-master-local-v1';
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.tasks?.length && Array.isArray(saved.submissions)) return saved;
  } catch {}
  return structuredClone(initial);
}
const state = load();
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch {
    document.querySelector('footer span').textContent = 'Dati pieejami šajā cilnē līdz pārlādei.';
  }
}
const main = document.querySelector('#main');
const dialog = document.querySelector('#dialog');
const theme = document.querySelector('#theme');
const switcher = document.querySelector('#environment');
document.querySelector('#logo').innerHTML = icon('brand');

const href = (view, id) => '#' + view + (id ? '/' + encodeURIComponent(id) : '');
const link = (view, label, style = '', id) => `<a class="button ${style}" href="${href(view, id)}">${label}</a>`;
const card = (title, body, action = '') => `<section class="card"><div class="section-head"><h2>${title}</h2>${action}</div>${body}</section>`;
const rows = (items) => `<ul class="rows">${items.map(([a, b]) => `<li><div>${a}</div>${b ?? ''}</li>`).join('')}</ul>`;
const marker = (name, style = '') => `<span class="chip ${style}">${name}</span>`;
const newId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
let task, view, mode;
function go(view, id) {
  const target = href(view, id);
  if (location.hash === target) render();
  else location.hash = target;
}
function currentRows() {
  return state.submissions.filter((entry) => entry.taskId === task.id);
}
function catalog(type) {
  return rows(state.tasks.filter((item) => !type || item.type === type).map((item) => [
    `<strong>${text(item.title)}</strong><small>${text(item.group)} · ${definitions[item.type].label}</small>`,
    link(type || 'parskats', 'Atvērt', '', item.id)
  ]));
}
function intro(title, subtitle) {
  return `<header class="page-head"><p class="environment-name">${modes[mode][0]}</p><h1>${title}</h1><p>${subtitle}</p></header>`;
}
function context() {
  return `<div class="context"><div><strong>${text(task.title)}</strong><small>${text(task.group)} · ${definitions[task.type].label}</small></div>
    ${mode === 'master' ? marker(task.live ? 'Publicēts' : 'Melnraksts', task.live ? 'ok' : '') : link('parskats', 'Uz RouteMaster', '', task.id)}</div>`;
}
function overview() {
  const list = currentRows();
  const ready = list.filter((entry) => entry.reviewed && !entry.approved).length;
  return `${intro('Nodarbības vadība', 'Izvēlies uzdevumu un seko tā izpildei līdz gala vērtējumam.')}
    ${card('Maršruta kartītes pārbaude', `<p class="muted">Testa vadītāja panelī publicē kartīti. Izglītojamā ierīcē atver uzdevuma QR vai ielīmē saiti RouteWrite.</p>
      <div class="actions"><a class="button primary" href="test-instructor/">Atvērt testa vadītāja paneli</a>
        <a class="button" href="routewrite/">Atvērt RouteWrite</a></div>`)}
    <section class="hero"><label for="active-task">Aktīvais uzdevums</label>
      <select id="active-task">${state.tasks.map((item) => `<option value="${text(item.id)}" ${item.id === task.id ? 'selected' : ''}>${text(item.title)} · ${text(item.group)}</option>`).join('')}</select>
      <div class="actions">${task.live ? link(task.type, 'Atvērt izglītojamā saiti', 'primary', task.id)
        : '<button type="button" class="primary" data-publish>Publicēt uzdevumu</button>'}
        ${link('check', 'Saņemt darbus', '', task.id)}
        ${link('vertejumi', 'Grupas žurnāls', '', task.id)}</div>
    </section>
    ${card('No uzdevuma līdz vērtējumam', `<ol class="flow">
      <li><b>RouteMaster</b><span>Sagatavo un publicē uzdevumu</span>${marker(task.live ? 'Publicēts' : 'Melnraksts', task.live ? 'ok' : '')}</li>
      <li><b>${modes[task.type][0]}</b><span>Izglītojamais izpilda un iesniedz</span>${marker(list.length + ' iesniegumi')}</li>
      <li><b>RouteCheck</b><span>Pārbauda atbildi un aprēķina rezultātu</span>${marker(list.filter((entry) => entry.reviewed).length + ' pārbaudīti')}</li>
      <li><b>RouteMaster</b><span>Instruktors apstiprina gala vērtējumu</span>${marker(ready + ' jāapstiprina', ready ? 'warn' : '')}</li>
    </ol>`) }
    ${card('Uzdevumi', catalog())}`;
}
function submissionList(check) {
  const list = currentRows();
  if (!list.length) return '<p class="muted">Šim uzdevumam vēl nav iesniegumu.</p>';
  return rows(list.map((entry) => [
    `<strong>${text(entry.name)}</strong><small>${entry.reviewed ? 'Aprēķināts: ' + score(entry) + ' · ' + grade(entry) : 'Gaida pārbaudi'}</small>`,
    check ? `<button type="button" data-review="${entry.id}">Pārbaudīt</button>` :
      entry.approved ? marker('Apstiprināts · ' + grade(entry), 'ok') :
      entry.reviewed ? `<button type="button" class="primary" data-approve="${entry.id}">Apstiprināt ${grade(entry)}</button>` : link('check', 'Uz pārbaudi', '', task.id)
  ]));
}
function score(entry) {
  return entry.answer.trim().toUpperCase() === task.expected.toUpperCase() ? '1 / 1' : '0 / 1';
}
function grade(entry) { return score(entry) === '1 / 1' ? 'AP' : 'NA'; }

function learner() {
  const body = mode === 'lab'
    ? `<p>Iestati kompasa virzienu ${text(task.expected)}°.</p><div class="compass"><span class="needle" id="needle">↑</span></div>
       <label for="answer">Virziens <output id="degrees">0°</output></label><input id="answer" name="answer" type="range" min="0" max="359" value="0">`
    : `<label for="answer">${definitions[mode].prompt}</label><input id="answer" name="answer" required pattern="${definitions[mode].pattern}" ${mode === 'write' ? 'inputmode="numeric"' : ''}>`;
  return intro(modes[mode][1], 'Izglītojamā skats') + context() +
    (!task.live ? card('Uzdevums vēl nav publicēts', link('parskats', 'Uz uzdevuma pārskatu', '', task.id)) :
      card(text(task.title), `<form id="learner">
        <label for="learner-name">Vārds un uzvārds</label><input id="learner-name" name="name" maxlength="100" required>
        ${body}<div class="actions"><button type="submit" class="primary">Iesniegt darbu</button></div>
        <p id="receipt" role="status"></p></form>`)) +
    card('Uzdevumi šajā vidē', catalog(mode));
}
function render() {
  const [route, id] = location.hash.slice(1).split('/');
  view = ['parskats', 'uzdevumi', 'grupas', 'vertejumi', 'check', 'write', 'go', 'lab'].includes(route) ? route : 'parskats';
  mode = Object.hasOwn(modes, view) ? view : 'master';
  task = state.tasks.find((item) => item.id === id) || state.tasks.find((item) => item.id === state.selected) || state.tasks[0];
  if (definitions[mode] && task.type !== mode) task = state.tasks.find((item) => item.type === mode);
  state.selected = task.id;
  save();
  document.documentElement.dataset.environment = mode;
  const brand = document.querySelector('.brand b');
  brand.innerHTML = 'Route<span>' + modes[mode][0].slice(5) + '</span>';
  document.querySelector('.brand small').textContent = mode === 'master' ? 'Route saimes vadības centrs' : modes[mode][1];
  switcher.innerHTML = Object.entries(modes).map(([key, [name]]) => `<option value="${key}" ${key === mode ? 'selected' : ''}>${name}</option>`).join('');
  document.querySelector('[data-add]').hidden = mode !== 'master';
  const navigation = mode === 'master'
    ? [['parskats','Pārskats','home'],['uzdevumi','Uzdevumi','list'],['grupas','Grupas','users'],['vertejumi','Gala vērtējumi','grade']]
    : [[mode,modes[mode][0],modes[mode][2]],['parskats','Uz RouteMaster','home']];
  document.querySelector('#sidebar').innerHTML = navigation.map(([key, label, symbol]) =>
    `<a class="nav-item" href="${href(key, task.id)}"${view === key ? ' aria-current="page"' : ''}>${icon(symbol)}${label}</a>`
  ).join('');
  const screens = {
    parskats: overview,
    uzdevumi: () => intro('Uzdevumi', 'Kartītes, vingrinājumi un maršruti') + card('Visi uzdevumi', catalog()),
    grupas: () => intro('Grupas', 'Uzdevumi katrai grupai') + groups.map((group) => card(group, rows(state.tasks.filter((item) => item.group === group)
      .map((item) => [`<strong>${text(item.title)}</strong><small>${definitions[item.type].label}</small>`, link('parskats', 'Atvērt', '', item.id)])))).join(''),
    vertejumi: () => intro('Gala vērtējumi', 'Pārbaudīto darbu apstiprināšana') + context() + card('Grupas žurnāls', submissionList(false)),
    check: () => intro('Iesniegumu pārbaude', 'Pārbaudi konkrētā uzdevuma iesniegumus un nodod rezultātu grupas žurnālam.') + context() + card('Iesniegumi', submissionList(true)),
    write: learner, go: learner, lab: learner
  };
  main.innerHTML = screens[view]();
}

function showDialog(title, body) {
  dialog.innerHTML = `<div class="section-head"><h2 id="dialog-title">${title}</h2><form method="dialog"><button class="icon-button" aria-label="Aizvērt">×</button></form></div>${body}`;
  if (!dialog.open) dialog.showModal();
}
document.querySelector('[data-add]').addEventListener('click', () => {
  showDialog('Jauns uzdevums', `<form id="new-task">
    <label for="task-title">Nosaukums</label><input id="task-title" name="title" required maxlength="100">
    <label for="type">Uzdevuma veids</label><select id="type" name="type">${Object.entries(definitions).map(([key, item]) => `<option value="${key}">${item.label}</option>`).join('')}</select>
    <label for="group">Grupa</label><select id="group" name="group">${groups.map((group) => `<option>${group}</option>`).join('')}</select>
    <label for="expected" id="expected-label">${definitions.write.prompt}</label><input id="expected" name="expected" value="${definitions.write.value}" pattern="${definitions.write.pattern}" required>
    <div class="actions"><button class="primary" type="submit">Izveidot melnrakstu</button></div></form>`);
});
switcher.addEventListener('change', () => go(switcher.value === 'master' ? 'parskats' : switcher.value, task.id));

document.addEventListener('change', (event) => {
  if (event.target.id === 'active-task') go('parskats', event.target.value);
  if (event.target.id === 'type') {
    const item = definitions[event.target.value];
    const expected = document.querySelector('#expected');
    document.querySelector('#expected-label').textContent = item.prompt;
    expected.value = item.value;
    expected.pattern = item.pattern;
  }
});
document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { publish, review, approve } = button.dataset;
  if (publish !== undefined) { task.live = true; render(); }
  if (review !== undefined) {
    const entry = currentRows().find((item) => item.id === review);
    if (!entry) return;
    entry.reviewed = true;
    render();
    showDialog(text(entry.name), `<p>Iesniegtā atbilde <strong>${text(entry.answer)}</strong></p><p>Pareizā atbilde <strong>${text(task.expected)}</strong></p>
      <p>Aprēķināts <strong>${score(entry)} · ${grade(entry)}</strong></p><div class="actions">${link('vertejumi', 'Uz RouteMaster grupas žurnālu', 'primary', task.id)}</div>`);
  }
  if (approve !== undefined) {
    const entry = currentRows().find((item) => item.id === approve && item.reviewed);
    if (entry) { entry.approved = true; render(); }
  }
});
dialog.addEventListener('click', (event) => {
  if (event.target.closest('a[href^="#"]')) dialog.close();
});
document.addEventListener('submit', (event) => {
  const form = event.target;
  if (form.id === 'new-task') {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!data.title.trim() || !data.expected.trim()) return;
    if (data.type === 'lab' && Number(data.expected) > 359) {
      alert('Ievadi leņķi no 0 līdz 359 grādiem.');
      return;
    }
    const expected = data.type === 'lab' ? String(Number(data.expected)) : data.expected.trim();
    const item = { ...data, title: data.title.trim(), expected, id: newId(), live: false };
    state.tasks.unshift(item);
    state.selected = item.id;
    save();
    dialog.close();
    go('parskats', item.id);
  }
  if (form.id === 'learner') {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!task.live || !data.name.trim() || !data.answer.trim()) return;
    const entry = { id: newId(), taskId: task.id, name: data.name.trim(), answer: data.answer.trim(), reviewed: false, approved: false };
    state.submissions.push(entry);
    save();
    form.querySelector('button').disabled = true;
    document.querySelector('#receipt').innerHTML = 'Darbs iesniegts. ' + link('check', 'Atvērt instruktora pārbaudi', '', task.id);
  }
});
document.addEventListener('input', (event) => {
  if (event.target.type !== 'range' || event.target.id !== 'answer') return;
  const angle = event.target.value;
  document.querySelector('#needle').style.rotate = angle + 'deg';
  document.querySelector('#degrees').textContent = angle + '°';
});
function updateTheme() {
  theme.innerHTML = icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');
}
theme.addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  updateTheme();
});
window.addEventListener('hashchange', () => {
  render();
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});
updateTheme();
render();
