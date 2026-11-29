import { api, errorText, getSession, setSession } from './api.js';

const $ = (id) => document.getElementById(id);
const state = { product: null, shopDomain: null, currency: null, selectedVariantId: null, view: 'chat', pending: null };

// ---------- helpers ----------

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node[k] = v;
  }
  for (const c of children) if (c != null) node.append(c); // strings become text nodes, never HTML
  return node;
}

function money(cents, currency) {
  if (cents == null) return '';
  if (currency) {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(cents / 100);
    } catch {
      /* unknown currency code */
    }
  }
  return `$${(cents / 100).toFixed(2)}`;
}

function show(id) {
  for (const v of document.querySelectorAll('.view')) v.hidden = v.id !== id;
}

const variantName = (v) => (!v || v.title === 'Default Title' ? '' : v.title);

function describeRule(rule, currency) {
  if (rule.condition === 'price_below') return `Price under ${money(rule.thresholdCents, currency)}`;
  if (rule.condition === 'any_price_drop') return 'Any price drop';
  return 'Back in stock';
}

// ---------- product detection (runs inside the store tab) ----------

// Injected with chrome.scripting into the active tab (activeTab permission, only after the
// user clicks the icon). Reads the store's public Ajax product JSON on the same origin.
async function detectShopifyProduct() {
  const m = location.pathname.match(/\/products\/([^/?#]+)/);
  if (!m) return { kind: 'not-product' };
  const handle = decodeURIComponent(m[1]).replace(/\.(js|json|oembed)$/, '');
  try {
    const res = await fetch(`/products/${encodeURIComponent(handle)}.js`, { headers: { Accept: 'application/json' } });
    if (!res.ok) return { kind: 'not-shopify' };
    const p = await res.json();
    if (!p || !Array.isArray(p.variants) || !p.variants.length) return { kind: 'not-shopify' };
    const formId = document.querySelector('form[action*="/cart/add"] [name="id"]')?.value;
    const currency =
      document.querySelector('meta[property="og:price:currency"]')?.content ||
      document.querySelector('meta[itemprop="priceCurrency"]')?.content ||
      null;
    let image = p.featured_image || null;
    if (image && image.startsWith('//')) image = 'https:' + image;
    return {
      kind: 'product',
      shopDomain: location.hostname,
      currency,
      selectedVariantId: new URLSearchParams(location.search).get('variant') || formId || null,
      product: {
        id: String(p.id),
        handle: p.handle,
        title: String(p.title || '').slice(0, 200),
        image,
        variants: p.variants.slice(0, 250).map((v) => ({
          id: String(v.id),
          title: String(v.public_title || v.title || 'Default Title').slice(0, 200),
          priceCents: Number.isInteger(v.price) ? v.price : 0,
          available: v.available === true,
        })),
      },
    };
  } catch {
    return { kind: 'not-shopify' };
  }
}

async function loadProduct() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https:\/\//.test(tab.url || '')) return { kind: 'not-product' };
  try {
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: detectShopifyProduct });
    return res?.result ?? { kind: 'not-product' };
  } catch {
    return { kind: 'not-product' }; // chrome:// pages, the Web Store, etc.
  }
}

// ---------- auth ----------

let registering = false;

function setAuthMode(reg) {
  registering = reg;
  $('auth-title').textContent = reg ? 'Create an account' : 'Sign in';
  $('auth-submit').textContent = reg ? 'Create account' : 'Sign in';
  $('auth-switch-text').textContent = reg ? 'Already have an account?' : 'New here?';
  $('auth-switch').textContent = reg ? 'Sign in' : 'Create an account';
  $('auth-password').autocomplete = reg ? 'new-password' : 'current-password';
  $('auth-err').textContent = '';
}

$('auth-switch').addEventListener('click', () => setAuthMode(!registering));

