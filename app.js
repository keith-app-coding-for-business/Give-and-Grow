// Shared by every page: header, footer, sign-in and data access.
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const READY = /^https?:\/\//.test(CONFIG.supabaseUrl) && !!CONFIG.supabaseKey && !CONFIG.supabaseKey.startsWith('PASTE');
const sb = READY && window.supabase ? window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey) : null;

const unwrap = ({ data, error }) => { if (error) throw error; return data; };
const client = () => { if (!sb) throw new Error(READY ? 'The sign-in service could not load. Check your connection and refresh.' : 'Sign-in is not set up yet. Add your Supabase URL and key to config.js.'); return sb; };

const api = {
  async signUp(email, password) {
    const data = unwrap(await client().auth.signUp({ email, password }));
    if (!data.session) throw new Error('Account created but not signed in. The site owner needs to turn off "Confirm email" in Supabase.');
  },
  async signIn(email, password) {
    unwrap(await client().auth.signInWithPassword({ email, password }));
  },
  async changePassword(password) {
    unwrap(await client().auth.updateUser({ password }));
  },
  async churchLists() {
    const [d, c] = await Promise.all(['denominations', 'churches'].map(t => client().from(t).select('*').order('name')));
    return { denominations: unwrap(d), churches: unwrap(c) };
  },
  async setChurch(v) {
    unwrap(await client().rpc('set_church', { p_church: v.church_id, p_denomination: v.denomination, p_other: v.church_other }));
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

/* ---------- denomination and church dropdowns ---------- */
async function churchPicker(box, required, current = {}) {
  const { denominations, churches } = await api.churchLists();
  const opt = (v, t, sel) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(t)}</option>`;
  const listed = denominations.some(d => d.name === current.denomination);
  const den = current.denomination ? (listed ? current.denomination : 'other') : '';
  box.innerHTML = `<label>Denomination<select data-p="den"${required ? ' required' : ''}><option value="">Choose</option>${denominations.map(d => opt(d.name, d.name, den)).join('')}${opt('other', 'Other', den)}</select></label>
    <label data-p="denBox">Your denomination<input data-p="denText" maxlength="100" value="${esc(den === 'other' ? current.denomination : '')}"></label>
    <label>Church${required ? '' : ' (optional)'}<select data-p="church"${required ? ' required' : ''}></select></label>
    <label data-p="otherBox">Church name<input data-p="other" maxlength="150" value="${esc(current.church_other || '')}"></label>`;
  const el = n => box.querySelector(`[data-p="${n}"]`);
  const fill = selected => {
    const d = denominations.find(x => x.name === el('den').value);
    el('church').innerHTML = '<option value="">Choose</option>' +
      churches.filter(c => d && c.denomination_id === d.id).map(c => opt(c.id, c.name, selected)).join('') + opt('other', 'Other', selected);
  };
  const show = () => {
    for (const [sel, wrap, input] of [['den', 'denBox', 'denText'], ['church', 'otherBox', 'other']]) {
      const on = el(sel).value === 'other'; el(wrap).hidden = !on; el(input).required = on;
    }
  };
  fill(current.church_id || (current.church_other ? 'other' : ''));
  el('den').onchange = () => { fill(''); show(); };
  el('church').onchange = show;
  show();
  return () => {
    const c = el('church').value, d = el('den').value;
    return {
      church_id: c && c !== 'other' ? c : null,
      denomination: d === 'other' ? el('denText').value.trim() : d,
      church_other: c === 'other' ? el('other').value.trim() : ''
    };
  };
}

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
