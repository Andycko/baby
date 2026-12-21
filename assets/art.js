/* ---------- illustrations (lambs & clouds), drawn as SVG ---------- */
const NS = 'http://www.w3.org/2000/svg';
let uid = 0;
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

const PALETTES = {
  sky:     ['#eef9fb', '#c4e5ee', '#94cbd9'],
  blue:    ['#eaf6f9', '#b9deea', '#8fc6d6'],
  pink:    ['#fdf0f3', '#f4cad5', '#e6a5b8'],
  rainbow: ['#fff3c9', '#fcd3c0', '#f3b3c8'],
};

function cloud(x, y, w, h, palette, seed) {
  const id = 'c' + (++uid), r = rng(seed), [c0, c1, c2] = PALETTES[palette];
  const puffs = [[.15,.64,.17],[.31,.48,.24],[.51,.37,.3],[.71,.47,.25],[.86,.63,.17]];
  const P = puffs.map(([px, py, pr]) => [x + px * w, y + py * h, pr * h * 1.15 * (.94 + r() * .12)]);
  const horiz = palette === 'rainbow';
  const shape = P.map(([cx, cy, pr]) => `<circle cx="${cx}" cy="${cy}" r="${pr}"/>`).join('') +
    `<rect x="${x + .05 * w}" y="${y + .5 * h}" width="${.9 * w}" height="${.42 * h}" rx="${.21 * h}"/>`;
  return `<defs>
    <linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${horiz ? x : 0}" y1="${horiz ? y + h : y}" x2="${horiz ? x + w : 0}" y2="${horiz ? y : y + h}">
      <stop offset="0" stop-color="${c0}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="${id}h" gradientUnits="userSpaceOnUse" cx="${x + .42 * w}" cy="${y + .3 * h}" r="${.42 * w}">
      <stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <filter id="${id}f" x="-20%" y="-40%" width="140%" height="180%">
      <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="${seed}"/>
      <feDisplacementMap in="SourceGraphic" scale="4"/>
      <feGaussianBlur stdDeviation="1"/>
    </filter></defs>
  <g filter="url(#${id}f)">
    <g fill="url(#${id}g)">${shape}</g>
    <g fill="url(#${id}h)">${shape}</g>
    <g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${h * .03}">
      ${P.slice(1, 4).map(([cx, cy, pr]) => `<path d="M${cx - pr * .7} ${cy - pr * .2} a${pr * .75} ${pr * .75} 0 0 1 ${pr * .9} -${pr * .55}"/>`).join('')}
    </g>
  </g>`;
}

/* a fluffy wool patch: scalloped outline of little curls around an ellipse */
function wool(cx, cy, rx, ry, cr, seed, curls = true) {
  const r = rng(seed);
  const per = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  const n = Math.max(6, Math.round(per / (cr * 1.25)));
  let bumps = '', inner = '';
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + r() * .1;
    bumps += `<circle cx="${(cx + rx * Math.cos(a)).toFixed(1)}" cy="${(cy + ry * Math.sin(a)).toFixed(1)}" r="${(cr * (.85 + r() * .3)).toFixed(1)}"/>`;
  }
  if (curls) for (let i = 0; i < Math.round(rx * ry / 120); i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * .7;
    const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, k = cr * (.45 + r() * .3);
    inner += `<path d="M${(x - k).toFixed(1)} ${y.toFixed(1)} a${k.toFixed(1)} ${k.toFixed(1)} 0 0 1 ${(2 * k).toFixed(1)} 0"/>`;
  }
  return `<g fill="url(#woolBump)" stroke="#e6dcd3" stroke-width=".9">${bumps}</g>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#woolBody)"/>
    <g fill="none" stroke="#e8ded6" stroke-width="1.1" stroke-linecap="round">${inner}</g>`;
}

function hoof(cx, cy, rx, ry, rot = 0) {
  return `<g transform="rotate(${rot} ${cx} ${cy})">
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#6a4c3b"/>
    <ellipse cx="${cx - rx * .25}" cy="${cy - ry * .3}" rx="${rx * .45}" ry="${ry * .35}" fill="#8b6a56" opacity=".7"/>
    <path d="M${cx} ${cy - ry * .2} v${ry * .9}" stroke="#4a3328" stroke-width="1"/></g>`;
}