$('auth-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('auth-email').value.trim();
  const password = $('auth-password').value;
  $('auth-err').textContent = '';
  if (!email || !password) return ($('auth-err').textContent = 'Enter your email and password.');
  $('auth-submit').disabled = true;
  try {
    if (registering) {
      const r = await api('/api/v1/auth/register', { method: 'POST', body: { email, password } });
      if (!r.ok) return ($('auth-err').textContent = errorText(r, 'Registration failed'));
    }
    const r = await api('/api/v1/auth/token', { method: 'POST', body: { email, password } });
    if (!r.ok) return ($('auth-err').textContent = errorText(r, 'Sign in failed'));
    await setSession({ token: r.data.token, email: r.data.email });
    $('auth-form').reset();
    await start();
  } finally {
    $('auth-submit').disabled = false;
  }
});

$('logout').addEventListener('click', async () => {
  await setSession(null);
  await start();
});

// ---------- chat ----------

function addMsg(who, ...content) {
  const m = el('div', { class: `msg ${who}` }, ...content);
  $('messages').append(m);
  m.scrollIntoView({ block: 'end' });
  return m;
}

function typing() {
  return addMsg('bot', el('span', { class: 'typing' }, el('span'), el('span'), el('span')));
}

function greet() {
  const p = state.product;
  const sel = p.variants.find((v) => v.id === state.selectedVariantId);
  const hint = sel && variantName(sel) ? ` You have ${variantName(sel)} selected.` : '';
  addMsg(
    'bot',
    `What should I watch on this product?${hint}\n\nTry "back in stock in size 10" or "under $80 in black".`,
  );
}

async function send(text) {
  text = text.trim();
  if (!text || state.busy) return;
  state.busy = true;
  $('send').disabled = true;
  $('chips').hidden = true;
  addMsg('user', text);
  $('input').value = '';
  autosize();
  const t = typing();
  const r = await api('/api/v1/ai/parse-rule', {
    method: 'POST',
    body: {
      text,
      product: {
        title: state.product.title,
        variants: state.product.variants.map(({ id, title, priceCents, available }) => ({ id, title, priceCents, available })),
      },
      selectedVariantId: state.selectedVariantId ?? undefined,
    },
  });
  t.remove();
  state.busy = false;
  $('send').disabled = false;
  $('chips').hidden = false;

  if (r.status === 401) return start();
  if (!r.ok) {
    const m = addMsg('bot error', errorText(r, "I couldn't understand that."));
    m.append(
      el('div', { class: 'actions' }, el('button', { class: 'ghost small', type: 'button', onclick: openManual }, 'Use the form instead')),
    );
    return;
  }
  confirmRule(text, r.data.rule, r.data.explanation);
}

function confirmRule(inputText, rule, explanation) {
  const variant = state.product.variants.find((v) => v.id === rule.variantId);
  const details = [
    variantName(variant) || 'Only variant',
    `now ${money(variant.priceCents, state.currency)}`,
    variant.available ? 'in stock' : 'sold out',
  ].join(' · ');
  const warn =
    rule.condition === 'back_in_stock' && variant.available
      ? "It's in stock right now, so I'll tell you if it sells out and comes back."
      : rule.condition === 'price_below' && variant.priceCents < rule.thresholdCents
        ? "It's already under that price, so you'll get an alert on the next check."
        : null;

  const msg = addMsg('bot', explanation, el('div', { class: 'rule' }, details), warn ? el('div', { class: 'muted small' }, warn) : null);
  const actions = el('div', { class: 'actions' });
  const save = el('button', { class: 'primary', type: 'button' }, 'Save watch');
  const no = el('button', { class: 'ghost', type: 'button' }, 'Not quite');
  save.addEventListener('click', async () => {
    save.disabled = no.disabled = true;
    const ok = await saveWatch(inputText, rule);
    if (!ok) save.disabled = no.disabled = false;
    else actions.remove();
  });
  no.addEventListener('click', () => {
    actions.remove();
    addMsg('bot', 'No problem. Say it another way, or use the form.');
    $('input').focus();
  });
  actions.append(no, save);
  msg.append(actions);
  msg.scrollIntoView({ block: 'end' });
}

