/* Betting page. Every bet is one JSON file in the Supabase Storage bucket "bets".
   The key below is the publishable one: it may only list bets and add new ones.
   To remove a bet, delete its file in the Supabase dashboard (Storage > bets). */
const API = 'https://slqgrfzhznpunnilvygp.supabase.co/storage/v1/object';
const KEY = 'sb_publishable_udPx8UtUYY9rJPd70PBKNw_h4psC5cW';

const TEXT = {
  en: {
    boy: 'BOY', or: 'OR', girl: 'GIRL', other: 'Slovensky',
    nameLabel: 'Your name', betLabel: 'Your bet', place: 'Place my bet', placing: 'Placing…',
    stakeLabel: 'How much?', money: n => `£${n}`,
    payout: (stake, win) => `${stake} pays ${win} if you're right`,
    odds: o => `odds ${o}`, noOdds: 'no bets yet',
    count: (n, sum) => n === 0 ? 'No bets yet' : `${n === 1 ? '1 bet' : `${n} bets`}, ${sum} in the pot`,
    ok: (name, bet, sum) => `${name}, your bet is in: ${sum} on ${bet}!`,
    taken: name => `There is already a bet under “${name}”. Bets are final. If that wasn't you, add your surname.`,
    noName: 'Enter your name first.', noBet: 'Pick boy or girl first.', noStake: 'Enter a whole amount from £1 to £1000.',
    failed: 'Your bet was not saved. Check your connection and try again.',
    loadFailed: "Couldn't load the bets. Reload the page to try again.",
    termsTitle: 'The small print',
    terms: [
      'Whole pounds only, £1 to £1000. The baby does not accept crypto.',
      'Bets are final. “My finger slipped” is not a recognised legal defence.',
      'One bet per name. Inventing a cousin called Test2 is fraud.',
      'Winners share the pot by bet size. Bet £1, win like someone who bet £1.',
      'If nobody guesses right, the pot goes to the Nappy Fund. The Nappy Fund thanks you for your confidence.',
    ],
  },
  sk: {
    boy: 'CHLAPEC', or: 'ALEBO', girl: 'DIEVČA', other: 'English',
    nameLabel: 'Tvoje meno', betLabel: 'Tvoj tip', place: 'Podať tip', placing: 'Odosielam…',
    stakeLabel: 'Koľko?', money: n => `${String(n).replace('.', ',')} £`,
    payout: (stake, win) => `Za ${stake} dostaneš ${win}, ak uhádneš`,
    odds: o => `kurz ${o.replace('.', ',')}`, noOdds: 'bez tipov',
    count: (n, sum) => n === 0 ? 'Zatiaľ žiadne tipy' : `${n === 1 ? '1 tip' : n < 5 ? `${n} tipy` : `${n} tipov`}, v banku ${sum}`,
    ok: (name, bet, sum) => `${name}, tvoj tip je zapísaný: ${bet}, ${sum}!`,
    taken: name => `Pod menom „${name}“ už tip existuje. Tipy sa nedajú meniť. Ak nie je tvoj, pridaj priezvisko.`,
    noName: 'Najprv zadaj svoje meno.', noBet: 'Najprv vyber chlapca alebo dievča.', noStake: 'Zadaj celú sumu od 1 £ do 1000 £.',
    failed: 'Tip sa neuložil. Skontroluj pripojenie a skús to znova.',
    loadFailed: 'Tipy sa nepodarilo načítať. Obnov stránku a skús to znova.',
    termsTitle: 'Malé písmenká',
    terms: [
      'Len celé libry, od 1 £ do 1000 £. Bábätko neprijíma kryptomeny.',
      'Tipy sú konečné. „Ušmykol sa mi prst“ nie je uznávaná právna obhajoba.',
      'Jeden tip na jedno meno. Vymyslieť si bratranca menom Test2 je podvod.',
      'Výhercovia si delia bank podľa výšky stávky. Kto staví 1 £, vyhrá ako niekto, kto stavil 1 £.',
      'Ak neuhádne nikto, bank putuje do Plienkového fondu. Plienkový fond ďakuje za dôveru.',
    ],
  },
};
const CONFETTI = ['#8ccfdc', '#f0a9bb', '#bfe6ee', '#f6d3dc', '#ffffff', '#fde7a8'];   // both colours, so it hints at nothing
const $ = id => document.getElementById(id);
const langs = navigator.languages || [navigator.language || ''];
let lang = langs.some(l => /^(sk|cs)\b/i.test(l)) ? 'sk' : 'en';
let loaded = false, note = null;
const bets = new Map();   // file name -> { name, bet, stake, at }

