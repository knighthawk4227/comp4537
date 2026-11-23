const $ = (id) => document.getElementById(id);

const PRODUCT = {
  title: 'Trail Runner',
  variants: [
    { id: 'v1', title: 'Black / 10', priceCents: 9500, available: true },
    { id: 'v2', title: 'Black / 11', priceCents: 9500, available: false },
    { id: 'v3', title: 'White / 10', priceCents: 9000, available: true },
  ],
};

function renderProduct() {
  $('product-title').textContent = PRODUCT.title;
  const body = $('variants');
  for (const v of PRODUCT.variants) {
    const tr = document.createElement('tr');
    for (const val of [v.id, v.title, '$' + (v.priceCents / 100).toFixed(2), v.available ? 'Yes' : 'No']) {
      const td = document.createElement('td');
      td.textContent = val;
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
}

async function loadUsage() {
  const r = await api('/api/v1/me/usage');
  if (r.ok) {
    $('total').textContent = r.data.totalRequests;
    $('ai').textContent = r.data.aiRequests;
  }
}

(async () => {
  const me = await api('/api/v1/auth/me');
  if (!me.ok) { location.href = 'index.html'; return; }
  $('email').textContent = me.data.email;
  renderProduct();
  loadUsage();
})();

$('logout').addEventListener('click', logout);

$('parse').addEventListener('click', async () => {
  const btn = $('parse');
  btn.disabled = true;
  $('parse-err').textContent = '';
  $('result').hidden = true;
  const r = await api('/api/v1/ai/parse-rule', {
    method: 'POST',
    body: JSON.stringify({ text: $('text').value, product: PRODUCT }),
  });
  btn.disabled = false;
  if (r.status === 401) { location.href = 'index.html'; return; }
  if (r.ok) {
    $('explanation').textContent = r.data.explanation;
    $('rule').textContent = JSON.stringify(r.data.rule, null, 2);
    $('result').hidden = false;
  } else {
    $('parse-err').textContent = (r.data && r.data.error) || 'Something went wrong';
  }
  loadUsage();
});

$('pw-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = await api('/api/v1/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword: $('pw-current').value, newPassword: $('pw-new').value }),
  });
  $('pw-msg').className = r.ok ? 'ok' : 'err';
  $('pw-msg').textContent = r.ok ? 'Password changed.' : (r.data && r.data.error) || 'Failed';
  if (r.ok) $('pw-form').reset();
});
