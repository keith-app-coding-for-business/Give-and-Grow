const role = new URLSearchParams(location.search).get('role') === 'mentor' ? 'mentor' : 'mentee';
const AREAS = ['Career', 'Spiritual', 'Relationships', 'Personal development'];
const inp = (n, l, t = 'text', x = 'required') => `<label>${l}<input name="${n}" type="${t}" ${x}></label>`;
const sel = (n, l, o) => `<label>${l}<select name="${n}" required><option value="">Choose</option>${o.map(v => `<option>${v}</option>`).join('')}</select></label>`;
const EXTRA = {
  Career: inp('years', 'Years of work experience', 'number', 'min="0"') + inp('job', 'Role and field', 'text', ''),
  Spiritual: inp('guide', 'Experience giving spiritual guidance', 'text', ''),
  Relationships: inp('status', 'Relationship status', 'text', '') + inp('relyears', 'Years in relationships', 'number', 'min="0"') + inp('insight', 'Experience giving relationship insights', 'text', ''),
  'Personal development': inp('why', 'Why you want to help, and what insights you hope to give', 'text', '')
};

(async () => {
  try {
    const u = await api.user();
    if (!u) return location.replace('join.html');
    if (await api.application(u)) return location.replace('dashboard.html');
    await build(u);
  } catch (e) { $('err').textContent = e.message; }
})();

async function build(u) {
  const m = role === 'mentor', f = $('f');
  $('ft').textContent = (m ? 'Mentor' : 'Mentee') + ' details';
  f.innerHTML = inp('name', 'Full name') + inp('age', 'Age', 'number', 'required min="18" max="110"') +
    sel('gender', 'Gender', ['Female', 'Male']) +
    inp('email', 'Email address', 'email', `readonly value="${esc(u.email)}"`) +
    '<div id="churchBox"></div>' +
    `<fieldset><legend>${m ? 'How you want to serve' : 'Type of mentorship'} (one or more)</legend>${AREAS.map(a => `<label class="c"><input type="checkbox" name="areas" value="${a}">${a}</label>`).join('')}</fieldset>` +
    (m ? AREAS.map((a, i) => `<fieldset id="x${i}" hidden disabled><legend>${a}</legend>${EXTRA[a]}</fieldset>`).join('') +
        inp('faith', 'How long you have been a Christian') +
        inp('min', 'Youngest age you want to mentor', 'number', 'required min="18"') +
        inp('max', 'Oldest age you want to mentor', 'number', 'required min="18"')
      : inp('needs', 'Tell us more about your needs') + inp('goal', 'What outcome do you hope for?')) +
    sel('freq', 'How often do you intend to meet?', ['Weekly', 'Fortnightly', 'Monthly']) +
    sel('mode', 'Meet in person or online?', ['In person', 'Online', 'Either']) +
    inp('place', 'Location (if in person)', 'text', '') +
    (m ? '<fieldset><legend>Referee (cannot be family)</legend>' + inp('refname', 'Referee name') + inp('refrel', 'How they know you') + inp('refemail', 'Referee email', 'email') + '</fieldset>' : '') +
    '<label class="c"><input type="checkbox" required>I agree to my details, including church and faith information, being used for screening and matching.</label>' +
    '<button>Send application</button>';

  if (m) f.querySelectorAll('[name=areas]').forEach((b, i) => b.onchange = () => { $('x' + i).hidden = $('x' + i).disabled = !b.checked; });

  const church = await churchPicker($('churchBox'), m);

  f.onsubmit = async e => {
    e.preventDefault();
    const d = new FormData(f), p = Object.fromEntries(d), areas = d.getAll('areas'), err = t => $('err').textContent = t;
    if (!areas.length) return err('Choose at least one type of mentorship.');
    if (m && +p.min > +p.max) return err('The youngest age must not be above the oldest.');
    if (p.mode !== 'Online' && !p.place.trim()) return err('Add your location for in-person meetings.');
    const { name, age, gender, email, ...details } = p;
    e.submitter.disabled = true; err('');
    try {
      await api.apply({ ...church(), role, name, age: +age, gender, email: u.email, details: { ...details, areas } });
      location.href = 'dashboard.html';
    } catch (x) { err(x.message); e.submitter.disabled = false; }
  };
}
