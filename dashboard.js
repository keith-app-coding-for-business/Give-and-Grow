const LABELS = { areas: 'Mentorship areas', freq: 'How often', mode: 'Meeting format', place: 'Location', needs: 'Your needs', goal: 'Hoped-for outcome',
  faith: 'Time as a Christian', min: 'Youngest mentee age', max: 'Oldest mentee age', years: 'Years of work experience', job: 'Role and field', guide: 'Spiritual guidance experience',
  status: 'Relationship status', relyears: 'Years in relationships', insight: 'Relationship insight experience', why: 'Why you want to help', refname: 'Referee', refrel: 'Referee relationship', refemail: 'Referee email' };
const when = d => new Date(d).toLocaleString('en-AU', { dateStyle: 'full', timeStyle: 'short' });
const link = (url, text) => /^https?:\/\//i.test(url || '') ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : '';
let me, app, lists;
const churchName = () => lists.churches.find(c => c.id === app.church_id)?.name || app.church_other || 'Not set';

(async () => {
  try {
    me = await api.user();
    if (!me) return location.replace('signin.html');
    app = await api.application(me);
    $('userEmail').textContent = me.email;
    $('out').onclick = () => api.signOut();
    header(); lists = await api.churchLists(); profile(); accountForms();
    await showMatch();
    await nextCatchUp();
  } catch (e) { $('heroTitle').textContent = 'Something went wrong'; $('heroText').textContent = e.message; }
})();

function header() {
  $('hello').textContent = 'Welcome' + (app ? ', ' + app.name.split(' ')[0] : '');
  const set = (t, p) => { $('heroTitle').textContent = t; $('heroText').textContent = p; };
  if (!app) {
    set('Tell us about yourself', 'Finish your application so we can match you.');
    $('heroBtn').hidden = false; $('heroBtn').textContent = 'Finish your application';
    // Signed in without an application: let them choose a role directly.
    $('heroBtn').href = 'apply.html?role=mentee';
    $('heroText').insertAdjacentHTML('beforeend', ' <a style="color:#b6ec95;text-decoration:underline" href="apply.html?role=mentor">Applying as a mentor?</a>');
  } else if (app.role === 'mentor' && !app.approved) {
    set('Your application is in', 'A senior mentor or executive will contact you for a screening interview.');
  } else if (app.role === 'mentor') {
    set('You are in the mentor pool', 'We will let you know when we match you with a mentee.');
  } else {
    set('We are finding your mentor', 'We match on the support you need and your availability.');
  }
}

// Added for the admin dashboard: update the banner once a match exists.
async function showMatch() {
  const { data } = await client().from('matches').select('id').is('ended_at', null).limit(1);
  if (!data || !data.length) return;
  $('heroTitle').textContent = app && app.role === 'mentor' ? 'You have a mentee' : 'You have a mentor';
  $('heroText').textContent = 'Open Updates for their details and your next step.';
}

async function nextCatchUp() {
  const next = (await api.catchUps()).find(c => new Date(c.starts_at) > new Date());
  if (!next) return;
  $('nextText').textContent = when(next.starts_at);
  $('heroTitle').textContent = 'You have a catch up coming';
  $('heroText').textContent = `With ${partner(next)}, ${when(next.starts_at)}.`;
}
const partner = c => c.mentor_id === me.id ? c.mentee_name : c.mentor_name;

function profile() {
  if (!app) { $('details').innerHTML = '<p>No application yet.</p>'; return; }
  const rows = [['Name', app.name], ['Joined as', app.role], ['Age', app.age], ['Gender', app.gender], ['Email', app.email], ['Denomination', app.denomination || 'Not set'], ['Church', churchName()],
    ...Object.entries(app.details).filter(([k, v]) => k !== 'church' && v && v.length).map(([k, v]) => [LABELS[k] || k, [].concat(v).join(', ')])];
  $('details').innerHTML = `<dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` +
    `<p>To change your details, contact us${CONFIG.contactEmail ? ' at ' + esc(CONFIG.contactEmail) : ''}.</p>`;
}

