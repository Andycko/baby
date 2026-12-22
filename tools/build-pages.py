"""Writes en/index.html and sk/index.html from one template. Run from the repo root: python3 tools/build-pages.py"""
import json
PAGE = '''<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="UTF-8">
<script>
  // Closed until the party: without ?enabled=true, go to the betting page. Remove this script to open it.
  if (new URLSearchParams(location.search).get('enabled') !== 'true') {{
    document.documentElement.style.display = 'none';
    location.replace('../bet/');
  }}
</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#ffffff">
<link rel="alternate" hreflang="en" href="../en/">
<link rel="alternate" hreflang="sk" href="../sk/">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Titan+One&family=Montserrat:ital,wght@0,500;0,600;0,800;1,700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/common.css?v=7">
<link rel="stylesheet" href="../assets/game.css?v=7">
</head>
<body>
<main class="card">
  <header class="head">
    <svg class="cloud left" data-art="cloud" data-palette="sky" viewBox="0 0 200 110" aria-hidden="true"></svg>
    <svg class="cloud right" data-art="cloud" data-palette="rainbow" viewBox="0 0 200 110" aria-hidden="true"></svg>

    <div class="blocks" aria-label="Baby">
      <div class="block">B</div><div class="block">A</div><div class="block">B</div><div class="block">Y</div>
    </div>

    <h1 class="title{title_cls}"><span class="boy">{BOY}</span><span class="or">{OR}</span><span class="girl">{GIRL}</span></h1>
  </header>

  <p class="rules">{rules}</p>

  <div class="ticket">
    <div class="board" id="board">
      <svg class="strike" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line id="strike"/></svg>
    </div>
  </div>

  <div class="result" id="result" aria-live="polite">
    <div class="hint">{hint}</div>
    <div class="big{big_cls}">{won}</div>
  </div>

  <canvas id="confetti"></canvas>
</main>

<script>
const T = {{
  boy: {boy_word}, girl: {girl_word},
  scratchAria: {aria},
  left: {left}
}};
</script>
<script src="../assets/art.js?v=7"></script>
<script src="../assets/scratch.js?v=7"></script>
<script src="../assets/game.js?v=7"></script>
</body>
</html>
'''
J = json.dumps
pages = {
  'en': dict(lang='en', title='Baby Szalma — Boy or Girl?',
    desc='Scratch the tic-tac-toe card: three in a row tells you, boy or girl?',
    title_cls='', BOY='BOY', OR='OR', GIRL='GIRL',
    rules='Get <b>3 in a row</b> to find out!', hint='Scratch the squares',
    won="IT'S A BOY!", big_cls='',
    boy_word=J('BOY'), girl_word=J('GIRL'), aria=J('Scratch to reveal'),
    left='n => `Keep going… ${n} left`'),
  'sk': dict(lang='sk', title='Bábätko Szalma — chlapec alebo dievča?',
    desc='Zotri políčka na piškvorkách: tri v rade prezradia, či to bude chlapec alebo dievča.',
    title_cls=' stacked', BOY='CHLAPEC', OR='ALEBO', GIRL='DIEVČA',
    rules='Nájdi <b>3 v rade</b> a dozvieš sa to!', hint='Zotri políčka',
    won='JE TO CHLAPEC!', big_cls=' long',
    boy_word=J('CHLAPEC'), girl_word=J('DIEVČA'), aria=J('Zotri a odhaľ'),
    left="n => `Len tak ďalej… ${n === 1 ? 'zostáva 1 políčko' : n < 5 ? `zostávajú ${n} políčka` : `zostáva ${n} políčok`}`"),
}
for k, v in pages.items():
    open(f'{k}/index.html', 'w').write(PAGE.format(**v))