async function saveWatch(inputText, rule) {
  const p = state.product;
  const v = p.variants.find((x) => x.id === rule.variantId);
  const r = await api('/api/v1/rules', {
    method: 'POST',
    body: {
      inputText,
      variantId: rule.variantId,
      condition: rule.condition,
      thresholdCents: rule.thresholdCents ?? null,
      shopDomain: state.shopDomain,
      productId: p.id,
      productHandle: p.handle,
      productTitle: p.title,
      variantTitle: v.title,
      priceCents: v.priceCents,
      currency: state.currency,
      available: v.available,
    },
  });
  if (r.status === 401) {
    await start();
    return false;
  }
  if (!r.ok) {
    addMsg('bot error', errorText(r, "Couldn't save that watch."));
    return false;
  }
  addMsg('bot', `Saved. I'll notify you here when it happens. You can see it under My watches.`);
  refreshCount();
  return true;
}

// Fallback form: works without the AI.
function openManual() {
  const sel = $('m-variant');
  sel.replaceChildren(
    ...state.product.variants.map((v) =>
      el('option', { value: v.id }, `${variantName(v) || state.product.title} · ${money(v.priceCents, state.currency)}${v.available ? '' : ' · sold out'}`),
    ),
  );
  if (state.selectedVariantId) sel.value = state.selectedVariantId;
  $('manual').hidden = false;
  $('composer').hidden = true;
  $('chips').hidden = true;
  syncThreshold();
}

function closeManual() {
  $('manual').hidden = true;
  $('composer').hidden = false;
  $('chips').hidden = false;
}

function syncThreshold() {
  $('m-threshold-row').hidden = $('m-condition').value !== 'price_below';
}

$('m-condition').addEventListener('change', syncThreshold);
$('m-cancel').addEventListener('click', closeManual);
$('chip-form').addEventListener('click', openManual);
$('manual').addEventListener('submit', async (e) => {
  e.preventDefault();
  const condition = $('m-condition').value;
  let thresholdCents = null;
  if (condition === 'price_below') {
    thresholdCents = Math.round(Number($('m-threshold').value) * 100);
    if (!Number.isFinite(thresholdCents) || thresholdCents <= 0) {
      $('m-threshold').focus();
      return;
    }
  }
  const rule = { variantId: $('m-variant').value, condition, thresholdCents };
  const v = state.product.variants.find((x) => x.id === rule.variantId);
  const text = `${describeRule(rule, state.currency)}${variantName(v) ? ` · ${variantName(v)}` : ''}`;
  addMsg('user', text);
  closeManual();
  await saveWatch(text, rule);
});

for (const chip of document.querySelectorAll('.chip[data-text]')) {
  chip.addEventListener('click', () => send(chip.dataset.text));
}

function autosize() {
  const t = $('input');
  t.style.height = 'auto';
  t.style.height = Math.min(t.scrollHeight, 96) + 'px';
}
$('input').addEventListener('input', autosize);
$('input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    send($('input').value);
  }
});
$('composer').addEventListener('submit', (e) => {
  e.preventDefault();
  send($('input').value);
});

// ---------- watchlist ----------

async function refreshCount() {
  const r = await api('/api/v1/rules');
  $('watch-count').textContent = r.ok && r.data.length ? `(${r.data.length})` : '';
  return r;
}