async function accountForms() {
  $('profile').insertAdjacentHTML('beforeend', `${app ? '<form class="card" id="churchForm"><h2>Your church</h2><p>Changing church as a mentor means being approved again.</p><div id="churchFields"></div><button>Save church</button><p class="msg" role="alert"></p></form>' : ''}
    <form class="card" id="passForm"><h2>Change password</h2><label>New password<input type="password" minlength="10" autocomplete="new-password" required></label><button>Update password</button><p class="msg" role="alert"></p></form>`);
  $('passForm').onsubmit = async e => {
    e.preventDefault(); const msg = $('passForm').querySelector('.msg');
    try { await api.changePassword($('passForm').querySelector('input').value); $('passForm').reset(); msg.textContent = 'Password updated.'; }
    catch (x) { msg.textContent = x.message; }
  };
  if (!app) return;
  const read = await churchPicker($('churchFields'), app.role === 'mentor', app);
  $('churchForm').onsubmit = async e => {
    e.preventDefault();
    try { await api.setChurch(read()); location.reload(); }
    catch (x) { $('churchForm').querySelector('.msg').textContent = x.message; }
  };
}

const POPUPS = {
  async resources() {
    const r = await api.resources();
    return ['Resources', r.map(x => `<div class="item"><b>${esc(x.title)}</b><p>${esc(x.description)}</p>${link(x.url, 'Open')}</div>`).join('') || '<p>No resources yet.</p>'];
  },
  async updates() {
    const r = await api.updates();
    return ['Updates', r.map(x => `<div class="item"><b>${esc(x.title)}</b><br><small>${new Date(x.created_at).toLocaleDateString('en-AU')}</small><p>${esc(x.body)}</p></div>`).join('') || '<p>No updates yet.</p>'];
  },
  async catchup() {
    const [all, done] = await Promise.all([api.catchUps(), api.summaries()]);
    const now = new Date(), next = all.find(c => new Date(c.starts_at) > now);
    const due = all.filter(c => new Date(c.starts_at) <= now && !done.some(s => s.catch_up_id === c.id));
    let h = next
      ? `<p><b>${esc(when(next.starts_at))}</b><br>With ${esc(partner(next))}<br>${esc(next.location)}</p>${link(next.location, 'Join meeting')}`
      : '<p>No catch up is scheduled yet. Once you are matched, share your times for the next 2 weeks and your mentor will send the invitation.</p>';
    h += `<p>${link(CONFIG.when2meetUrl, 'Share your availability on when2meet')}</p>`;
    // The process asks both people to summarise every meeting.
    h += due.map(c => `<form class="item" data-id="${esc(c.id)}"><label>Your summary of the catch up with ${esc(partner(c))}, ${esc(when(c.starts_at))}<textarea rows="4" required maxlength="5000"></textarea></label><button>Save summary</button><p class="msg" role="alert"></p></form>`).join('');
    return ['Next catch up', h];
  }
};

async function open(name) {
  $('popTitle').textContent = 'Loading…'; $('popBody').innerHTML = '';
  if (!$('pop').open) $('pop').showModal();
  try {
    const [title, html] = await POPUPS[name]();
    $('popTitle').textContent = title; $('popBody').innerHTML = html;
    $('popBody').querySelectorAll('form').forEach(f => f.onsubmit = async e => {
      e.preventDefault();
      try { await api.addSummary(f.dataset.id, f.querySelector('textarea').value.trim()); open('catchup'); }
      catch (x) { f.querySelector('.msg').textContent = x.message; }
    });
  } catch (e) { $('popTitle').textContent = 'Something went wrong'; $('popBody').textContent = e.message; }
}

document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => open(b.dataset.open));
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
  document.querySelectorAll('[data-tab]').forEach(t => t.removeAttribute('aria-current'));
  b.setAttribute('aria-current', 'page');
  ['overview', 'profile'].forEach(i => $(i).hidden = i !== b.dataset.tab);
});
