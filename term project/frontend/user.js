const $ = (id) => document.getElementById(id);

// Offline sample so the AI can be tried without a store. It cannot be saved as a watch.
const SAMPLE = {
  shopDomain: null,
  product: {
    id: null,
    handle: null,
    title: 'Trail Runner',
    variants: [
      { id: '1001', title: 'Black / 10', priceCents: 9500, available: true },
      { id: '1002', title: 'Black / 11', priceCents: 9500, available: false },
      { id: '1003', title: 'White / 10', priceCents: 9000, available: true },
    ],
  },
};

let current = SAMPLE; // { shopDomain, product }
let lastParse = null; // { rule, explanation, text }

const money = (cents, currency) => '$' + (cents / 100).toFixed(2) + (currency ? ' ' + currency : '');

const setMessage = (id, text, ok) => {
  $(id).className = ok ? 'ok' : 'err';
  $(id).textContent = text || '';
};

const cell = (text) => {
  const td = document.createElement('td');
  td.textContent = text;
  return td;
};

const button = (label, onClick, secondary = true) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  if (secondary) b.className = 'secondary';
  b.addEventListener('click', onClick);
  return b;
};

/** Handles 401 the same everywhere: the session expired, go back to login. */
const redirectIfLoggedOut = (r) => {
  if (r.status !== 401) return false;
  alert(msg('sessionExpired'));
  location.href = 'index.html';
  return true;
};

