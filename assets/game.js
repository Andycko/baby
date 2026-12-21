/* Tic-tac-toe scratch card. Page text comes from window.T (set by each language page). */
/* ---------- deal a board ----------
   Exactly one line of three boys, no line of three girls, 5 boys / 4 girls like a real finished game.
   The winning line is picked at random every load. */
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function deal() {
  for (;;) {
    const win = LINES[Math.floor(Math.random() * LINES.length)];
    const rest = [...Array(9).keys()].filter(i => !win.includes(i)).sort(() => Math.random() - .5);
    const cells = Array(9).fill('girl');
    win.forEach(i => cells[i] = 'boy');
    rest.slice(0, 2).forEach(i => cells[i] = 'boy');
    const lines = sex => LINES.filter(l => l.every(i => cells[i] === sex));
    if (lines('boy').length === 1 && lines('girl').length === 0) return { cells, win };
  }
}
const { cells, win } = deal();
const board = document.getElementById('board');
cells.forEach(sex => board.insertAdjacentHTML('beforeend', `
  <div class="tile scratch" data-sex="${sex}">
    <div class="under">
      <svg class="lamb" data-art="lamb" data-palette="${sex === 'boy' ? 'blue' : 'pink'}" viewBox="0 0 200 190" aria-hidden="true"></svg>
      <div class="word${T[sex].length > 4 ? ' long' : ''}">${T[sex]}</div>
    </div>
    <canvas aria-label="${T.scratchAria}"></canvas>
  </div>`));
drawArt(board);

const result = document.getElementById('result');
const tiles = [...document.querySelectorAll('.tile')];
let won = false;

function drawStrike() {
  // centre of a cell in board percentages
  const c = i => [(i % 3) * 33.33 + 16.67, Math.floor(i / 3) * 33.33 + 16.67];
  const [a, b] = [c(win[0]), c(win[2])];
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ext = 9 / len; // overshoot a little
  const line = document.getElementById('strike');
  line.setAttribute('x1', a[0] - dx * ext); line.setAttribute('y1', a[1] - dy * ext);
  line.setAttribute('x2', b[0] + dx * ext); line.setAttribute('y2', b[1] + dy * ext);
  board.classList.add('won');
}

tiles.forEach(t => setupScratch(t, {
  shape: 'rect',
  threshold: .45,
  brushSize: .24,
  label: '?',
  onReveal() {
    if (navigator.vibrate) navigator.vibrate(20);
    if (won) return;
    if (win.every(i => tiles[i].classList.contains('done'))) {
      won = true;
      win.forEach(i => tiles[i].classList.add('match'));
      drawStrike();
      setTimeout(() => {
        result.classList.add('won');
        if (navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 80]);
        confetti(result, undefined, 1.5);
      }, 700);
    } else {
      const left = tiles.filter(x => !x.classList.contains('done')).length;
      result.querySelector('.hint').textContent = T.left(left);
    }
  }
}));
