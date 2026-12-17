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
const pages = [
  ['parskats', 'Pārskats', 'home'], ['uzdevumi', 'Uzdevumi', 'list'], ['grupas', 'Grupas', 'users'], ['vertejumi', 'Gala vērtējumi', 'grade'],
  ['check', 'RouteCheck', 'scan'], ['write', 'RouteWrite', 'write'], ['go', 'RouteGo', 'go'], ['lab', 'RouteLab', 'lab']
];
const typeNames = { write: 'Maršruta kartīte', go: 'Orientēšanās maršruts', lab: 'Kompasa vingrinājums' };
const groups = [{ name: '9.A grupa', count: 18 }, { name: '9.B grupa', count: 16 }];
const tasks = [
  { title: 'Maršruta kartīte Grīziņkalns', group: groups[0].name, type: 'write', live: true },
  { title: 'Virziens pēc kartes', group: groups[1].name, type: 'lab', live: false },
  { title: 'Kontrolpunkti parkā', group: groups[0].name, type: 'go', live: false }
];
const results = [
  { name: 'Anna Ozola', points: 40, mark: 'AP', approved: false },
  { name: 'Roberts Liepa', points: 34, mark: 'DA', approved: false },
  { name: 'Elza Kalniņa', points: 41, mark: 'AP', approved: true }
];

const main = document.querySelector('#main');
const dialog = document.querySelector('#dialog');
const theme = document.querySelector('#theme');
document.querySelector('#logo').innerHTML = icon('brand');

