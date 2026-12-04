// Person B owns this file. PLACEHOLDER PANELS: replace them.
//
// Contract with Person A: each panel is a function that takes `status`
// and returns an HTML string. script.js puts it inside #panel.

const MAX_ANGLE = 90;   // matches theta_closed in the ESP32 code (0 = open, 90 = closed)
const MAX_LUX = 60000;  // the sensor measures sunlight on the window: 10,000-50,000 lux
const LUX_STEP = 500;
const MIN_TEMP_LIMIT = 15; // range of the temperature sliders, in °C
const MAX_TEMP_LIMIT = 45;
const pct = (value, max) => Math.min(100, Math.max(0, (value / max) * 100)); // 0 to 100 for the bar
const signed = (n) => (n > 0 ? '+' : '') + n;                                // 5 becomes +5
function card(title, subtitle, body) {
  return `
    <section class="panel-card" aria-label="${title}">
      <h2 class="panel-title">${title}</h2>
      ${subtitle ? `<p class="panel-subtitle">${subtitle}</p>` : ''}
      <div class="panel-body">${body}</div>
    </section>`;
}

const placeholder = (text) => `<p class="panel-placeholder">${text}</p>`;

const PANELS = {
   light: (s) => card('Light', 'Daylight let in through the slats', `
    <div class="big-number">${s.lux ?? '—'} lux</div>
       <div class="control">
      <label class="control-label" for="min-lux">Minimum brightness <strong id="lux-min-readout">${s.minLux} lux</strong></label>
      <input type="range" id="min-lux" min="0" max="${s.maxLux}" step="${LUX_STEP}" value="${s.minLux}">
    </div>
    <div class="control">
       <label class="control-label" for="max-lux">Maximum brightness <strong id="lux-max-readout">${s.maxLux} lux</strong></label>
       <input type="range" id="max-lux" min="${s.minLux}" max="${MAX_LUX}" step="${LUX_STEP}" value="${s.maxLux}">
       </div>
    </div>
    <div class="control">
       <label class="control-label" for="glare-factor">Glare factor <strong id="glare-factor-readout">${s.glareFactor}</strong></label>
       <input type="range" id="glare-factor" min="0" max="1" step="0.1" value="${s.glareFactor}">
    </div>`),

  temp: (s) => card('Temperature', 'Blocking solar heat to ease the AC', `
    <div class="big-number">${s.indoorTemp ?? '—'}°C inside</div>

    <div class="control">
      <label class="control-label" for="min-temp">Minimum temperature <strong id="temp-min-readout">${s.minTemp}°C</strong></label>
      <input type="range" id="min-temp" min="${MIN_TEMP_LIMIT}" max="${s.maxTemp}" value="${s.minTemp}">
    </div>

    <div class="control">
      <label class="control-label" for="max-temp">Maximum temperature <strong id="temp-max-readout">${s.maxTemp}°C</strong></label>
      <input type="range" id="max-temp" min="${s.minTemp}" max="${MAX_TEMP_LIMIT}" value="${s.maxTemp}">
    </div>`),
manual: (s) => card('Angle Control', 'Adjust your blinds manually or automatically', `

   <div class="mode-switch">
    <span>Auto mode</span>
    <label class="switch">
        <input type="checkbox" id="auto-toggle"
               ${s.mode === 'auto' ? 'checked' : ''}>
        <span class="switch-slider"></span>
    </label>
    </div>

    <div class="big-number" id="angle-readout">${s.angle}°</div>

    <div class="slat-preview" id="slat-preview" style="--tilt:${s.angle}" aria-hidden="true">
      ${'<div class="slat"></div>'.repeat(10)}
    </div>

    <input type="range" class="angle-slider" id="angle-slider"
           min="0" max="${MAX_ANGLE}" value="${s.angle}" ${s.mode === 'auto' ? 'disabled' : ''} aria-label="Blind angle">

           
    <div class="preset-row">
    <button type="button" class="preset" data-angle="0"
        ${s.mode === 'auto' ? 'disabled' : ''}>0°</button>

    <button type="button" class="preset" data-angle="90"
        ${s.mode === 'auto' ? 'disabled' : ''}>90°</button>
    </div>`),

  schedule: (s) => card('Schedule', 'Today', `
    <div class="sched-list">
      ${s.schedule.map((x, i) => `
        <div class="sched-row" data-index="${i}">
          <input type="time" class="sched-time" value="${x.time}" aria-label="Time">
          <input type="number" class="sched-angle" min="0" max="${MAX_ANGLE}" value="${x.angle}" aria-label="Angle in degrees">
          <span class="sched-unit">°</span>
          <button type="button" class="sched-remove" aria-label="Remove entry">✕</button>
        </div>`).join('')}
    </div>
    <button type="button" class="preset" id="sched-add">+ Add entry</button>`),
};
// ---------- Manual control behaviour ----------
// script.js redraws the panel often, so we listen on #panel itself
// (which is never replaced) instead of on the slider and buttons.
const panelBox = document.getElementById('panel');

