const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const slides = $$('.slide'), modal = $('#modal'), envelope = $('#envelope');
let now = 0, opening;

// Sound effect dibuat langsung oleh browser (Web Audio), tanpa file audio
let ac, muted = false;
function noise(t, dur, freq, vol) {
  const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  src.connect(f).connect(g).connect(ac.destination); src.start(ac.currentTime + t);
}
function tone(t, freq, dur, vol) {
  const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + t;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  o.connect(g).connect(ac.destination); o.start(at); o.stop(at + dur);
}
function sfx(name) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (muted || !Ctx) return;
  ac ||= new Ctx(); ac.resume();
  if (name === 'open') { noise(0, .45, 1800, .5); [523, 659, 784, 1047].forEach((f, i) => tone(.6 + i * .16, f, .9, .15)); }
  if (name === 'shutter') { noise(0, .05, 3500, .8); noise(.09, .07, 2200, .6); }
  if (name === 'card') { noise(0, .18, 2500, .4); tone(.1, 880, .35, .1); }
  if (name === 'page') noise(0, .35, 1200, .45);
}
const mute = document.createElement('button');
mute.className = 'btn mute'; mute.textContent = '🔊'; mute.ariaLabel = 'Matikan suara';
mute.onclick = () => {
  muted = !muted; mute.textContent = muted ? '🔇' : '🔊';
  mute.ariaLabel = muted ? 'Nyalakan suara' : 'Matikan suara';
};
document.body.append(mute);

function go(n) {
  if (n !== now && n >= 0 && n < slides.length && !(now === 0 && n === 1)) sfx('page');
  now = Math.max(0, Math.min(n, slides.length - 1));
  slides.forEach((s, i) => { s.classList.toggle('active', i === now); s.inert = i !== now; });
  slides[now].scrollTop = 0;
  $('#nav').hidden = now === 0;
  $('#prev').disabled = now === 0;
  $('#next').disabled = now === slides.length - 1;
  $$('#dots button').forEach((d, i) => i === now ? d.setAttribute('aria-current', 'page') : d.removeAttribute('aria-current'));
}
slides.forEach((_, i) => {
  const d = document.createElement('button');
  d.ariaLabel = `Halaman ${i + 1}`;
  d.onclick = () => go(i);
  $('#dots').append(d);
});
$('#prev').onclick = () => go(now - 1);
$('#next').onclick = () => go(now + 1);

$('#open').onclick = () => {
  if (opening) return;
  envelope.classList.add('open');
  sfx('open');
  $('#bgm')?.play().catch(() => {});
  opening = setTimeout(() => { opening = null; go(1); }, 2100);
};
$('#restart').onclick = () => { envelope.classList.remove('open'); go(0); };

function show(...nodes) {
  $('#content').replaceChildren(...nodes);
  modal.classList.remove('closing');
  modal.showModal();
  sfx(nodes[0].tagName === 'IMG' ? 'shutter' : 'card');
}
function hide() {
  modal.classList.add('closing');
  setTimeout(() => { modal.close(); modal.classList.remove('closing'); }, 280);
}
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
$$('.card').forEach(c => c.onclick = () =>
  show(el('h3', c.querySelector('b').textContent), el('p', c.querySelector('template').content.textContent)));
$$('.polaroid').forEach(f => {
  f.tabIndex = 0;
  f.onclick = () => show(f.querySelector('img').cloneNode(), el('h3', f.querySelector('figcaption').textContent));
  f.onkeydown = e => { if (e.key === 'Enter') f.onclick(); };
});
$('.close').onclick = hide;
modal.onclick = e => { if (e.target === modal) hide(); };

// Keyboard & swipe
addEventListener('keydown', e => {
  if (modal.open || now === 0) return;
  if (e.key === 'ArrowRight') go(now + 1);
  if (e.key === 'ArrowLeft') go(now - 1);
});
let x, y;
addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
  if (!modal.open && now && Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) go(now - Math.sign(dx));
}, { passive: true });

for (let i = 0; i < 12; i++) {
  const p = document.createElement('span');
  p.style.cssText = `left:${Math.random() * 100}%;animation-duration:${9 + Math.random() * 9}s;animation-delay:-${Math.random() * 12}s`;
  $('#petals').append(p);
}
go(0);
