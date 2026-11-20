// Person B owns this file. PLACEHOLDER PANELS: replace them.
//
// Contract with Person A: each panel is a function that takes `status`
// and returns an HTML string. script.js puts it inside #panel.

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
    ${placeholder('Target-brightness slider goes here.')}`),

  temp: (s) => card('Temperature', 'Blocking solar heat to ease the AC', `
    <div class="big-number">${s.indoorTemp}°C inside</div>
    ${placeholder('Outside temperature, target slider and AC saving go here.')}`),

  manual: (s) => card('Manual control', 'Auto mode resumes at 18:30', `
    <div class="big-number">${s.angle}°</div>
    ${placeholder('Window picker, slat picture, angle slider and presets go here.')}`),

  schedule: (s) => card('Schedule', 'Today', `
    <ul class="placeholder-list">
      ${s.schedule.map((x) => `<li><span>${x.time}</span> ${x.action} · ${x.angle}°</li>`).join('')}
    </ul>
    ${placeholder('Editable timeline goes here.')}`),
};