function lamb(palette) {
  return cloud(2, 112, 196, 80, palette, palette === 'blue' ? 21 : 37) + `
  <ellipse cx="100" cy="158" rx="52" ry="7" fill="#7a6a66" opacity=".12"/>
  <!-- back legs, pointing at us -->
  ${wool(68, 150, 17, 11, 6, 3, false)}${wool(132, 150, 17, 11, 6, 4, false)}
  ${hoof(55, 154, 7, 8, -10)}${hoof(145, 154, 7, 8, 10)}
  <!-- body -->
  ${wool(100, 117, 38, 33, 9, 7)}
  <!-- front legs -->
  <ellipse cx="81" cy="124" rx="9" ry="18" transform="rotate(8 81 124)" fill="url(#woolBody)" stroke="#e6dcd3"/>
  <ellipse cx="119" cy="124" rx="9" ry="18" transform="rotate(-8 119 124)" fill="url(#woolBody)" stroke="#e6dcd3"/>
  ${hoof(79, 142, 6, 5)}${hoof(121, 142, 6, 5)}
  <!-- ears -->
  <g transform="rotate(-18 70 66)"><ellipse cx="70" cy="66" rx="17" ry="8" fill="#f7eee9" stroke="#e8dad3"/>
    <ellipse cx="68" cy="66.5" rx="11" ry="4.3" fill="#f2b8c4"/></g>
  <g transform="rotate(18 130 66)"><ellipse cx="130" cy="66" rx="17" ry="8" fill="#f7eee9" stroke="#e8dad3"/>
    <ellipse cx="132" cy="66.5" rx="11" ry="4.3" fill="#f2b8c4"/></g>
  <!-- head -->
  <ellipse cx="100" cy="70" rx="24" ry="22" fill="url(#faceG)" stroke="#eadbd3" stroke-width=".8"/>
  <ellipse cx="100" cy="80" rx="13" ry="9" fill="#fffaf7" opacity=".9"/>
  ${wool(100, 50, 15, 7, 6.5, 12, false)}
  <!-- face -->
  <ellipse cx="91" cy="69" rx="3" ry="3.6" fill="#3b2a24"/><ellipse cx="109" cy="69" rx="3" ry="3.6" fill="#3b2a24"/>
  <circle cx="92" cy="67.6" r="1.1" fill="#fff"/><circle cx="110" cy="67.6" r="1.1" fill="#fff"/>
  <ellipse cx="84" cy="77" rx="4.5" ry="2.6" fill="#f5b9c4" opacity=".75"/><ellipse cx="116" cy="77" rx="4.5" ry="2.6" fill="#f5b9c4" opacity=".75"/>
  <path d="M96.5 77 q3.5 -1.5 7 0 q-1 3 -3.5 3.4 q-2.5 -.4 -3.5 -3.4z" fill="#e3a0ad"/>
  <path d="M100 80.4 v2.2 M97 83.6 q3 2.2 6 0" stroke="#b9848b" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
}

document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <radialGradient id="woolBump" cx="35%" cy="30%" r="75%">
    <stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f8f3ee"/><stop offset="1" stop-color="#e9dfd6"/>
  </radialGradient>
  <radialGradient id="woolBody" cx="42%" cy="35%" r="70%">
    <stop offset="0" stop-color="#ffffff"/><stop offset=".75" stop-color="#faf6f2"/><stop offset="1" stop-color="#efe6de"/>
  </radialGradient>
  <radialGradient id="faceG" cx="45%" cy="40%" r="65%">
    <stop offset="0" stop-color="#fffbf8"/><stop offset="1" stop-color="#f3e4dd"/>
  </radialGradient></defs></svg>`);

let artCount = 0;
function drawArt(root = document) {
  root.querySelectorAll('svg[data-art]:empty').forEach(svg => {
    const pal = svg.dataset.palette;
    svg.innerHTML = svg.dataset.art === 'lamb' ? lamb(pal) : cloud(4, 6, 192, 100, pal, 50 + artCount++);
  });
}
drawArt();