const clean = s => s.normalize('NFC').replace(/\s+/g, ' ').trim();
// One bet per name: the file is called after the lowercased name, in hex so any alphabet works.
const fileFor = name => [...new TextEncoder().encode(clean(name).toLowerCase())]
  .map(b => b.toString(16).padStart(2, '0')).join('') + '.json';

const validStake = n => Number.isInteger(n) && n >= 1 && n <= 1000;
const readStake = () => { const s = $('stake').value.trim(); return /^\d+$/.test(s) ? Number(s) : NaN; };
const pot = sex => [...bets.values()].reduce((sum, b) => sum + (!sex || b.bet === sex ? b.stake : 0), 0);

// The whole pot is shared among the winners in proportion to their stakes.
function renderPayout() {
  const t = TEXT[lang], stake = readStake(), bet = new FormData($('form')).get('bet');
  const show = loaded && bet && validStake(stake);
  const win = show ? stake * (pot() + stake) / (pot(bet) + stake) : 0;
  $('payout').textContent = show ? t.payout(t.money(stake), t.money(Number.isInteger(win) ? win : win.toFixed(2))) : '';
}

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
    $('odds-' + sex).textContent = !loaded ? '' : pot(sex) ? t.odds((pot() / pot(sex)).toFixed(2)) : t.noOdds;
    $('list-' + sex).replaceChildren(...side.map(b => {
      const li = document.createElement('li');
      li.textContent = b.stake ? `${b.name}, ${t.money(b.stake)}` : b.name;
      return li;
    }));
  }
  $('count').textContent = loaded ? t.count(all.length, t.money(pot())) : '';
  $('split').classList.toggle('empty', !pot());
  $('split').firstElementChild.style.width = (pot() ? pot('boy') / pot() * 100 : 0) + '%';
  $('terms').replaceChildren(...t.terms.map(text => {
    const li = document.createElement('li');
    li.textContent = text;
    return li;
  }));
  $('note').textContent = note ? note.text(t) : '';
  $('note').classList.toggle('bad', !!note && note.bad);
  renderPayout();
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
      bets.set(f, { name: b.name, bet: b.bet, stake: validStake(b.stake) ? b.stake : 0, at: String(b.at) });
  }));
  loaded = true;
  render();
}

$('form').noValidate = true;
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const name = clean($('name').value);
  const bet = new FormData(e.target).get('bet'), stake = readStake();
  if (!name) { say(t => t.noName, true); $('name').focus(); return; }
  if (!bet) { say(t => t.noBet, true); return; }
  if (!validStake(stake)) { say(t => t.noStake, true); $('stake').focus(); return; }
  const button = $('place'), file = fileFor(name), record = { name, bet, stake, at: new Date().toISOString() };
  button.disabled = true;
  say(t => t.placing);
  try {
    const res = await fetch(`${API}/bets/${file}`, {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(record),
    });
    if (res.ok) {
      bets.set(file, record);
      e.target.reset();
      say(t => t.ok(name, t[bet], t.money(stake)));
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

$('form').addEventListener('input', () => {
  if (note && note.bad) { note = null; render(); }   // an old error no longer applies once they edit the form
  else renderPayout();
});
$('lang').addEventListener('click', () => { lang = lang === 'sk' ? 'en' : 'sk'; render(); });
render();
load().catch(() => { if (!note) say(t => t.loadFailed, true); });
setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 20000);
