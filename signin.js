const q = new URLSearchParams(location.search);
const signUp = q.get('mode') === 'signup';
const role = q.get('role') === 'mentor' ? 'mentor' : 'mentee';

if (signUp) {
  $('title').textContent = `Sign up as a ${role}`;
  $('go').textContent = 'Create account';
  $('confirmBox').hidden = false; $('confirm').required = true;
  $('password').minLength = 10; $('password').autocomplete = 'new-password';
  $('password').placeholder = 'At least 10 characters';
  $('swap').innerHTML = 'Already a member? <a href="signin.html">Sign in</a>';
} else {
  $('password').autocomplete = 'current-password';
  $('forgot').textContent = `Forgot your password? Contact us${CONFIG.contactEmail ? ' at ' + CONFIG.contactEmail : ''}.`;
  $('swap').innerHTML = 'New here? <a href="join.html">Join</a>';
}

const next = async () => {
  const app = await api.application(await api.user());
  location.replace(app ? 'dashboard.html' : `apply.html?role=${role}`);
};
api.user().then(u => u && next()).catch(e => $('err').textContent = e.message);

$('form').onsubmit = async e => {
  e.preventDefault();
  const email = $('email').value.trim().toLowerCase(), password = $('password').value;
  $('err').textContent = '';
  if (signUp && password !== $('confirm').value) return $('err').textContent = 'The passwords do not match.';
  $('go').disabled = true;
  try {
    await (signUp ? api.signUp(email, password) : api.signIn(email, password));
    await next();
  } catch (x) { $('err').textContent = x.message; }
  $('go').disabled = false;
};
