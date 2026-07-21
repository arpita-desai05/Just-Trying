/* =============================================
   ASHU'S BIRTHDAY WEBSITE — script.js
   All interactions, animations, audio, effects
   ============================================= */

'use strict';

/* ── State ── */
let currentSlide   = 1;
const TOTAL_SLIDES = 10;
let audioCtx       = null;
let micStream      = null;
let micAnalyser    = null;
let blowDetected   = false;
let typingTimer    = null;
let fxCtx          = null;          // canvas 2D context
let particles      = [];
let animFrameId    = null;

/* ══════════════════════════════════════════════
   BOOT
══════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initCanvas();
  spawnAmbientParticles();
  bindButtons();
  bindDots();
  tickCanvas();
});

/* ══════════════════════════════════════════════
   CANVAS  (confetti + fireworks)
══════════════════════════════════════════════ */
function initCanvas() {
  const canvas  = document.getElementById('fx-canvas');
  fxCtx         = canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
  const c = document.getElementById('fx-canvas');
  c.width  = window.innerWidth;
  c.height = window.innerHeight;
}

function tickCanvas() {
  fxCtx.clearRect(0, 0, fxCtx.canvas.width, fxCtx.canvas.height);
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => { p.update(); p.draw(fxCtx); });
  animFrameId = requestAnimationFrame(tickCanvas);
}

/* ══════════════════════════════════════════════
   PARTICLE CLASSES
══════════════════════════════════════════════ */

/* Confetti piece */
class Confetti {
  constructor(x, y) {
    this.x    = x ?? Math.random() * window.innerWidth;
    this.y    = y ?? -10;
    this.vx   = (Math.random() - 0.5) * 6;
    this.vy   = Math.random() * 4 + 2;
    this.rot  = Math.random() * Math.PI * 2;
    this.drot = (Math.random() - 0.5) * 0.2;
    this.w    = Math.random() * 10 + 6;
    this.h    = Math.random() * 5  + 3;
    this.life = 1;
    this.colors = ['#e91e63','#f48fb1','#ffe082','#ce93d8','#80deea','#a5d6a7','#ff8a65'];
    this.color  = this.colors[Math.floor(Math.random() * this.colors.length)];
  }
  update() {
    this.x   += this.vx;
    this.y   += this.vy;
    this.vy  += 0.05;        // gravity
    this.rot += this.drot;
    if (this.y > window.innerHeight + 20) this.life = 0;
  }
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
    ctx.restore();
  }
}

/* Firework spark */
class Spark {
  constructor(x, y, color) {
    this.x    = x;
    this.y    = y;
    const ang = Math.random() * Math.PI * 2;
    const spd = Math.random() * 7 + 2;
    this.vx   = Math.cos(ang) * spd;
    this.vy   = Math.sin(ang) * spd;
    this.life = 1;
    this.color = color;
    this.size  = Math.random() * 4 + 2;
  }
  update() {
    this.x    += this.vx;
    this.y    += this.vy;
    this.vy   += 0.12;
    this.vx   *= 0.97;
    this.life -= 0.018;
  }
  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.life);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.restore();
  }
}

/* ── Helpers ── */
function launchFirework(x, y) {
  const colors = ['#e91e63','#f48fb1','#ffe082','#ce93d8','#ff5722','#4fc3f7','#a5d6a7'];
  const c      = colors[Math.floor(Math.random() * colors.length)];
  for (let i = 0; i < 60; i++) particles.push(new Spark(x, y, c));
}

function startConfetti(count = 120) {
  for (let i = 0; i < count; i++) {
    setTimeout(() => particles.push(new Confetti()), i * 18);
  }
}

function burstFireworks(times = 8) {
  let count = 0;
  const fire = () => {
    if (count >= times) return;
    launchFirework(
      Math.random() * window.innerWidth  * 0.8 + window.innerWidth  * 0.1,
      Math.random() * window.innerHeight * 0.5
    );
    count++;
    setTimeout(fire, 350);
  };
  fire();
}

