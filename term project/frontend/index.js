const $ = (id) => document.getElementById(id);

const goToDashboard = (role) => {
  location.href = role === 'admin' ? 'admin.html' : 'user.html';
};

const showMessage = (el, text, ok) => {
  el.className = ok ? 'ok' : 'err';
  el.textContent = text;
};

$('doc-link').href = window.API_BASE + '/doc/';

(async () => {
  const me = await api('/api/v1/auth/me');
  if (me.ok) goToDashboard(me.data.role);
})();

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = $('login-msg');
  const email = $('login-email').value.trim();
  const password = $('login-password').value;
  if (!isValidEmail(email)) return showMessage(out, msg('invalidEmail'), false);
  if (!password) return showMessage(out, msg('passwordRequired'), false);

  const btn = e.submitter;
  btn.disabled = true;
  const r = await api('/api/v1/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  btn.disabled = false;
  if (r.ok) {
    showMessage(out, msg('loginOk'), true);
    goToDashboard(r.data.role);
  } else {
    showMessage(out, errorText(r, 'loginFailed'), false);
  }
});

$('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = $('reg-msg');
  const name = $('reg-name').value.trim();
  const email = $('reg-email').value.trim();
  const password = $('reg-password').value;
  if (name.length > 100) return showMessage(out, msg('nameTooLong'), false);
  if (!isValidEmail(email)) return showMessage(out, msg('invalidEmail'), false);
  if (password.length < 8) return showMessage(out, msg('passwordTooShort'), false);

  const body = { email, password, ...(name ? { name } : {}) };
  const btn = e.submitter;
  btn.disabled = true;
  const r = await api('/api/v1/auth/register', { method: 'POST', body: JSON.stringify(body) });
  btn.disabled = false;
  showMessage(out, r.ok ? msg('registerOk') : errorText(r, 'registerFailed'), r.ok);
  if (r.ok) {
    $('register-form').reset();
    $('login-email').value = email;
  }
});