const chip = (label, style = '') => `<span class="chip ${style}">${label}</span>`;
const link = (to, label, style = '') => `<a class="button ${style}" href="#${to}">${label}</a>`;
const head = (title, description = '') => `<header class="page-head"><h1>${title}</h1>${description ? `<p>${description}</p>` : ''}</header>`;
const card = (title, body, action = '') => `<section class="card"><div class="section-head"><h2>${title}</h2>${action}</div>${body}</section>`;
const rows = (items) => `<ul class="rows">${items.map(([a, b]) => `<li><div>${a}</div>${b ?? ''}</li>`).join('')}</ul>`;
const taskRows = (items) => rows(items.map((task) => [
  `<strong>${text(task.title)}</strong><small>${text(task.group)} · ${typeNames[task.type]}</small>`,
  `<div class="actions">${task.live ? chip('Publicēts', 'ok') : chip('Melnraksts')} <button type="button" data-task="${tasks.indexOf(task)}">Atvērt</button></div>`
]));
function resultRows(check) {
  return rows(results.map((result, index) => [
    `<strong>${result.name}</strong><small>${result.points}/44 punkti · ${result.mark}</small>`,
    check ? `<button type="button" data-result="${index}">Pārbaudīt</button>` : result.approved
      ? chip('Apstiprināts', 'ok') : `<button type="button" data-approve="${index}">Apstiprināt ${result.mark}</button>`
  ]));
}
function overview() {
  const task = tasks.find((item) => item.live) || tasks[0];
  return `${head('Pārskats')}
    <section class="hero">${chip(task.live ? 'Publicēts' : 'Melnraksts', task.live ? 'ok' : '')}
      <h2>${text(task.title)}</h2><p class="muted">${text(task.group)} · ${typeNames[task.type]}</p>
      <div class="actions">${link('check', icon('scan') + ' Saņemt darbus', 'primary')}<button type="button" data-task="${tasks.indexOf(task)}">Atvērt uzdevumu</button></div>
    </section>
    <div class="stats" aria-label="Darba vides kopsavilkums">
      <a href="#uzdevumi"><strong>${tasks.length}</strong><small>Uzdevumi</small></a>
      <a href="#grupas"><strong>${groups.length}</strong><small>Grupas</small></a>
      <a href="#vertejumi"><strong>${results.filter((result) => !result.approved).length}</strong><small>Jāapstiprina</small></a>
    </div>
    <div class="grid">
      ${card('Uzdevumi', taskRows(tasks.slice(0, 3)), link('uzdevumi', 'Visi uzdevumi'))}
      ${card('Nodarbības gaita', rows([
        [`<div class="todo">${icon('list')}<strong>Sagatavo kartīti</strong></div>`, link('uzdevumi', 'Uzdevumi')],
        [`<div class="todo">${icon('scan')}<strong>Pārbaudi iesniegumus</strong></div>`, link('check', 'RouteCheck')],
        [`<div class="todo">${icon('grade')}<strong>Apstiprini vērtējumus</strong></div>`, link('vertejumi', 'Vērtējumi')]
      ]))}
    </div>`;
}
const screens = {
  parskats: overview,
  uzdevumi: () => head('Uzdevumi', 'Kartītes, vingrinājumi un maršruti') + card('Visi uzdevumi', taskRows(tasks)),
  grupas: () => head('Grupas') + card('Grupu saraksts', rows(groups.map((group, index) => [
    `<strong>${group.name}</strong><small>${group.count} izglītojamie</small>`,
    `<button type="button" data-group="${index}">Skatīt uzdevumus</button>`
  ]))),
  vertejumi: () => head('Gala vērtējumi', '9.A grupa · Maršruta kartīte Grīziņkalns') + card('Grupas žurnāls', resultRows(false)),
  check: () => head('RouteCheck', 'Iesniegumu pārbaude') + card('Saņemt darbus',
    '<p class="muted">Maketa skatā pieejami parauga iesniegumi. Kameras skenēšana būs pieejama pēc RouteCheck koda pārnešanas.</p>') + card('Iesniegumi', resultRows(true)),
  write: () => head('RouteWrite', 'Kartīte izglītojamā skatā') + card('Maršruta kartīte Grīziņkalns',
    `<form id="write-form"><label for="coord">Sākumpunkta koordinātes</label><input id="coord" inputmode="numeric" pattern="[0-9]{8}" required maxlength="8" placeholder="8 cipari">
    <div class="actions"><button type="submit" class="primary">Pārskatīt atbildi</button></div><p id="write-result" role="status"></p></form>`),
  go: () => head('RouteGo', 'Orientēšanās maršruta izmēģinājums') + card('Kontrolpunkti parkā', rows([
    ['<strong>Starts</strong><small>Parka ieeja</small>', chip('Sākumpunkts', 'ok')],
    ['<strong>KP1</strong><small>Celiņu krustojums</small>', '<button type="button" data-visit>Atzīmēt izmēģinājumu</button>'],
    ['<strong>Finišs</strong><small>Parka laukums</small>']
  ])),
  lab: () => head('RouteLab', 'Virtuālais kompass') + card('Virziens pēc kartes',
    `<p>Pagriez kompasa bultiņu līdz 90°.</p><div class="compass"><span class="needle" id="needle">↑</span></div>
    <label for="angle">Virziens <output id="degrees">0°</output></label><input id="angle" type="range" min="0" max="359" value="0">
    <p id="angle-result" role="status"></p>`)
};
function render() {
  const key = location.hash.slice(1);
  const current = Object.hasOwn(screens, key) ? key : 'parskats';
  document.querySelector('#sidebar').innerHTML = pages.map(([route, label, symbol], i) =>
    (i === 0 || i === 4 ? `<p class="nav-label">${i === 0 ? 'Darba vide' : 'Route saime'}</p>` : '') +
    `<a class="nav-item" href="#${route}"${route === current ? ' aria-current="page"' : ''}>${icon(symbol)}${label}</a>`
  ).join('');
  main.innerHTML = screens[current]();
}
function showDialog(title, body) {
  dialog.innerHTML = `<div class="section-head"><h2 id="dialog-title">${title}</h2><form method="dialog"><button class="icon-button" aria-label="Aizvērt">×</button></form></div>${body}`;
  if (!dialog.open) dialog.showModal();
}
function newTask() {
  showDialog('Jauns uzdevums', `<form id="new-task">
    <label for="task-title">Nosaukums</label><input id="task-title" name="title" required maxlength="100">
    <label for="type">Uzdevuma veids</label><select id="type" name="type">${Object.entries(typeNames).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <label for="group">Grupa</label><select id="group" name="group">${groups.map((g) => `<option>${g.name}</option>`).join('')}</select>
    <div class="actions"><button class="primary" type="submit">Izveidot melnrakstu</button></div></form>`);
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { task, group, result, approve, publish, visit } = button.dataset;
  if (button.hasAttribute('data-add')) newTask();
  if (task !== undefined) {
    const item = tasks[+task];
    showDialog(text(item.title), `<p class="muted">${text(item.group)} · ${typeNames[item.type]}</p><div class="actions" style="margin-top:16px">
      ${item.live ? '' : `<button type="button" class="primary" data-publish="${task}">Publicēt maketā</button>`}
      ${link(item.type, 'Atvērt izglītojamā skatu')}${item.type === 'write' ? link('check', 'Atvērt pārbaudi') : ''}</div>`);
  }
  if (group !== undefined) showDialog(groups[+group].name, taskRows(tasks.filter((item) => item.group === groups[+group].name)));
  if (result !== undefined) {
    const item = results[+result];
    showDialog(item.name, `<p>${item.points}/44 punkti · Aprēķinātais vērtējums <strong>${item.mark}</strong></p><div class="actions" style="margin-top:16px">${link('vertejumi', 'Uz grupas žurnālu', 'primary')}</div>`);
  }
  if (approve !== undefined) { results[+approve].approved = true; render(); }
  if (publish !== undefined) { tasks[+publish].live = true; dialog.close(); render(); }
  if (visit !== undefined) { button.textContent = 'Izmēģināts'; button.disabled = true; }
});
dialog.addEventListener('click', (event) => { if (event.target.closest('a[href^="#"]')) dialog.close(); });
document.addEventListener('submit', (event) => {
  const form = event.target;
  if (form.id === 'new-task') {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!data.title.trim()) return;
    tasks.unshift({ ...data, title: data.title.trim(), live: false });
    dialog.close();
    if (location.hash === '#uzdevumi') render();
    else location.hash = 'uzdevumi';
  }
  if (form.id === 'write-form') {
    event.preventDefault();
    document.querySelector('#write-result').textContent = 'Sākumpunkta koordinātes: ' + document.querySelector('#coord').value;
  }
});
document.addEventListener('input', (event) => {
  if (event.target.id !== 'angle') return;
  const angle = Number(event.target.value);
  document.querySelector('#needle').style.rotate = angle + 'deg';
  document.querySelector('#degrees').textContent = angle + '°';
  document.querySelector('#angle-result').textContent = angle === 90 ? '90° — austrumi.' : '';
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