/* ══════════════════════════════════════════════
   AMBIENT FLOATING PARTICLES  (hearts/stars)
══════════════════════════════════════════════ */
function spawnAmbientParticles() {
  const layer   = document.getElementById('ambient-layer');
  const symbols = ['❤️','💕','✨','⭐','🌸','💖','💗','🌟','💫','🌷'];
  const count   = window.innerWidth < 500 ? 14 : 22;

  for (let i = 0; i < count; i++) {
    const el         = document.createElement('div');
    el.className     = 'ambient-particle';
    el.textContent   = symbols[Math.floor(Math.random() * symbols.length)];
    el.style.cssText = `
      left:              ${Math.random() * 100}%;
      font-size:         ${Math.random() * 18 + 10}px;
      animation-duration:${Math.random() * 10 + 8}s;
      animation-delay:  -${Math.random() * 12}s;
      opacity:           ${Math.random() * 0.5 + 0.4};
    `;
    layer.appendChild(el);
  }
}

/* ══════════════════════════════════════════════
   WEB AUDIO  (birthday melody)
══════════════════════════════════════════════ */
function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  playBirthdayMelody();
}

/* Simple "Happy Birthday" melody via oscillator */
function playBirthdayMelody() {
  if (!audioCtx) return;

  /* Note frequencies (Hz) */
  const C4=261.63, D4=293.66, E4=329.63, F4=349.23,
        G4=392.00, A4=440.00, Bb4=466.16, C5=523.25,
        D5=587.33, E5=659.25, F5=698.46, G5=783.99;

  /* Happy Birthday notes + durations (seconds) */
  const song = [
    [C4,0.25],[C4,0.12],[D4,0.38],[C4,0.38],[F4,0.38],[E4,0.75],
    [C4,0.25],[C4,0.12],[D4,0.38],[C4,0.38],[G4,0.38],[F4,0.75],
    [C4,0.25],[C4,0.12],[C5,0.38],[A4,0.38],[F4,0.38],[E4,0.38],[D4,0.5],
    [Bb4,0.25],[Bb4,0.12],[A4,0.38],[F4,0.38],[G4,0.38],[F4,0.88],
  ];

  let t = audioCtx.currentTime + 0.1;

  const master = audioCtx.createGain();
  master.gain.setValueAtTime(0.18, audioCtx.currentTime);
  master.connect(audioCtx.destination);

  /* Add soft reverb via delay node */
  const delay = audioCtx.createDelay(0.5);
  delay.delayTime.setValueAtTime(0.25, audioCtx.currentTime);
  const fbGain = audioCtx.createGain();
  fbGain.gain.setValueAtTime(0.3, audioCtx.currentTime);
  delay.connect(fbGain);
  fbGain.connect(delay);
  delay.connect(master);

  song.forEach(([freq, dur]) => {
    const osc  = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type      = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.5, t + 0.04);
    gain.gain.linearRampToValueAtTime(0.3, t + dur * 0.7);
    gain.gain.linearRampToValueAtTime(0,   t + dur - 0.02);

    osc.connect(gain);
    gain.connect(master);
    gain.connect(delay);

    osc.start(t);
    osc.stop(t + dur);
    t += dur;
  });

  /* Loop after song ends */
  const totalDur = song.reduce((s, [,d]) => s + d, 0);
  setTimeout(() => { if (audioCtx) playBirthdayMelody(); }, (totalDur + 1) * 1000);
}

/* ══════════════════════════════════════════════
   SLIDE TRANSITIONS
══════════════════════════════════════════════ */
function goToSlide(n) {
  if (n < 1 || n > TOTAL_SLIDES || n === currentSlide) return;

  const prev = document.getElementById(`slide-${currentSlide}`);
  const next = document.getElementById(`slide-${n}`);

  /* Exit current */
  prev.classList.add('exit');
  prev.classList.remove('active');
  setTimeout(() => prev.classList.remove('exit'), 500);

  /* Enter next */
  setTimeout(() => {
    next.classList.add('active');
    currentSlide = n;
    updateDots();
    onSlideEnter(n);
  }, 380);
}

function updateDots() {
  document.querySelectorAll('.dot').forEach(d => {
    d.classList.toggle('active', +d.dataset.slide === currentSlide);
  });
}

/* Per-slide setup when entering */
function onSlideEnter(n) {
  if (n === 3)  setupWishSlide();
  if (n === 4)  setupBouquetSlide();
  if (n === 6)  startLetterTyping();
  if (n === 10) setupFinale();
}

