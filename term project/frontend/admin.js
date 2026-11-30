const $ = (id) => document.getElementById(id);

/** Fills a tbody with rows of cell values (textContent only, so data can't inject HTML). */
function fillTable(tbodyId, rows, columns, rowClass) {
  const body = $(tbodyId);
  body.replaceChildren();
  if (!rows.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = columns.length;
    td.className = 'muted';
    td.textContent = msg('noData');
    tr.appendChild(td);
    body.appendChild(tr);
    return;
  }
  for (const row of rows) {
    const tr = document.createElement('tr');
    if (rowClass) tr.className = rowClass(row);
    for (const col of columns) {
      const td = document.createElement('td');
      td.textContent = col.value(row);
      if (col.numeric) td.className = 'num';
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
}

async function load() {
  $('msg').textContent = '';
  const [endpoints, users] = await Promise.all([api('/api/v1/admin/endpoints'), api('/api/v1/admin/users')]);
  if (endpoints.status === 401 || users.status === 401) { location.href = 'index.html'; return; }
  if (endpoints.status === 403 || users.status === 403) { location.href = 'user.html'; return; }
  if (!endpoints.ok || !users.ok) {
    $('msg').textContent = errorText(endpoints.ok ? users : endpoints, 'adminLoadFailed');
    return;
  }
  fillTable('endpoints', endpoints.data, [
    { value: (r) => r.method },
    { value: (r) => r.endpoint },
    { value: (r) => r.totalRequests, numeric: true },
  ]);
  fillTable(
    'users',
    users.data,
    [
      { value: (u) => u.name || '–' },
      { value: (u) => u.email },
      { value: (u) => u.role },
      { value: (u) => u.totalRequests, numeric: true },
    ],
    (u) => (u.exceeded ? 'over-limit' : ''), // flag computed by the server
  );
}

(async () => {
  const me = await api('/api/v1/auth/me');
  if (!me.ok) { location.href = 'index.html'; return; }
  $('who').textContent = me.data.email;
  load();
})();

$('refresh').addEventListener('click', load);
$('logout').addEventListener('click', logout);
