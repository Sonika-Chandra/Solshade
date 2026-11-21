// Person B owns this file. PLACEHOLDER PANELS: replace them.
//
// Contract with Person A: each panel is a function that takes `status`
// and returns an HTML string. script.js puts it inside #panel.

const MAX_ANGLE = 180; // change to 90 here once your teammate confirms the range
const MAX_LUX = 1000;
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
    <div class="big-number">${s.lux} lux</div>
    <div class="meter" aria-hidden="true">
      <div class="meter-fill" style="width:${pct(s.lux, MAX_LUX)}%"></div>
    </div>

    <div class="control">
      <label class="control-label" for="lux-target">
        Target brightness <strong id="lux-target-readout">${s.targetLux} lux</strong>
      </label>
      <input type="range" id="lux-target" min="0" max="${MAX_LUX}" step="10" value="${s.targetLux}">
    </div>`),

  temp: (s) => card('Temperature', 'Blocking solar heat to ease the AC', `
    <div class="big-number">${s.indoorTemp}°C inside</div>

    <div class="stat-row">
      <div class="stat"><span class="stat-label">Outside</span><span class="stat-value">${s.outdoorTemp}°C</span></div>
      <div class="stat"><span class="stat-label">Outside vs inside</span><span class="stat-value">${signed(s.outdoorTemp - s.indoorTemp)}°C</span></div>
    </div>

    <div class="control">
      <label class="control-label" for="temp-target">
        Target temperature <strong id="temp-target-readout">${s.targetTemp}°C</strong>
      </label>
      <input type="range" id="temp-target" min="18" max="30" value="${s.targetTemp}">
    </div>`),
    manual: (s) => card('Manual control', 'Auto mode resumes at 18:30', `
    <div class="big-number" id="angle-readout">${s.angle}°</div>

    <div class="slat-preview" id="slat-preview" style="--tilt:${s.angle}" aria-hidden="true">
      ${'<div class="slat"></div>'.repeat(10)}
    </div>

    <input type="range" class="angle-slider" id="angle-slider"
           min="0" max="${MAX_ANGLE}" value="${s.angle}" aria-label="Blind angle">

    <div class="preset-row">
      <button type="button" class="preset" data-angle="0">0°</button>
      <button type="button" class="preset" data-angle="90">90°</button>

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
  if (e.target.id === 'lux-target') {
    DEMO_STATUS.targetLux = Number(e.target.value);
    document.getElementById('lux-target-readout').textContent = e.target.value + ' lux';
  }
  if (e.target.id === 'temp-target') {
    DEMO_STATUS.targetTemp = Number(e.target.value);
    document.getElementById('temp-target-readout').textContent = e.target.value + '°C';
  }
});

// On release: this is where the requests will be sent later
panelBox.addEventListener('change', (e) => {
  if (e.target.id === 'lux-target') console.log('would send target lux:', Number(e.target.value));
  if (e.target.id === 'temp-target') console.log('would send target temp:', Number(e.target.value));
});