/* ══════════════════════════════════════════════
   BUTTON BINDINGS
══════════════════════════════════════════════ */
function bindButtons() {
  /* Slide 1 → 2 */
  document.getElementById('btn-start').addEventListener('click', () => {
    initAudio();
    goToSlide(2);
  });

  /* Slide 2 – mic */
  document.getElementById('btn-mic').addEventListener('click', startMicDetection);

  /* Slide 3 → 4 */
  document.getElementById('btn-wish').addEventListener('click', () => goToSlide(4));

  /* Slide 4 → 5 */
  document.getElementById('btn-bouquet').addEventListener('click', () => goToSlide(5));

  /* Slide 5 – envelope */
  const envWrap = document.getElementById('envelope-wrap');
  envWrap.addEventListener('click', openEnvelope);
  envWrap.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') openEnvelope(); });

  /* Slide 6 → 7 */
  document.getElementById('btn-letter').addEventListener('click', () => goToSlide(7));

  /* Slide 7 – gift */
  const giftWrap = document.getElementById('gift-wrap');
  giftWrap.addEventListener('click', openGift);
  giftWrap.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') openGift(); });

  /* Slide 8 → 9 */
  document.getElementById('btn-hug').addEventListener('click', () => goToSlide(9));

  /* Slide 9 → 10 */
  document.getElementById('btn-qr').addEventListener('click', () => goToSlide(10));

  /* Slide 10 – restart */
  document.getElementById('btn-restart').addEventListener('click', () => {
    resetAll();
    goToSlide(1);
  });
}

function bindDots() {
  document.querySelectorAll('.dot').forEach(dot => {
    dot.addEventListener('click', () => goToSlide(+dot.dataset.slide));
  });
}

/* ══════════════════════════════════════════════
   SLIDE 2 – MICROPHONE / BLOW DETECTION
══════════════════════════════════════════════ */
function startMicDetection() {
  if (blowDetected) return;

  const btn  = document.getElementById('btn-mic');
  const hint = document.getElementById('blow-hint');

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    /* Fallback: manual button to "blow" */
    btn.textContent = '💨 Click to Blow!';
    btn.onclick = () => onCandleBlown();
    return;
  }

  navigator.mediaDevices.getUserMedia({ audio: true })
    .then(stream => {
      micStream   = stream;
      audioCtx    = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const src   = audioCtx.createMediaStreamSource(stream);
      micAnalyser = audioCtx.createAnalyser();
      micAnalyser.fftSize = 256;
      src.connect(micAnalyser);

      btn.textContent  = '🎤 Listening...';
      btn.disabled     = true;
      hint.style.display = 'block';

      detectBlow();
    })
    .catch(() => {
      /* Permission denied → fallback */
      btn.textContent = '💨 Tap to Blow!';
      btn.disabled    = false;
      btn.onclick     = () => onCandleBlown();
      hint.style.display = 'none';
    });
}

function detectBlow() {
  if (blowDetected || !micAnalyser) return;

  const data = new Uint8Array(micAnalyser.frequencyBinCount);
  micAnalyser.getByteFrequencyData(data);

  /* Average low-frequency energy — a blow is a broad burst of energy */
  const avg = data.slice(0, 30).reduce((s, v) => s + v, 0) / 30;

  if (avg > 55) {
    onCandleBlown();
  } else {
    requestAnimationFrame(detectBlow);
  }
}

function onCandleBlown() {
  if (blowDetected) return;
  blowDetected = true;

  /* Stop mic */
  if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }

  /* Extinguish flame */
  const flame = document.getElementById('flame-group');
  if (flame) {
    flame.style.transition = 'opacity 0.4s';
    flame.style.opacity    = '0';
    /* Add smoke puff */
    flame.style.transform  = 'scale(1.5)';
  }

  /* Hide mic button + hint */
  const btn  = document.getElementById('btn-mic');
  const hint = document.getElementById('blow-hint');
  if (btn)  { btn.textContent = '🎂 Wish Made!'; btn.disabled = true; }
  if (hint) hint.textContent  = '✨ Your wish is on its way!';

  /* Celebrate */
  startConfetti(180);
  burstFireworks(12);

  /* Auto-advance to Slide 3 */
  setTimeout(() => goToSlide(3), 2800);
}