/** Parses "$12.34" / "12.34" into integer cents, or null if invalid. */
const toCents = (text) => {
  const n = Number(String(text).replace(/[$,\s]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
};

const describeRule = (w) => {
  if (w.condition === 'price_below') return msg('conditionPriceBelow', { price: money(w.thresholdCents) });
  if (w.condition === 'any_price_drop') return msg('conditionAnyDrop');
  return msg('conditionBackInStock');
};

// ---------- usage ----------

async function loadUsage() {
  const r = await api('/api/v1/me/usage');
  if (!r.ok) return;
  const u = r.data;
  $('total').textContent = u.totalRequests;
  $('ai').textContent = u.aiRequests;
  $('remaining').textContent = u.remaining > 0
    ? msg('freeCallsRemaining', { remaining: u.remaining, limit: u.freeLimit })
    : msg('freeCallsNone', { limit: u.freeLimit });
  $('usage-warning').hidden = !u.exceeded;
  $('usage-warning').textContent = u.exceeded ? msg('freeCallsExceeded', { limit: u.freeLimit }) : '';
}

// ---------- product ----------

function renderProduct() {
  $('product-title').textContent = current.product.title;
  $('product-source').textContent = current.shopDomain ? msg('fromShop', { shop: current.shopDomain }) : msg('sampleProduct');
  const body = $('variants');
  body.replaceChildren();
  for (const v of current.product.variants) {
    const tr = document.createElement('tr');
    tr.append(cell(v.id), cell(v.title), cell(money(v.priceCents)), cell(v.available ? msg('yes') : msg('no')));
    body.appendChild(tr);
  }
  $('result').hidden = true;
  lastParse = null;
}

$('lookup-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = $('product-url').value.trim() || $('product-url').placeholder;
  if (!/^https:\/\/[^\s/]+\/.*products\//.test(url)) return setMessage('lookup-msg', msg('productUrlRequired'), false);
  const btn = e.submitter;
  btn.disabled = true;
  const r = await api('/api/v1/products/lookup?url=' + encodeURIComponent(url));
  btn.disabled = false;
  if (redirectIfLoggedOut(r)) return;
  if (!r.ok) return setMessage('lookup-msg', errorText(r, 'productLoadFailed'), false);
  current = r.data;
  renderProduct();
  setMessage('lookup-msg', msg('productLoaded', { title: current.product.title, shop: current.shopDomain }), true);
  loadUsage();
});

$('use-sample').addEventListener('click', () => {
  current = SAMPLE;
  renderProduct();
  setMessage('lookup-msg', '', true);
});

// ---------- AI parse ----------

$('parse-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = $('text').value.trim();
  if (!text) return setMessage('parse-msg', msg('watchTextRequired'), false);
  if (text.length > 500) return setMessage('parse-msg', msg('watchTextTooLong'), false);

  $('parse').disabled = true;
  setMessage('parse-msg', '', true);
  $('result').hidden = true;
  const r = await api('/api/v1/ai/parse-rule', {
    method: 'POST',
    body: JSON.stringify({ text, product: { title: current.product.title, variants: current.product.variants } }),
  });
  $('parse').disabled = false;
  if (redirectIfLoggedOut(r)) return;
  if (r.ok) {
    lastParse = { ...r.data, text };
    $('explanation').textContent = r.data.explanation;
    $('rule').textContent = JSON.stringify(r.data.rule, null, 2);
    setMessage('save-msg', '', true);
    $('result').hidden = false;
  } else {
    setMessage('parse-msg', errorText(r, 'aiFailed'), false);
  }
  loadUsage();
});

$('save-watch').addEventListener('click', async () => {
  if (!lastParse) return;
  if (!current.shopDomain) return setMessage('save-msg', msg('saveNeedsRealProduct'), false);
  const variant = current.product.variants.find((v) => v.id === lastParse.rule.variantId);
  const body = {
    inputText: lastParse.text,
    variantId: lastParse.rule.variantId,
    condition: lastParse.rule.condition,
    thresholdCents: lastParse.rule.thresholdCents,
    shopDomain: current.shopDomain,
    productId: current.product.id,
    productHandle: current.product.handle,
    productTitle: current.product.title,
    variantTitle: variant.title,
    priceCents: variant.priceCents,
    available: variant.available,
  };
  $('save-watch').disabled = true;
  const r = await api('/api/v1/rules', { method: 'POST', body: JSON.stringify(body) });
  $('save-watch').disabled = false;
  if (redirectIfLoggedOut(r)) return;
  setMessage('save-msg', r.ok ? msg('watchSaved') : errorText(r, 'watchSaveFailed'), r.ok);
  if (r.ok) loadWatches();
  loadUsage();
});

// ---------- watches (list / edit / delete / re-arm) ----------

function editRow(tr, w) {
  const select = document.createElement('select');
  for (const [value, key] of [
    ['back_in_stock', 'conditionBackInStock'],
    ['price_below', 'conditionPriceBelowOption'],
    ['any_price_drop', 'conditionAnyDrop'],
  ]) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = msg(key);
    opt.selected = value === w.condition;
    select.appendChild(opt);
  }
  const price = document.createElement('input');
  price.type = 'text';
  price.inputMode = 'decimal';
  price.placeholder = '$';
  price.value = w.thresholdCents ? (w.thresholdCents / 100).toFixed(2) : '';
  price.hidden = select.value !== 'price_below';
  select.addEventListener('change', () => { price.hidden = select.value !== 'price_below'; });

  const ruleCell = document.createElement('td');
  ruleCell.append(select, price);
  tr.children[1].replaceWith(ruleCell);

  const actions = document.createElement('td');
  actions.className = 'actions';
  actions.append(
    button(msg('save'), async () => {
      const patch = { condition: select.value };
      if (select.value === 'price_below') {
        const cents = toCents(price.value);
        if (cents == null) return setMessage('watches-msg', msg('thresholdRequired'), false);
        patch.thresholdCents = cents;
      }
      const r = await api(`/api/v1/rules/${w.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      if (redirectIfLoggedOut(r)) return;
      setMessage('watches-msg', r.ok ? msg('watchUpdated') : errorText(r, 'watchUpdateFailed'), r.ok);
      loadWatches();
      loadUsage();
    }, false),
    button(msg('cancel'), () => loadWatches()),
  );
  tr.lastElementChild.replaceWith(actions);
}

function watchRow(w) {
  const tr = document.createElement('tr');
  const name = w.variantTitle && w.variantTitle !== 'Default Title' ? `${w.productTitle} (${w.variantTitle})` : w.productTitle;
  const link = document.createElement('a');
  link.href = `https://${w.shopDomain}/products/${encodeURIComponent(w.productHandle)}?variant=${encodeURIComponent(w.variantId)}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = name;
  const product = document.createElement('td');
  product.appendChild(link);

  const lastPrice = w.lastPriceCents != null ? money(w.lastPriceCents, w.currency) : '–';
  tr.append(product, cell(describeRule(w)), cell(w.triggeredAt ? msg('statusTriggered') : msg('statusWatching')), cell(lastPrice));

  const actions = document.createElement('td');
  actions.className = 'actions';
  actions.append(
    button(msg('edit'), () => editRow(tr, w)),
    button(msg('remove'), async () => {
      if (!confirm(msg('confirmDelete'))) return;
      const r = await api(`/api/v1/rules/${w.id}`, { method: 'DELETE' });
      if (redirectIfLoggedOut(r)) return;
      setMessage('watches-msg', r.ok ? msg('watchDeleted') : errorText(r, 'watchDeleteFailed'), r.ok);
      loadWatches();
      loadUsage();
    }),
  );
  if (w.triggeredAt) {
    actions.append(button(msg('rearm'), async () => {
      const r = await api(`/api/v1/rules/${w.id}/rearm`, { method: 'POST' });
      if (redirectIfLoggedOut(r)) return;
      setMessage('watches-msg', r.ok ? msg('watchRearmed') : errorText(r), r.ok);
      loadWatches();
      loadUsage();
    }));
  }
  tr.appendChild(actions);
  return tr;
}

async function loadWatches() {
  const r = await api('/api/v1/rules');
  if (redirectIfLoggedOut(r)) return;
  const body = $('watches');
  body.replaceChildren();
  if (!r.ok) return setMessage('watches-msg', errorText(r, 'watchesLoadFailed'), false);
  if (!r.data.length) {
    const tr = document.createElement('tr');
    const td = cell(msg('noWatches'));
    td.colSpan = 5;
    td.className = 'muted';
    tr.appendChild(td);
    body.appendChild(tr);
  }
  for (const w of r.data) body.appendChild(watchRow(w));
}

$('check-now').addEventListener('click', async () => {
  $('check-now').disabled = true;
  const r = await api('/api/v1/rules/check-now', { method: 'POST' });
  $('check-now').disabled = false;
  if (redirectIfLoggedOut(r)) return;
  setMessage('watches-msg', r.ok ? msg('checkNowDone', { count: r.data.checked }) : errorText(r, 'checkNowFailed'), r.ok);
  loadWatches();
  loadAlerts();
  loadUsage();
});

// ---------- alerts ----------

let unseenAlertIds = [];

async function loadAlerts() {
  const r = await api('/api/v1/alerts');
  if (!r.ok) return;
  const list = $('alerts');
  list.replaceChildren();
  unseenAlertIds = r.data.filter((a) => !a.seenAt).map((a) => a.id);
  $('mark-seen').disabled = unseenAlertIds.length === 0;
  if (!r.data.length) {
    const li = document.createElement('li');
    li.className = 'muted';
    li.textContent = msg('noAlerts');
    list.appendChild(li);
  }
  for (const a of r.data) {
    const li = document.createElement('li');
    if (!a.seenAt) li.className = 'unseen';
    const text = document.createElement('span');
    text.textContent = `${new Date(a.createdAt).toLocaleString()} — ${a.message} `;
    const link = document.createElement('a');
    link.href = a.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = msg('open');
    li.append(text, link);
    list.appendChild(li);
  }
}

$('mark-seen').addEventListener('click', async () => {
  if (!unseenAlertIds.length) return;
  const r = await api('/api/v1/alerts/seen', { method: 'POST', body: JSON.stringify({ ids: unseenAlertIds }) });
  if (redirectIfLoggedOut(r)) return;
  setMessage('alerts-msg', r.ok ? msg('alertsMarkedSeen') : errorText(r), r.ok);
  loadAlerts();
  loadUsage();
});

// ---------- password ----------

$('pw-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const currentPassword = $('pw-current').value;
  const newPassword = $('pw-new').value;
  if (!currentPassword) return setMessage('pw-msg', msg('passwordRequired'), false);
  if (newPassword.length < 8) return setMessage('pw-msg', msg('passwordTooShort'), false);
  const r = await api('/api/v1/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  setMessage('pw-msg', r.ok ? msg('passwordChanged') : errorText(r, 'passwordChangeFailed'), r.ok);
  if (r.ok) $('pw-form').reset();
  loadUsage();
});

$('logout').addEventListener('click', logout);

// ---------- start ----------

(async () => {
  const me = await api('/api/v1/auth/me');
  if (!me.ok) { location.href = 'index.html'; return; }
  $('who').textContent = me.data.name ? msg('userWithEmail', { name: me.data.name, email: me.data.email }) : me.data.email;
  $('admin-link').hidden = me.data.role !== 'admin';
  renderProduct();
  await Promise.all([loadWatches(), loadAlerts()]);
  loadUsage();
})();
