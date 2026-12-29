// Remember an explicit preference. The default palette matches the illustration.
const theme = document.querySelector('#theme');
function applyTheme(mode) {
  document.documentElement.dataset.theme = mode;
  theme.setAttribute('aria-label', mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}
try { applyTheme(localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'); } catch {}
theme.hidden = false;
theme.addEventListener('click', () => {
  const mode = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(mode);
  try { localStorage.setItem('theme', mode); } catch {}
});

const links = document.querySelectorAll('nav a');
function showLocation() {
  const section = ['#research', '#notes', '#problems'].includes(location.hash) ? location.hash : '#home';
  for (const link of links) {
    if (link.hash === section) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', showLocation);
showLocation();

for (const button of document.querySelectorAll('.expand')) {
  const target = document.getElementById(button.getAttribute('aria-controls'));
  const label = button.innerText || button.textContent;
  target.hidden = true;
  button.hidden = false;
  button.addEventListener('click', () => {
    target.hidden = !target.hidden;
    button.setAttribute('aria-expanded', String(!target.hidden));
    button.textContent = target.hidden ? label : label.replace(/^(See|Show)/, 'Hide');
    if (!target.hidden && target.getBoundingClientRect().top > window.innerHeight * .68) {
      button.scrollIntoView({block: 'start'});
    }
  });
}

// Exact diagonalisation in the basis |000>, |100>, |010>, |001>, |101>.
// In units of hbar*Omega, H_ij is 1/2 for states a single bit flip apart.
// Each weight is |<excited|V|ground>|^2, without rescaling either spectrum.
const gaps = [0.7368128791, 1.0678896025, 1.3989663260, 2.1357792051];
const strengths = {
  all:  [0.2352941176, 0, 0.2352941176, 0.0147058824],
  left: [0.1077709871, 0.1079754297, 0.0245819540, 0.0007067498]
};
const driveButtons = document.querySelectorAll('[data-drive]');
function plot(drive) {
  const weights = strengths[drive];
  const points = [];
  for (let x = 48; x <= 437; ++x) {
    const omega = (x - 48) * 2.4 / 389;
    const strength = gaps.reduce((sum, gap, i) =>
      sum + weights[i] * Math.exp(-0.5 * ((omega - gap) / 0.045) ** 2), 0);
    points.push(x + ',' + (154 - strength * 570).toFixed(3));
  }
  const path = 'M' + points.join(' ');
  document.getElementById('area').setAttribute('d', path + 'Z');
  document.getElementById('trace').setAttribute('d', path);
  document.getElementById('odd-mark').setAttribute('cy', 154 - weights[1] * 570);
  const caption = drive === 'all' ? 'No peak at 1.068 Ω.' : 'A peak appears at 1.068 Ω.';
  document.getElementById('result').textContent = 'Ideal three-atom chain · ' + caption;
  for (const btn of driveButtons) btn.setAttribute('aria-pressed', String(btn.dataset.drive === drive));
}
for (const btn of driveButtons) btn.addEventListener('click', () => plot(btn.dataset.drive));
plot('all');

// Enumerate only bit strings without adjacent ones.
const patterns = document.querySelector('.patterns');
const lengthControl = patterns.querySelector('input');
const [previous, next] = patterns.querySelectorAll('button');
const atoms = patterns.querySelector('.atoms');
let allowed, current;
function showPattern(offset) {
  current = (current + offset + allowed.length) % allowed.length;
  const bits = allowed[current].toString(2).padStart(lengthControl.valueAsNumber, '0');
  const excited = [];
  Array.from(atoms.children).forEach((atom, i) => {
    const on = bits[i] === '1';
    atom.classList.toggle('excited', on);
    if (on) excited.push(i + 1);
  });
  patterns.querySelector('output').textContent =
    'Pattern ' + (current + 1) + ' of ' + allowed.length + ' · ' +
    (excited.length ? (excited.length === 1 ? 'Atom ' : 'Atoms ') + excited.join(', ') + ' excited' : 'All in the ground state');
}
function changeLength() {
  const n = lengthControl.valueAsNumber;
  document.getElementById('length').textContent = n;
  allowed = Array.from({length: 2 ** n}, (_, i) => i).filter(i => !(i & (i >> 1)));
  atoms.replaceChildren(...Array.from({length: n}, () => {
    const atom = document.createElement('span');
    atom.className = 'atom';
    return atom;
  }));
  current = allowed.indexOf(n >= 4 ? 10 : 1);
  showPattern(0);
}
lengthControl.addEventListener('input', changeLength);
previous.addEventListener('click', () => showPattern(-1));
next.addEventListener('click', () => showPattern(1));
changeLength();
patterns.hidden = false;

// Complex sums of two circular motions, with the original sketch as preset one.
const shapes = [[2, -1, .78, .18], [3, -2, .72, .24], [4, 1, .5, .24], [5, -2, .65, .28]];
const drawing = document.querySelector('#figure svg');
let shape = 0;
function draw(svg, preset, thumbnail = false) {
  const [p, q, ratio, twist] = shapes[preset];
  const paths = [];
  const copies = thumbnail ? 18 : 52;
  const steps = thumbnail ? 160 : 600;
  for (let i = 0; i < copies; i++) {
    const u = i / (copies - 1) - .5;
    const a = (1 + u * .65) * 145 / (1 + ratio);
    const b = (ratio - u * .65) * 145 / (1 + ratio);
    const points = [];
    for (let j = 0; j < steps; j++) {
      const t = 2 * Math.PI * j / steps;
      const x = a * Math.sin(p * t) + b * Math.sin(q * t);
      const y = -a * Math.cos(p * t) - b * Math.cos(q * t);
      points.push(x.toFixed(2) + ',' + y.toFixed(2));
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M' + points.join(' ') + 'Z');
    path.setAttribute('transform', 'rotate(' + (u * twist * 180 - 12) + ')');
    path.setAttribute('stroke-width', thumbnail ? '2.7' : '.85');
    path.setAttribute('opacity', '.88');
    paths.push(path);
  }
  svg.replaceChildren(...paths);
  const {x, y, width, height} = svg.getBBox();
  const size = Math.max(width, height) + 6;
  const w = thumbnail ? size * 96 / 62 : size;
  svg.setAttribute('viewBox', [x + (width - w) / 2, y + (height - size) / 2, w, size].join(' '));
  if (!thumbnail) document.querySelector('#params').textContent = 'p = ' + p + ', q = ' + q;
}
function another() {
  shape = (shape + 1) % shapes.length;
  draw(drawing, shape);
}
document.querySelector('#figure').addEventListener('click', another);
document.querySelector('#another').addEventListener('click', another);
const curves = document.querySelector('#curves');
curves.addEventListener('toggle', () => {
  if (curves.open && !drawing.childElementCount) draw(drawing, shape);
});
if (curves.open) draw(drawing, shape);
draw(document.querySelector('#preview-curve'), 0, true);