/* ══════════════════════════════════════════════
   SLIDE 3 – WISH  (falling petals)
══════════════════════════════════════════════ */
function setupWishSlide() {
  const slide  = document.getElementById('slide-3');
  const petals = ['🌸','🌺','🌹','🌷','💮','🏵️'];
  const count  = 18;

  /* Clear old petals */
  slide.querySelectorAll('.petal').forEach(p => p.remove());

  for (let i = 0; i < count; i++) {
    const el         = document.createElement('div');
    el.className     = 'petal';
    el.textContent   = petals[Math.floor(Math.random() * petals.length)];
    el.style.cssText = `
      left:              ${Math.random() * 100}%;
      animation-duration:${Math.random() * 6 + 5}s;
      animation-delay:  -${Math.random() * 8}s;
      font-size:         ${Math.random() * 14 + 12}px;
    `;
    slide.appendChild(el);
  }
}

/* ══════════════════════════════════════════════
   SLIDE 4 – BOUQUET  (re-trigger bloom)
══════════════════════════════════════════════ */
function setupBouquetSlide() {
  /* Re-trigger bloom animation by removing & re-adding class */
  document.querySelectorAll('.rose').forEach(r => {
    r.style.animation = 'none';
    r.offsetHeight;   // reflow
    r.style.animation = '';
  });
}

/* ══════════════════════════════════════════════
   SLIDE 5 – ENVELOPE
══════════════════════════════════════════════ */
let envelopeOpened = false;

function openEnvelope() {
  if (envelopeOpened) return;
  envelopeOpened = true;

  const env = document.getElementById('envelope');
  env.classList.add('open');

  /* Play a soft chime */
  playChime();

  /* Advance to letter slide after animation */
  setTimeout(() => goToSlide(6), 1600);
}

/* ══════════════════════════════════════════════
   SLIDE 6 – LETTER TYPING
══════════════════════════════════════════════ */
const LETTER_TEXT = `Dear Ashu,

Happy Birthday! 🎉

May your life always be filled with happiness, laughter, love, success, peace, and unforgettable memories.

May every dream you wish for come true. ✨

Thank you for being such a wonderful person. The world is so much brighter because of your smile.

Enjoy your special day to the fullest — you truly deserve every bit of joy coming your way.`;

function startLetterTyping() {
  const el  = document.getElementById('letter-text');
  const btn = document.getElementById('btn-letter');
  el.innerHTML = '';
  btn.style.display = 'none';

  /* Add blinking cursor */
  const cursor = document.createElement('span');
  cursor.className = 'typing-cursor';
  el.appendChild(cursor);

  let i = 0;
  const chars = LETTER_TEXT.split('');

  clearInterval(typingTimer);
  typingTimer = setInterval(() => {
    if (i >= chars.length) {
      clearInterval(typingTimer);
      cursor.remove();
      btn.style.display = 'inline-block';
      return;
    }
    /* Insert before cursor */
    el.insertBefore(document.createTextNode(chars[i]), cursor);
    i++;
    /* Auto-scroll inside card */
    el.scrollTop = el.scrollHeight;
  }, 38);
}

/* ══════════════════════════════════════════════
   SLIDE 7 – GIFT BOX
══════════════════════════════════════════════ */
let giftOpened = false;

function openGift() {
  if (giftOpened) return;
  giftOpened = true;

  const wrap = document.getElementById('gift-wrap');
  wrap.querySelector('.gift-svg').classList.add('gift-open');

  playChime(600);

  /* Burst sparkles + hearts */
  const rect = wrap.getBoundingClientRect();
  const cx   = rect.left + rect.width  / 2;
  const cy   = rect.top  + rect.height / 2;

  burstFireworks(6);
  startConfetti(80);
  spawnHeartBurst(cx, cy, 20);

  /* Advance after celebration */
  setTimeout(() => goToSlide(8), 2400);
}

/* ══════════════════════════════════════════════
   SLIDE 10 – GRAND FINALE
══════════════════════════════════════════════ */
function setupFinale() {
  spawnBalloons();
  spawnFinaleHearts();
  burstFireworks(16);
  startConfetti(250);

  /* Keep fireworks going */
  let fw = 0;
  const keepFiring = setInterval(() => {
    burstFireworks(4);
    fw++;
    if (fw > 8) clearInterval(keepFiring);
  }, 1800);
}

