/* Betting page. Every bet is one JSON file in the Supabase Storage bucket "bets".
   The key below is the publishable one: it may only list bets and add new ones.
   To remove a bet, delete its file in the Supabase dashboard (Storage > bets). */
const API = 'https://slqgrfzhznpunnilvygp.supabase.co/storage/v1/object';
const KEY = 'sb_publishable_udPx8UtUYY9rJPd70PBKNw_h4psC5cW';

const TEXT = {
  en: {
    boy: 'BOY', or: 'OR', girl: 'GIRL', other: 'Slovensky',
    nameLabel: 'Your name', betLabel: 'Your bet', place: 'Place my bet', placing: 'Placing…',
    odds: o => `odds ${o}`,
    count: n => n === 0 ? 'No bets yet' : n === 1 ? '1 bet placed' : `${n} bets placed`,
    ok: (name, bet) => `${name}, your bet is in: ${bet}!`,
    taken: name => `There is already a bet under “${name}”. Bets are final. If that wasn't you, add your surname.`,
    noName: 'Enter your name first.', noBet: 'Pick boy or girl first.',
    failed: 'Your bet was not saved. Check your connection and try again.',
    loadFailed: "Couldn't load the bets. Reload the page to try again.",
  },
  sk: {
    boy: 'CHLAPEC', or: 'ALEBO', girl: 'DIEVČA', other: 'English',
    nameLabel: 'Tvoje meno', betLabel: 'Tvoj tip', place: 'Podať tip', placing: 'Odosielam…',
    odds: o => `kurz ${o.replace('.', ',')}`,
    count: n => n === 0 ? 'Zatiaľ žiadne tipy' : n === 1 ? '1 tip' : n < 5 ? `${n} tipy` : `${n} tipov`,
    ok: (name, bet) => `${name}, tvoj tip je zapísaný: ${bet}!`,
    taken: name => `Pod menom „${name}“ už tip existuje. Tipy sa nedajú meniť. Ak nie je tvoj, pridaj priezvisko.`,
    noName: 'Najprv zadaj svoje meno.', noBet: 'Najprv vyber chlapca alebo dievča.',
    failed: 'Tip sa neuložil. Skontroluj pripojenie a skús to znova.',
    loadFailed: 'Tipy sa nepodarilo načítať. Obnov stránku a skús to znova.',
  },
};
const CONFETTI = ['#8ccfdc', '#f0a9bb', '#bfe6ee', '#f6d3dc', '#ffffff', '#fde7a8'];   // both colours, so it hints at nothing
const $ = id => document.getElementById(id);
const langs = navigator.languages || [navigator.language || ''];
let lang = langs.some(l => /^(sk|cs)\b/i.test(l)) ? 'sk' : 'en';
let loaded = false, note = null;
const bets = new Map();   // file name -> { name, bet, at }

const clean = s => s.normalize('NFC').replace(/\s+/g, ' ').trim();
// One bet per name: the file is called after the lowercased name, in hex so any alphabet works.
const fileFor = name => [...new TextEncoder().encode(clean(name).toLowerCase())]
  .map(b => b.toString(16).padStart(2, '0')).join('') + '.json';

function render() {
  const t = TEXT[lang];
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = t[el.dataset.t]);
  $('title').classList.toggle('stacked', lang === 'sk');
  $('lang').textContent = t.other;
  $('lang').lang = lang === 'sk' ? 'en' : 'sk';
  const all = [...bets.values()].sort((a, b) => a.at < b.at ? -1 : 1);
  for (const sex of ['boy', 'girl']) {
    const side = all.filter(b => b.bet === sex);
    $('n-' + sex).textContent = loaded ? side.length : '';
    // pool odds, with one imaginary bet per side so an empty side still has a price
    $('odds-' + sex).textContent = loaded ? t.odds(((all.length + 2) / (side.length + 1)).toFixed(2)) : '';
    $('list-' + sex).replaceChildren(...side.map(b => {
      const li = document.createElement('li');
      li.textContent = b.name;
      return li;
    }));
  }
  $('count').textContent = loaded ? t.count(all.length) : '';
  $('split').classList.toggle('empty', !all.length);
  $('split').firstElementChild.style.width = (all.length ? all.filter(b => b.bet === 'boy').length / all.length * 100 : 0) + '%';
  $('note').textContent = note ? note.text(t) : '';
  $('note').classList.toggle('bad', !!note && note.bad);
}
function say(text, bad = false) { note = { text, bad }; render(); }

async function load() {
  const res = await fetch(`${API}/list/bets`, {
    method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix: '', limit: 1000 }),
  });
  if (!res.ok) throw new Error('list ' + res.status);
  const files = (await res.json()).map(f => f.name);
  const wanted = new Set(files);
  for (const f of bets.keys()) if (!wanted.has(f)) bets.delete(f);
  await Promise.all(files.filter(f => !bets.has(f)).map(async f => {
    const r = await fetch(`${API}/public/bets/${f}`);
    if (!r.ok) throw new Error('read ' + r.status);
    const b = await r.json().catch(() => null);
    // The bucket is open to anyone with the link, so skip files this page would not have written.
    if (b && typeof b.name === 'string' && b.name.length <= 24 && ['boy', 'girl'].includes(b.bet) && fileFor(b.name) === f)
      bets.set(f, { name: b.name, bet: b.bet, at: String(b.at) });
  }));
  loaded = true;
  render();
}

$('form').noValidate = true;
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const name = clean($('name').value);
  const bet = new FormData(e.target).get('bet');
  if (!name) { say(t => t.noName, true); $('name').focus(); return; }
  if (!bet) { say(t => t.noBet, true); return; }
  const button = $('place'), file = fileFor(name), record = { name, bet, at: new Date().toISOString() };
  button.disabled = true;
  say(t => t.placing);
  try {
    const res = await fetch(`${API}/bets/${file}`, {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(record),
    });
    if (res.ok) {
      bets.set(file, record);
      e.target.reset();
      say(t => t.ok(name, t[bet]));
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) confetti($('place'), CONFETTI);
    } else {
      const err = await res.json().catch(() => ({}));
      if (res.status === 409 || String(err.statusCode) === '409') say(t => t.taken(name), true);
      else say(t => t.failed, true);
    }
  } catch { say(t => t.failed, true); }
  button.disabled = false;
  load().catch(() => {});
});

$('lang').addEventListener('click', () => { lang = lang === 'sk' ? 'en' : 'sk'; render(); });
render();
load().catch(() => { if (!note) say(t => t.loadFailed, true); });
setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 20000);
