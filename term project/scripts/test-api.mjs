#!/usr/bin/env node
// End-to-end test of every Watch Alerts API route. No dependencies (Node 20+).
//
// Usage:
//   node scripts/test-api.mjs                          # against the live API
//   node scripts/test-api.mjs http://localhost:3000    # against a local API
//
// Options (environment variables):
//   PRODUCT_URL=https://<store>/products/<handle>  also test a real product lookup + AI parse on it
//   SKIP_AI=1                                      don't call the AI route (saves AI quota)
//   ADMIN_EMAIL / ADMIN_PASSWORD                   admin account (default: the seeded admin@admin.com / 111)
//
// Each run registers two throwaway accounts (apitest-<time>-a/b@example.com). The API has no
// "delete user" route, so they stay in the database. Auth routes allow 30 requests per 15 min
// per IP, and one run uses about 15, so wait a while between runs if you start seeing 429s.

const BASE = (process.argv[2] || process.env.API_URL || 'https://watchalerts-api.fal.sh').replace(/\/+$/, '');
const API = `${BASE}/api/v1`;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@admin.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '111';
const PRODUCT_URL = process.env.PRODUCT_URL || '';
const SKIP_AI = process.env.SKIP_AI === '1';

const color = (c, s) => (process.stdout.isTTY ? `\x1b[${c}m${s}\x1b[0m` : s);
const results = { pass: 0, fail: 0, skip: 0 };
const failures = [];

// ---- tiny HTTP helper ------------------------------------------------------------------------

/** auth: { token } for a bearer token, { cookie } for a cookie session, or undefined. */
async function call(method, path, { body, auth, raw } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth?.token) headers.Authorization = `Bearer ${auth.token}`;
  if (auth?.cookie) headers.Cookie = auth.cookie;
  const url = path.startsWith('http') ? path : `${raw ? BASE : API}${path}`;
  const res = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  return { status: res.status, headers: res.headers, json, text };
}

// ---- test helpers ----------------------------------------------------------------------------

let section = '';
function group(name) {
  section = name;
  console.log(`\n${color('1', name)}`);
}

/** Run one request, check its status (and optional extra checks), print a line, return the response. */
async function expect(label, method, path, opts = {}) {
  const want = [].concat(opts.status ?? 200);
  let res;
  try {
    res = await call(method, path, opts);
  } catch (err) {
    record(false, label, `${method} ${path}`, `request failed: ${err.message}`);
    return { status: 0, headers: new Headers() };
  }
  let problem = want.includes(res.status) ? null : `expected ${want.join(' or ')}, got ${res.status}`;
  if (!problem && opts.check) {
    try {
      const msg = opts.check(res);
      if (typeof msg === 'string') problem = msg;
    } catch (err) {
      problem = `check threw: ${err.message}`;
    }
  }
  if (problem && res.json?.error) problem += ` (error: "${res.json.error}")`;
  record(!problem, label, `${method} ${path}`, problem, res.status);
  return res;
}

function record(ok, label, route, problem, status) {
  const tag = ok ? color('32', 'PASS') : color('31', 'FAIL');
  console.log(`  ${tag}  ${label}  ${color('2', `${route}${status ? ` -> ${status}` : ''}`)}`);
  if (ok) results.pass++;
  else {
    results.fail++;
    failures.push(`[${section}] ${label}: ${problem}`);
    console.log(`        ${color('31', problem)}`);
  }
}

function skip(label, why) {
  results.skip++;
  console.log(`  ${color('33', 'SKIP')}  ${label}  ${color('2', why)}`);
}

const isArray = (r) => (Array.isArray(r.json) ? null : 'body is not an array');
const hasKeys = (...keys) => (r) => {
  const missing = keys.filter((k) => !(r.json && k in r.json));
  return missing.length ? `body missing ${missing.join(', ')}` : null;
};

// ---- the tests -------------------------------------------------------------------------------

const stamp = Date.now();
const userA = { name: 'API Test A', email: `apitest-${stamp}-a@example.com`, password: 'test-password-123' };
const userB = { name: 'API Test B', email: `apitest-${stamp}-b@example.com`, password: 'test-password-123' };

