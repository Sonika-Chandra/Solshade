// Person A: the flower, the option ring, swiping and the layouts.

// ---------- Setup ----------

// The four sections, in the order they sit around the flower.
const OPTIONS = [
  { id: 'light',    label: 'Light',          icon: 'sun' },
  { id: 'temp',     label: 'Temperature',    icon: 'thermometer' },
  { id: 'manual',   label: 'Angle Control', icon: 'blinds' },
  { id: 'schedule', label: 'Schedule',       icon: 'clock' },
];

// Small stroke icons (inner SVG markup)
const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  thermometer: '<path d="M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0z"/>',
  blinds: '<path d="M4 4h16M5 8h14M5 12h14M5 16h14M12 16v4"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
};

// Phone sizes (px). `spread` = degrees between neighbouring options on the arc.
const MOBILE = { flower: 440, radius: 226, spread: 36 };

// Laptop: the whole flower fits the stage's height. radius = distance from
// the centre to each option; the flower is a bit smaller than 2 × radius.
function laptopSize() {
  const h = stage.clientHeight;
  const radius = Math.min(290, Math.max(200, h / 2 - 80));
  return { radius, flower: Math.round(radius * 1.98) };
}

// Same breakpoint as the @media rule in style.css
const mobileQuery = window.matchMedia('(max-width: 760px)');

// Always 0..n-1, even for negatives (in JavaScript, -1 % 4 is -1, not 3)
const mod = (a, n) => ((a % n) + n) % n;

// ---------- State ----------

// rot counts quarter turns and can grow forever (…, -1, 0, 1, 2, …).
// The selected option is always the one at the top: mod(rot, 4).
let rot = 2;          // start on "Manual control"
let prevRot = rot;
let currentStatus = DEMO_STATUS;

// ---------- Elements ----------

const stage = document.getElementById('stage');
const flower = document.getElementById('flower');
const flowerHolder = document.querySelector('.flower-holder');
const ring = document.getElementById('ring');
const panel = document.getElementById('panel');
const hint = document.getElementById('turn-hint');

// ---------- Draw the flower (once) ----------

document.querySelectorAll('.flower-main').forEach((p) => {
  p.setAttribute('d', FLOWER_PATH);
  p.setAttribute('stroke-width', FLOWER_STROKE);
});

document.getElementById('back-rings').innerHTML = BACK_RINGS
  .map((r) => `<path d="${r.d}" fill="none" stroke="var(--neon)" stroke-width="1.5" stroke-opacity="${r.opacity}"/>`)
  .join('');

// ---------- Build the option buttons (once) ----------

const arms = OPTIONS.map((opt, i) => {
  const arm = document.createElement('div');
  arm.className = 'ring-arm';
  arm.innerHTML = `
    <button type="button" class="ring-option" role="tab">
      <span class="ring-dot">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[opt.icon]}</svg>
      </span>
      <span class="ring-label">${opt.label}</span>
      <span class="ring-sub"></span>
    </button>`;
  arm.querySelector('button').addEventListener('click', () => pick(i));
  ring.appendChild(arm);
  return arm;
});

// ---------- Turning ----------

function step(n) {
  prevRot = rot;
  rot += n;
  render();
}

// Clicking an option turns the shortest way to it.
function pick(i) {
  const d = mod(i - rot, 4); // 0..3 quarter turns forward
  if (d === 0) return;
  step(d === 3 ? -1 : d);
}

// ---------- Draw everything that depends on state ----------

function render() {
  const isMobile = mobileQuery.matches;
  const size = isMobile ? MOBILE : laptopSize();
  const sel = mod(rot, 4);

  // Flower: one rotate. The CSS transition animates it.
  flowerHolder.style.width = flowerHolder.style.height = size.flower + 'px';
  flower.style.transform = `rotate(${-90 * rot}deg)`;

  // Options: rotate(θ) translateY(-radius) rotate(-θ)
  // → CSS swings each one along an arc and keeps its label upright.
  // Phone slots on the visible arc: -1 left, 0 top, 1 right, 2 hidden (behind the flower)
  const slotOf = (i, r) => mod(i - r + 1, 4) - 1;

  // On narrow phones, pull the side options in so their labels stay on screen
  // (keep each side option's centre at least 64px from the edge).
  const maxSpread = Math.asin(Math.min(1, (window.innerWidth / 2 - 64) / size.radius)) * 180 / Math.PI;
  const spread = Math.min(MOBILE.spread, maxSpread);

  arms.forEach((arm, i) => {
    let angle;
    let hidden = false;
    let animate = true;

    if (isMobile) {
      const slot = slotOf(i, rot);
      angle = spread * slot;
      hidden = slot === 2;
      // an option coming out of the hidden slot appears in place, no sweep
      animate = slotOf(i, prevRot) !== 2 && !hidden;
    } else {
      // laptop: one option at each petal tip, the ring turns with the flower.
      // The angle never wraps, so it always turns smoothly.
      angle = 90 * (i - rot);
    }

    arm.classList.toggle('no-anim', !animate);
    arm.classList.toggle('hidden', hidden);
    arm.style.transform = `rotate(${angle}deg) translateY(${-size.radius}px) rotate(${-angle}deg)`;

    const btn = arm.querySelector('button');
    btn.classList.toggle('selected', i === sel);
    btn.setAttribute('aria-selected', i === sel);
    btn.tabIndex = hidden ? -1 : 0;
  });
  prevRot = rot;

  // Panels
  panel.innerHTML = PANELS[OPTIONS[sel].id](currentStatus);

  hint.textContent = isMobile ? '‹ swipe to turn ›' : '← → or drag to turn · click an option';
}

