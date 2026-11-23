const $ = (id) => document.getElementById(id);

function go(role) {
  location.href = role === 'admin' ? 'admin.html' : 'user.html';
}

(async () => {
  const me = await api('/api/v1/auth/me');
  if (me.ok) go(me.data.role);
})();

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('login-msg').textContent = '';
  const r = await api('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: $('login-email').value, password: $('login-password').value }),
  });
  if (r.ok) go(r.data.role);
  else $('login-msg').textContent = (r.data && r.data.error) || 'Login failed';
});

$('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = $('reg-msg');
  const r = await api('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: $('reg-email').value, password: $('reg-password').value }),
  });
  msg.className = r.ok ? 'ok' : 'err';
  msg.textContent = r.ok ? 'Account created — you can log in now.' : (r.data && r.data.error) || 'Registration failed';
});