// Shopify-shaped rule; creating a rule doesn't contact the store, so fake ids are fine.
const ruleBody = {
  inputText: 'tell me when the black one in size 10 drops under $80',
  variantId: '44012345678901',
  condition: 'price_below',
  thresholdCents: 8000,
  shopDomain: 'example-store.myshopify.com',
  productId: '8123456789',
  productHandle: 'trail-runner',
  productTitle: 'Trail Runner',
  variantTitle: 'Black / 10',
  priceCents: 9500,
  currency: 'CAD',
  available: true,
};

async function main() {
  console.log(`Testing ${color('1', API)}`);

  group('Health and docs');
  await expect('health check', 'GET', '/health', { check: (r) => (r.json?.ok === true ? null : 'ok !== true') });
  await expect('OpenAPI spec is served', 'GET', '/doc/openapi.json', { raw: true, check: hasKeys('openapi', 'paths') });
  await expect('Swagger UI is served', 'GET', '/doc/', { raw: true });
  await expect('unknown route returns 404', 'GET', '/does-not-exist', { status: 404 });
  await expect('malformed JSON returns 400', 'POST', '/auth/login', { body: '{not json', status: 400 });

  group('Register');
  await expect('rejects a bad email', 'POST', '/auth/register', {
    body: { email: 'not-an-email', password: 'long-enough-pw' },
    status: 400,
  });
  await expect('rejects a short password', 'POST', '/auth/register', {
    body: { email: `apitest-${stamp}-x@example.com`, password: 'short' },
    status: 400,
  });
  await expect('registers user A (role forced to "user")', 'POST', '/auth/register', {
    body: { ...userA, role: 'admin' },
    status: 201,
    check: (r) => (r.json?.role === 'user' ? null : `role is ${r.json?.role}`),
  });
  await expect('registers user B', 'POST', '/auth/register', { body: userB, status: 201 });
  await expect('rejects a duplicate email', 'POST', '/auth/register', { body: userA, status: 409 });

  group('Login, token, me');
  await expect('login with wrong password', 'POST', '/auth/login', {
    body: { email: userA.email, password: 'wrong-password' },
    status: 401,
  });
  const login = await expect('cookie login sets the token cookie', 'POST', '/auth/login', {
    body: { email: userA.email, password: userA.password },
    check: (r) => (/token=/.test(r.headers.get('set-cookie') || '') ? null : 'no token cookie set'),
  });
  const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
  const cookieAuth = { cookie };
  await expect('GET /auth/me with the cookie', 'GET', '/auth/me', {
    auth: cookieAuth,
    check: (r) => (r.json?.email === userA.email ? null : 'wrong user returned'),
  });

  const tokA = await expect('bearer token for user A', 'POST', '/auth/token', {
    body: { email: userA.email, password: userA.password },
    check: hasKeys('token'),
  });
  const A = { token: tokA.json?.token };
  const tokB = await expect('bearer token for user B', 'POST', '/auth/token', {
    body: { email: userB.email, password: userB.password },
  });
  const B = { token: tokB.json?.token };

  await expect('GET /auth/me with the bearer token, plus usage headers', 'GET', '/auth/me', {
    auth: A,
    check: (r) =>
      ['x-api-calls-used', 'x-api-calls-limit', 'x-api-calls-exceeded'].every((h) => r.headers.has(h))
        ? null
        : 'missing X-Api-Calls-* headers',
  });
  await expect('GET /auth/me with no login', 'GET', '/auth/me', { status: 401 });
  await expect('GET /auth/me with a garbage token', 'GET', '/auth/me', { auth: { token: 'garbage' }, status: 401 });

  group('Usage');
  const u1 = await expect('GET /me/usage', 'GET', '/me/usage', {
    auth: A,
    check: hasKeys('totalRequests', 'aiRequests', 'freeLimit', 'remaining', 'exceeded'),
  });
  await expect('usage count goes up by one per counted call', 'GET', '/me/usage', {
    auth: A,
    check: (r) =>
      r.json?.totalRequests === u1.json?.totalRequests + 1
        ? null
        : `went from ${u1.json?.totalRequests} to ${r.json?.totalRequests}`,
  });

  group('Product lookup');
  await expect('rejects a non-URL', 'GET', '/products/lookup?url=hello', { auth: A, status: 400 });
  await expect('rejects http://', 'GET', `/products/lookup?url=${encodeURIComponent('http://shop.example.com/products/x')}`, {
    auth: A,
    status: 400,
  });
  await expect('blocks localhost (SSRF guard)', 'GET', `/products/lookup?url=${encodeURIComponent('https://localhost/products/x')}`, {
    auth: A,
    status: 400,
  });
  await expect('requires login', 'GET', '/products/lookup?url=x', { status: 401 });
  let product;
  if (PRODUCT_URL) {
    const r = await expect('looks up PRODUCT_URL', 'GET', `/products/lookup?url=${encodeURIComponent(PRODUCT_URL)}`, {
      auth: A,
      check: (r) => (r.json?.product?.variants?.length ? null : 'no variants returned'),
    });
    if (r.status === 200) product = r.json.product;
  } else {
    skip('real product lookup', 'set PRODUCT_URL=https://<store>/products/<handle> to test');
  }

  group('AI parse-rule');
  await expect('rejects an empty body', 'POST', '/ai/parse-rule', { auth: A, body: {}, status: 400 });
  if (SKIP_AI) {
    skip('parse a plain-English rule', 'SKIP_AI=1');
  } else {
    const aiProduct = product
      ? { title: product.title, variants: product.variants }
      : {
          title: 'Trail Runner',
          variants: [
            { id: '1001', title: 'Black / 10', priceCents: 9500, available: true },
            { id: '1002', title: 'White / 10', priceCents: 9000, available: true },
          ],
        };
    const text = product ? 'tell me when the price drops' : 'tell me when the black one in size 10 drops under $80';
    const r = await expect('parse a plain-English rule (503 = AI unavailable)', 'POST', '/ai/parse-rule', {
      auth: A,
      body: { text, product: aiProduct },
      status: [200, 503],
      check: (r) => (r.status === 503 ? null : hasKeys('rule', 'explanation')(r)),
    });
    if (r.status === 503) console.log(color('33', '        note: AI provider is unavailable (check AI_API_KEY on the server)'));
    else if (r.json?.explanation) console.log(color('2', `        AI says: ${r.json.explanation}`));
  }

  group('Rules: create and read');
  await expect('rejects an invalid rule', 'POST', '/rules', { auth: A, body: { inputText: 'x' }, status: 400 });
  await expect('rejects price_below with no threshold', 'POST', '/rules', {
    auth: A,
    body: { ...ruleBody, thresholdCents: null },
    status: 400,
  });
  const created = await expect('creates a rule', 'POST', '/rules', { auth: A, body: ruleBody, status: 201, check: hasKeys('id') });
  const id = created.json?.id;
  await expect('rejects a duplicate rule', 'POST', '/rules', { auth: A, body: ruleBody, status: 409 });
  await expect('lists rules', 'GET', '/rules', {
    auth: A,
    check: (r) => isArray(r) ?? (r.json.some((x) => x.id === id) ? null : 'new rule not in list'),
  });
  await expect('gets the rule by id', 'GET', `/rules/${id}`, { auth: A, check: (r) => (r.json?.id === id ? null : 'wrong rule') });
  await expect('rejects a non-numeric id', 'GET', '/rules/abc', { auth: A, status: 400 });
  await expect('missing rule returns 404', 'GET', '/rules/999999999', { auth: A, status: 404 });
  await expect("user B can't read user A's rule", 'GET', `/rules/${id}`, { auth: B, status: 404 });

  group('Rules: update');
  await expect('PATCH condition to any_price_drop clears the threshold', 'PATCH', `/rules/${id}`, {
    auth: A,
    body: { condition: 'any_price_drop' },
    check: (r) =>
      r.json?.condition === 'any_price_drop' && r.json?.thresholdCents === null ? null : 'condition/threshold not updated',
  });
  await expect('PATCH back to price_below without a threshold', 'PATCH', `/rules/${id}`, {
    auth: A,
    body: { condition: 'price_below' },
    status: 400,
  });
  await expect('PATCH price_below with a threshold', 'PATCH', `/rules/${id}`, {
    auth: A,
    body: { condition: 'price_below', thresholdCents: 7000 },
    check: (r) => (r.json?.thresholdCents === 7000 ? null : 'threshold not saved'),
  });
  await expect('PATCH with an empty body', 'PATCH', `/rules/${id}`, { auth: A, body: {}, status: 400 });
  await expect('PATCH a forbidden field (mass assignment)', 'PATCH', `/rules/${id}`, {
    auth: A,
    body: { userId: 1 },
    status: 400,
  });
  await expect("user B can't PATCH user A's rule", 'PATCH', `/rules/${id}`, {
    auth: B,
    body: { inputText: 'hijacked' },
    status: 404,
  });
  await expect('re-arm the rule', 'POST', `/rules/${id}/rearm`, { auth: A });
  await expect('re-arm a missing rule', 'POST', '/rules/999999999/rearm', { auth: A, status: 404 });
  await expect('check-now runs the checker (fake store, so ~0 alerts)', 'POST', '/rules/check-now', {
    auth: A,
    check: hasKeys('checked'),
  });

  group('Alerts');
  await expect('lists alerts', 'GET', '/alerts', { auth: A, check: isArray });
  await expect('lists unseen alerts', 'GET', '/alerts?unseen=1', { auth: A, check: isArray });
  await expect('mark seen requires ids', 'POST', '/alerts/seen', { auth: A, body: { ids: [] }, status: 400 });
  await expect('mark seen with ids', 'POST', '/alerts/seen', { auth: A, body: { ids: [999999999] } });

  group('Admin');
  await expect('normal user gets 403 on /admin/users', 'GET', '/admin/users', { auth: A, status: 403 });
  await expect('normal user gets 403 on /admin/endpoints', 'GET', '/admin/endpoints', { auth: A, status: 403 });
  const adm = await expect('admin token', 'POST', '/auth/token', {
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
    check: (r) => (r.json?.role === 'admin' ? null : `role is ${r.json?.role}`),
  });
  if (adm.status === 200) {
    const ADM = { token: adm.json.token };
    await expect('admin: users table includes user A', 'GET', '/admin/users', {
      auth: ADM,
      check: (r) => isArray(r) ?? (r.json.some((x) => x.email === userA.email) ? null : 'user A not listed'),
    });
    await expect('admin: endpoints table', 'GET', '/admin/endpoints', { auth: ADM, check: isArray });
  } else {
    skip('admin tables', 'admin login failed');
  }

  group('Delete');
  await expect("user B can't delete user A's rule", 'DELETE', `/rules/${id}`, { auth: B, status: 404 });
  await expect('deletes the rule', 'DELETE', `/rules/${id}`, { auth: A });
  await expect('deleting again returns 404', 'DELETE', `/rules/${id}`, { auth: A, status: 404 });
  await expect('rule is gone', 'GET', `/rules/${id}`, { auth: A, status: 404 });

  group('Change password and logout');
  await expect('wrong current password', 'POST', '/auth/change-password', {
    auth: A,
    body: { currentPassword: 'wrong-password', newPassword: 'another-password-1' },
    status: 401,
  });
  await expect('new password too short', 'POST', '/auth/change-password', {
    auth: A,
    body: { currentPassword: userA.password, newPassword: 'short' },
    status: 400,
  });
  await expect('changes the password', 'POST', '/auth/change-password', {
    auth: A,
    body: { currentPassword: userA.password, newPassword: 'another-password-1' },
  });
  await expect('old bearer token is revoked', 'GET', '/auth/me', { auth: A, status: 401 });
  await expect('old cookie session is revoked', 'GET', '/auth/me', { auth: cookieAuth, status: 401 });
  await expect('login works with the new password', 'POST', '/auth/login', {
    body: { email: userA.email, password: 'another-password-1' },
  });
  await expect('logout clears the cookie', 'POST', '/auth/logout', {
    check: (r) => (/token=;/.test(r.headers.get('set-cookie') || '') ? null : 'cookie not cleared'),
  });
}

main()
  .catch((err) => {
    console.error(color('31', `\nAborted: ${err.stack || err}`));
    results.fail++;
  })
  .finally(() => {
    console.log(
      `\n${color('1', 'Summary')}: ${color('32', `${results.pass} passed`)}, ` +
        `${results.fail ? color('31', `${results.fail} failed`) : '0 failed'}, ${results.skip} skipped`,
    );
    if (failures.length) console.log(failures.map((f) => `  - ${f}`).join('\n'));
    console.log(color('2', `Test accounts left in the database: ${userA.email}, ${userB.email}`));
    process.exitCode = results.fail ? 1 : 0;
  });