// Updates the small labels under each option on the ring
function renderStatus() {
  const subs = {
    light: `${currentStatus.lux ?? '—'}`,
    temp: `${currentStatus.indoorTemp ?? '—'}°C inside`,
    manual: '',
    schedule: 'Next 15:30',
  };
  arms.forEach((arm, i) => {
    arm.querySelector('.ring-sub').textContent = subs[OPTIONS[i].id];
  });
}

// ---------- Swipe (finger, mouse or pen) ----------

let start = null;

stage.addEventListener('pointerdown', (e) => {
  start = { x: e.clientX, y: e.clientY };
});

stage.addEventListener('pointerup', (e) => {
  if (!start) return;
  const dx = e.clientX - start.x;
  const dy = e.clientY - start.y;
  start = null;
  // ignore taps and mostly-vertical drags (those are scrolls)
  if (Math.abs(dx) < 30 || Math.abs(dx) < Math.abs(dy)) return;
  step(dx < 0 ? 1 : -1); // swipe left → next option
});

stage.addEventListener('pointercancel', () => { start = null; });

// ---------- Keyboard (desktop) ----------

window.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select')) return; // let sliders use arrows
  if (e.key === 'ArrowRight') step(1);
  if (e.key === 'ArrowLeft') step(-1);
});

// Switch layouts when the window crosses the breakpoint (or the phone rotates)
mobileQuery.addEventListener('change', () => {
  prevRot = rot;
  render();
});
window.addEventListener('resize', () => {
  prevRot = rot;
  render();
});

// ---------- Start ----------

renderStatus();
render();

// ---------- Live data: ask the ESP32 every 5 seconds ----------

const POLL_MS = 5000;

// Don't redraw the panel while someone is dragging a slider or typing in a box,
// or it would jump back under their finger.
let pointerInPanel = false;
panel.addEventListener('pointerdown', () => { pointerInPanel = true; });
window.addEventListener('pointerup', () => { pointerInPanel = false; });
window.addEventListener('pointercancel', () => { pointerInPanel = false; });

function panelBusy() {
  const el = document.activeElement;
  const typing = panel.contains(el) && el.matches('input:not([type="range"])');
  return pointerInPanel || typing;
}

let lastShown = '';

async function poll() {
  currentStatus = await getStatus();
  const snapshot = JSON.stringify(currentStatus);
  const autoToggle = document.getElementById('auto-toggle');
  if (autoToggle) {
    const isAuto = currentStatus.mode === 'auto';
    autoToggle.checked = isAuto;
    document.getElementById('angle-slider').disabled = isAuto;
    panelBox.querySelectorAll('[data-angle]').forEach((btn) => {
      btn.disabled = isAuto;
    });
  }
  if (snapshot === lastShown || panelBusy()) return; // nothing new, or user is busy
  lastShown = snapshot;
  renderStatus();
  render();
}

// toggle
panelBox.addEventListener('change', (e) => {
    if (e.target.id !== 'auto-toggle') return;

    DEMO_STATUS.mode = e.target.checked ? 'auto' : 'manual';

    document.getElementById('angle-slider').disabled = e.target.checked;

    panelBox.querySelectorAll('[data-angle]').forEach(btn => {
        btn.disabled = e.target.checked;
    });

    setMode(e.target.checked ? 1 : 0); // 1 = auto, 0 = manual
});
  panel.innerHTML = PANELS[OPTIONS[mod(rot, 4)].id](currentStatus); // only the panel, not the flower


poll();
setInterval(poll, POLL_MS);