function watchItem(w) {
  const url = `https://${w.shopDomain}/products/${encodeURIComponent(w.productHandle)}?variant=${w.variantId}`;
  const hit = !!w.triggeredAt;
  const status = hit
    ? el('span', { class: 'status hit' }, 'Alert sent')
    : w.lastCheckedAt
      ? el('span', { class: 'status' }, 'Watching')
      : el('span', { class: 'status pending' }, 'Waiting for first check');

  const now =
    w.lastPriceCents != null
      ? `${money(w.lastPriceCents, w.currency)}${w.lastAvailable === false ? ' · sold out' : ''}`
      : '';
  const sub = [variantName({ title: w.variantTitle }), describeRule(w, w.currency)].filter(Boolean).join(' · ');

  const actions = el('div', { class: 'watch-actions' });
  if (hit) {
    actions.append(
      el('button', {
        class: 'ghost small', type: 'button', title: 'Watch again from the current price',
        onclick: async () => { await api(`/api/v1/rules/${w.id}/rearm`, { method: 'POST' }); renderList(); },
      }, 'Watch again'),
    );
  }
  actions.append(
    el('button', {
      class: 'ghost small', type: 'button',
      onclick: async (e) => {
        e.target.disabled = true;
        const r = await api(`/api/v1/rules/${w.id}`, { method: 'DELETE' });
        if (r.ok) renderList();
        else e.target.disabled = false;
      },
    }, 'Remove'),
  );

  return el(
    'li',
    { class: 'watch' },
    el('div', { class: 'watch-top' },
      el('div', { class: 'watch-title' }, el('a', { href: url, target: '_blank', rel: 'noopener' }, w.productTitle || 'Product')),
      status),
    el('div', { class: 'muted small' }, sub),
    el('div', { class: 'watch-foot' }, el('span', { class: 'small' }, now ? `Now ${now}` : w.shopDomain), actions),
  );
}

async function renderList() {
  $('list-status').textContent = 'Loading…';
  const r = await refreshCount();
  if (r.status === 401) return start();
  if (!r.ok) return ($('list-status').textContent = errorText(r));
  $('list-status').textContent = r.data.length ? `${r.data.length} of 50 watches` : '';
  $('watches').replaceChildren(...r.data.map(watchItem));
  $('no-watches').hidden = r.data.length > 0;
  $('check-now').hidden = r.data.length === 0;
}

$('check-now').addEventListener('click', async () => {
  const b = $('check-now');
  b.disabled = true;
  b.textContent = 'Checking…';
  const r = await api('/api/v1/rules/check-now', { method: 'POST' });
  b.disabled = false;
  b.textContent = 'Check now';
  if (!r.ok) $('list-status').textContent = errorText(r);
  chrome.runtime.sendMessage({ type: 'poll-now' }).catch(() => {});
  await renderList();
});

// ---------- navigation / startup ----------

function setView(view) {
  state.view = view;
  for (const t of document.querySelectorAll('.tab')) t.classList.toggle('active', t.dataset.view === view);
  if (view === 'list') {
    show('view-list');
    renderList();
  } else show('view-chat');
}

for (const t of document.querySelectorAll('.tab')) t.addEventListener('click', () => setView(t.dataset.view));

async function start() {
  const session = await getSession();
  $('tabs').hidden = $('logout').hidden = !session;
  if (!session) {
    setAuthMode(false);
    show('view-login');
    $('auth-email').focus();
    return;
  }
  $('logout').title = `Log out ${session.email}`;
  setView('chat');
  refreshCount();

  const found = await loadProduct();
  $('messages').replaceChildren();
  if (found.kind !== 'product') {
    $('product').hidden = $('composer').hidden = $('chips').hidden = true;
    $('no-product').hidden = false;
    return;
  }
  Object.assign(state, {
    product: found.product,
    shopDomain: found.shopDomain,
    currency: found.currency,
    selectedVariantId: found.product.variants.some((v) => v.id === found.selectedVariantId) ? found.selectedVariantId : null,
  });
  const p = found.product;
  $('no-product').hidden = true;
  $('product').hidden = $('composer').hidden = $('chips').hidden = false;
  $('product-title').textContent = p.title;
  $('product-meta').textContent = `${found.shopDomain} · ${p.variants.length} variant${p.variants.length === 1 ? '' : 's'}`;
  if (p.image) $('product-img').src = p.image;
  else $('product-img').hidden = true;
  greet();
  $('input').focus();
}

chrome.storage.local.set({ badge: 0 });
chrome.action.setBadgeText({ text: '' });
start();