function spawnBalloons() {
  const layer   = document.getElementById('balloons-layer');
  layer.innerHTML = '';
  const emojis  = ['🎈','🎀','🎊','🎉','💝','🌸'];
  const count   = window.innerWidth < 480 ? 10 : 18;

  for (let i = 0; i < count; i++) {
    const el         = document.createElement('div');
    el.className     = 'balloon';
    el.textContent   = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.cssText = `
      left:              ${Math.random() * 100}%;
      font-size:         ${Math.random() * 20 + 28}px;
      animation-duration:${Math.random() * 6 + 6}s;
      animation-delay:  -${Math.random() * 4}s;
    `;
    layer.appendChild(el);
  }
}

function spawnFinaleHearts() {
  const container = document.getElementById('finale-hearts');
  container.innerHTML = '';
  const hearts  = ['❤️','💕','💖','💗','💓','💞','🌸'];
  const count   = 24;

  for (let i = 0; i < count; i++) {
    const el         = document.createElement('div');
    el.className     = 'finale-heart';
    el.textContent   = hearts[Math.floor(Math.random() * hearts.length)];
    el.style.cssText = `
      left:              ${Math.random() * 100}%;
      bottom:            ${Math.random() * 30}%;
      animation-duration:${Math.random() * 6 + 5}s;
      animation-delay:  -${Math.random() * 6}s;
      font-size:         ${Math.random() * 16 + 14}px;
    `;
    container.appendChild(el);
  }
}

/* ══════════════════════════════════════════════
   HEART BURST (canvas — used after gift open)
══════════════════════════════════════════════ */
function spawnHeartBurst(x, y, count) {
  for (let i = 0; i < count; i++) {
    particles.push(new Spark(x, y, ['#e91e63','#f48fb1','#ff4081','#f06292'][Math.floor(Math.random()*4)]));
  }
}

/* ══════════════════════════════════════════════
   CHIME  (soft bell sound via Web Audio)
══════════════════════════════════════════════ */
function playChime(freq = 880) {
  try {
    const ctx  = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type      = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 1.2);
  } catch(e) { /* silently ignore if audio blocked */ }
}

/* ══════════════════════════════════════════════
   RESET (for "Play Again")
══════════════════════════════════════════════ */
function resetAll() {
  /* Reset flags */
  blowDetected   = false;
  envelopeOpened = false;
  giftOpened     = false;

  /* Reset flame */
  const flame = document.getElementById('flame-group');
  if (flame) { flame.style.opacity = '1'; flame.style.transform = ''; }

  /* Reset mic button */
  const btn  = document.getElementById('btn-mic');
  const hint = document.getElementById('blow-hint');
  if (btn)  { btn.textContent = '🎤 Enable Microphone'; btn.disabled = false; btn.onclick = startMicDetection; }
  if (hint) { hint.style.display = 'none'; }

  /* Reset envelope */
  const env = document.getElementById('envelope');
  if (env) env.classList.remove('open');

  /* Reset gift */
  const giftSvg = document.querySelector('.gift-svg');
  if (giftSvg) giftSvg.classList.remove('gift-open');

  /* Reset letter */
  clearInterval(typingTimer);
  const letterEl  = document.getElementById('letter-text');
  const letterBtn = document.getElementById('btn-letter');
  if (letterEl)  letterEl.innerHTML = '';
  if (letterBtn) letterBtn.style.display = 'none';

  /* Clear particles */
  particles = [];

  /* Clear finale layers */
  const finaleHearts  = document.getElementById('finale-hearts');
  const balloonsLayer = document.getElementById('balloons-layer');
  if (finaleHearts)  finaleHearts.innerHTML  = '';
  if (balloonsLayer) balloonsLayer.innerHTML = '';

  /* Remove wish petals */
  document.querySelectorAll('.petal').forEach(p => p.remove());

  /* Restart audio */
  if (audioCtx) {
    audioCtx.close().catch(() => {});
    audioCtx = null;
  }
}

/* ══════════════════════════════════════════════
   KEYBOARD NAVIGATION
══════════════════════════════════════════════ */
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown')  goToSlide(currentSlide + 1);
  if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')    goToSlide(currentSlide - 1);
});

/* ══════════════════════════════════════════════
   TOUCH SWIPE
══════════════════════════════════════════════ */
let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', e => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });

document.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;

  /* Only respond to predominantly horizontal swipes */
  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
    if (dx < 0) goToSlide(currentSlide + 1);   // swipe left → next
    else         goToSlide(currentSlide - 1);   // swipe right → prev
  }
}, { passive: true });
