// Shared by every page: header, footer, sign-in and data access.
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const READY = /^https?:\/\//.test(CONFIG.supabaseUrl) && !!CONFIG.supabaseKey && !CONFIG.supabaseKey.startsWith('PASTE');
const sb = READY && window.supabase ? window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey) : null;

const unwrap = ({ data, error }) => { if (error) throw error; return data; };
const client = () => { if (!sb) throw new Error(READY ? 'The sign-in service could not load. Check your connection and refresh.' : 'Sign-in is not set up yet. Add your Supabase URL and key to config.js.'); return sb; };

const api = {
  async sendCode(email, isSignUp) {
    unwrap(await client().auth.signInWithOtp({ email, options: { shouldCreateUser: isSignUp } }));
  },
  async verify(email, code) {
    unwrap(await client().auth.verifyOtp({ email, token: code, type: 'email' }));
  },
  async user() {
    return (await client().auth.getSession()).data.session?.user || null;
  },
  async signOut() {
    await client().auth.signOut();
    location.href = 'index.html';
  },
  async application(u) {
    return unwrap(await client().from('applications').select('*').eq('user_id', u.id).maybeSingle());
  },
  async apply(row) {
    unwrap(await client().from('applications').insert(row));
  },
  async resources() {
    return unwrap(await client().from('resources').select('*').order('created_at', { ascending: false }));
  },
  async updates() {
    return unwrap(await client().from('updates').select('*').order('created_at', { ascending: false }).limit(20));
  },
  async catchUps() {
    return unwrap(await client().from('catch_ups').select('*').order('starts_at'));
  },
  async summaries() {
    return unwrap(await client().from('summaries').select('catch_up_id'));
  },
  async addSummary(catch_up_id, body) {
    unwrap(await client().from('summaries').insert({ catch_up_id, body }));
  }
};

/* ---------- header and footer ---------- */
async function layout() {
  document.querySelectorAll('.org').forEach(e => e.textContent = CONFIG.orgName);
  const nav = $('nav');
  if (!nav) return;
  let u = null;
  try { u = await api.user(); } catch (e) {}
  const here = location.pathname.split('/').pop() || 'index.html';
  const links = [['about.html', 'About'], ['what-we-do.html', 'What we do'], ['how-it-works.html', 'How it works'],
    ...(u ? [['dashboard.html', 'Dashboard']] : [['join.html', 'Join'], ['signin.html', 'Sign in']])];
  nav.innerHTML = `<a class="brand" href="index.html">${esc(CONFIG.orgName)}</a>` +
    links.map(([h, t]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  document.body.insertAdjacentHTML('beforeend', `<footer><div class="w">${esc(CONFIG.orgName)} · For adults aged 18 and over.</div></footer>`);
}
layout();
