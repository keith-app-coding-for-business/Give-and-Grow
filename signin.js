const q = new URLSearchParams(location.search);
const signUp = q.get('mode') === 'signup';
const role = q.get('role') === 'mentor' ? 'mentor' : 'mentee';
let email = '', wait = 0;

if (signUp) {
  $('title').textContent = `Sign up as a ${role}`;
  $('swap').innerHTML = 'Already a member? <a href="signin.html">Sign in</a>';
} else {
  $('swap').innerHTML = 'New here? <a href="join.html">Join</a>';
}

const next = async () => {
  const app = await api.application(await api.user());
  location.replace(app ? 'dashboard.html' : `apply.html?role=${role}`);
};
api.user().then(u => u && next()).catch(e => $('err').textContent = e.message);

async function run(button, fn) {
  $('err').textContent = ''; button.disabled = true;
  try { await fn(); } catch (e) {
    $('err').textContent = /signups not allowed/i.test(e.message) ? 'No account found for that email. Please join first.' : e.message;
  }
  button.disabled = false;
}

// The server allows one code per minute, so the resend button counts down.
function countdown() {
  wait = 60; const b = $('again'); b.disabled = true;
  const t = setInterval(() => {
    b.textContent = --wait > 0 ? `Send a new code (${wait}s)` : 'Send a new code';
    if (wait <= 0) { b.disabled = false; clearInterval(t); }
  }, 1000);
}

async function send() {
  await api.sendCode(email, signUp);
  $('emailForm').hidden = true; $('codeForm').hidden = false;
  $('sent').textContent = `We sent a code to ${email}. Check your spam folder too.`;
  $('code').focus();
}

$('emailForm').onsubmit = e => {
  e.preventDefault(); email = $('email').value.trim().toLowerCase();
  run(e.submitter, async () => { await send(); countdown(); });
};
$('codeForm').onsubmit = e => {
  e.preventDefault();
  run(e.submitter, async () => { await api.verify(email, $('code').value.trim()); await next(); });
};
$('again').onclick = () => run($('again'), async () => { await send(); countdown(); });
$('change').onclick = () => { $('codeForm').hidden = true; $('emailForm').hidden = false; $('code').value = ''; $('err').textContent = ''; };
