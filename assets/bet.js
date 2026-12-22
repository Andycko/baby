/* Betting results page. Every bet is one JSON file in the Supabase Storage bucket "bets".
   Betting is closed: the bucket no longer accepts new files, and the publishable key below can only read. */
const API = 'https://slqgrfzhznpunnilvygp.supabase.co/storage/v1/object';
const KEY = 'sb_publishable_udPx8UtUYY9rJPd70PBKNw_h4psC5cW';
const RESULT = 'boy';

const TEXT = {
  en: {
    title: "IT'S A BOY!", other: 'Slovensky', winners: 'Winnings', losers: 'Losses',
    money: s => `£${s}`, loading: 'Counting the money…',
    pot: (n, sum) => `${n} bets, ${sum} in the pot`,
    won: (stake, back) => `Bet ${stake}, gets back ${back}`,
    lost: stake => `Bet ${stake} on girl`,
    how: rate => `Winners share the pot by bet size: every £1 on boy gets back about ${rate}, including the £1 itself.`,
    failed: "Couldn't load the results. Reload the page to try again.",
  },
  sk: {
    title: 'JE TO CHLAPEC!', other: 'English', winners: 'Výhry', losers: 'Prehry',
    money: s => `${s.replace('.', ',')} £`, loading: 'Počítame peniaze…',
    pot: (n, sum) => `${n} ${n === 1 ? 'tip' : n < 5 ? 'tipy' : 'tipov'}, v banku ${sum}`,
    won: (stake, back) => `Stávka ${stake}, dostane späť ${back}`,
    lost: stake => `Stávka ${stake} na dievča`,
    how: rate => `Výhercovia si delia bank podľa výšky stávky: za každú 1 £ na chlapca sa vráti približne ${rate} vrátane vloženej 1 £.`,
    failed: 'Výsledky sa nepodarilo načítať. Obnov stránku a skús to znova.',
  },
};
const $ = id => document.getElementById(id);
const langs = navigator.languages || [navigator.language || ''];
let lang = langs.some(l => /^(sk|cs)\b/i.test(l)) ? 'sk' : 'en';
let rows = null, failed = false;

const fileFor = name => [...new TextEncoder().encode(name.toLowerCase())]
  .map(b => b.toString(16).padStart(2, '0')).join('') + '.json';

// Works in pence. Each winner's share is rounded down, then the leftover pence go to
// the largest remainders, so the payouts always add up to exactly the pot.
function settle(bets) {
  const sum = list => list.reduce((s, b) => s + b.stake, 0);
  const winners = bets.filter(b => b.bet === RESULT), pot = sum(bets) * 100, winning = sum(winners);
  const out = bets.map(b => {
    const exact = b.bet === RESULT ? b.stake * pot / winning : 0;
    return { ...b, back: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let left = winners.length ? pot - out.reduce((s, b) => s + b.back, 0) : 0;
  for (const b of [...out].sort((x, y) => y.rest - x.rest)) if (left > 0) { b.back++; left--; }
  return out.map(b => ({ ...b, net: b.back - b.stake * 100 }));
}

function render() {
  const t = TEXT[lang];
  const money = pence => t.money((pence / 100).toFixed(2)), whole = pounds => t.money(String(pounds));
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = t[el.dataset.t]);
  $('lang').textContent = t.other;
  $('lang').lang = lang === 'sk' ? 'en' : 'sk';
  if (!rows) { $('pot').textContent = failed ? t.failed : t.loading; return; }
  const pot = rows.reduce((s, b) => s + b.stake, 0);
  const winning = rows.filter(b => b.bet === RESULT).reduce((s, b) => s + b.stake, 0);
  $('pot').textContent = t.pot(rows.length, whole(pot));
  $('how').textContent = winning ? t.how(money(pot / winning * 100)) : '';
  const span = (cls, text) => Object.assign(document.createElement('span'), { className: cls, textContent: text });
  for (const [id, won] of [['winners', true], ['losers', false]]) {
    const list = rows.filter(b => (b.bet === RESULT) === won).sort((a, b) => b.stake - a.stake);
    $(id).hidden = !list.length;
    $(id).querySelector('ul').replaceChildren(...list.map(b => {
      const li = document.createElement('li'), who = document.createElement('div');
      who.append(span('name', b.name), span('detail', won ? t.won(whole(b.stake), money(b.back)) : t.lost(whole(b.stake))));
      li.append(who, span('net', (won ? '+' : '−') + money(Math.abs(b.net))));
      return li;
    }));
  }
}

async function load() {
  const res = await fetch(`${API}/list/bets`, {
    method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix: '', limit: 1000 }),
  });
  if (!res.ok) throw new Error('list ' + res.status);
  const bets = await Promise.all((await res.json()).map(async ({ name: f }) => {
    const r = await fetch(`${API}/public/bets/${f}`);
    if (!r.ok) throw new Error('read ' + r.status);
    const b = await r.json().catch(() => null);
    // skip anything the betting form would not have written
    const ok = b && typeof b.name === 'string' && ['boy', 'girl'].includes(b.bet) &&
      Number.isInteger(b.stake) && b.stake >= 1 && b.stake <= 1000 && fileFor(b.name) === f;
    return ok ? b : null;
  }));
  rows = settle(bets.filter(Boolean));
}

$('lang').addEventListener('click', () => { lang = lang === 'sk' ? 'en' : 'sk'; render(); });
render();
load().then(() => {
  render();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) confetti(document.querySelector('.title'));
}).catch(() => { failed = true; render(); });