function showAngle(angle) {
  document.getElementById('angle-readout').textContent = angle + '°';
  document.getElementById('slat-preview').style.setProperty('--tilt', angle);
  DEMO_STATUS.angle = angle; // remember it, so a redraw doesn't reset the slider
}

// 'input' fires continuously while dragging: use it to update the display
panelBox.addEventListener('input', (e) => {
  if (e.target.id === 'angle-slider') showAngle(Number(e.target.value));
});

// 'change' fires once when you let go: later, this is where the request is sent
panelBox.addEventListener('change', (e) => {
  if (e.target.id === 'angle-slider') {
    console.log('would send angle:', Number(e.target.value));
  }
});

// Preset buttons: find the clicked button, move the slider, update the display
panelBox.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-angle]');
  if (!btn) return;
  const angle = Number(btn.dataset.angle);
  document.getElementById('angle-slider').value = angle;
  showAngle(angle);
  console.log('would send angle:', angle);
});

// ---------- Schedule behaviour ----------
function redrawSchedule() {
  DEMO_STATUS.schedule.sort((a, b) => a.time.localeCompare(b.time)); // keep in time order
  panelBox.innerHTML = PANELS.schedule(DEMO_STATUS);                 // redraw just this panel
  console.log('would send schedule:', DEMO_STATUS.schedule);
}

// Editing a time or an angle
panelBox.addEventListener('change', (e) => {
  const row = e.target.closest('.sched-row');
  if (!row) return;
  const item = DEMO_STATUS.schedule[Number(row.dataset.index)];

  if (e.target.classList.contains('sched-time') && e.target.value) {
    item.time = e.target.value;
    redrawSchedule(); // order may have changed
  }
  if (e.target.classList.contains('sched-angle')) {
    item.angle = Math.min(MAX_ANGLE, Math.max(0, Number(e.target.value)));
    e.target.value = item.angle; // snap back into range
    console.log('would send schedule:', DEMO_STATUS.schedule);
  }
});

// Adding and removing entries
panelBox.addEventListener('click', (e) => {
  if (e.target.id === 'sched-add') {
    DEMO_STATUS.schedule.push({ time: '12:00', action: 'Tilt', angle: 0 });
    redrawSchedule();
  }
  const removeBtn = e.target.closest('.sched-remove');
  if (removeBtn) {
    const row = removeBtn.closest('.sched-row');
    DEMO_STATUS.schedule.splice(Number(row.dataset.index), 1);
    redrawSchedule();
  }
});

// ---------- Light and Temperature behaviour ----------
// While dragging: update the number next to the slider and remember the value
panelBox.addEventListener('input', (e) => {
  // Minimum lux slider
if (e.target.id === 'min-lux') {
    DEMO_STATUS.minLux = Number(e.target.value);
    document.getElementById('max-lux').min = e.target.value;
    document.getElementById('lux-min-readout').textContent = e.target.value + ' lux';
}
// Maximum lux slider
if (e.target.id === 'max-lux') {
    DEMO_STATUS.maxLux = Number(e.target.value);
    document.getElementById('min-lux').max = e.target.value;
    document.getElementById('lux-max-readout').textContent = e.target.value + ' lux';
}
  //min temp slider
  if (e.target.id === 'min-temp') {
    DEMO_STATUS.minTemp = Number(e.target.value);
    document.getElementById('max-temp').min = e.target.value; // keep the max slider above the min
    document.getElementById('temp-min-readout').textContent = e.target.value + '°C';
  }
  //max temp slider
  if (e.target.id === 'max-temp') {
    DEMO_STATUS.maxTemp = Number(e.target.value);
    document.getElementById('min-temp').max = e.target.value; // keep the min slider below the max
    document.getElementById('temp-max-readout').textContent = e.target.value + '°C';
  }

  // glare factor slider
  if (e.target.id === 'glare-factor') {
    DEMO_STATUS.glareFactor = Number(e.target.value);
    document.getElementById('glare-factor-readout').textContent = e.target.value;
  }
});

// On release ('change', not 'input'): send once, not for every pixel of the drag
const THRESHOLD_SLIDERS = ['min-lux', 'max-lux', 'min-temp', 'max-temp'];
panelBox.addEventListener('change', (e) => {
  if (THRESHOLD_SLIDERS.includes(e.target.id)) sendThresholds(DEMO_STATUS);
});