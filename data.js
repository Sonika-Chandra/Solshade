// Person B owns this file.
// The web app is served by the ESP32, so its addresses (/get/..., /set/...)
// are on the same device as this page and need no IP in front of them.
// If the ESP32 can't be reached (e.g. the page is opened from the folder or
// from GitHub Pages), the demo values below are shown instead.

const DEMO_STATUS = {
  demo: true,
  zone: 'East wing · Floor 2',
  mode: 'auto',        // 'auto' | 'manual'
  angle: 35,           // degrees, 0 = open, 90 = closed
  indoorTemp: 24,
  outdoorTemp: 33,
  lux: 420,
  minLux: 500,      // below this much light, the blinds stay open
  maxLux: 5000,     // at this much light, the blinds close fully
  glareFactor:  0.5,  
  minTemp: 23, // below this, temperature doesn't add to the closing
  maxTemp: 26,   // at this, temperature counts fully
  mode: 'auto',  
  windows: [
    { id: 1, name: 'Window 1', angle: 35 },
    { id: 2, name: 'Window 2', angle: 35 },
    { id: 3, name: 'Window 3', angle: 50 },
  ],
  schedule: [
    { time: '07:00', action: 'Open', angle: 0 },
    { time: '11:00', action: 'Tilt', angle: 35 },
    { time: '15:30', action: 'Tilt for west sun', angle: 60 },
    { time: '18:30', action: 'Open', angle: 0 },
  ],
};

// ---------- Reading from the ESP32 ----------

// The fields the ESP32 sends. Keep their demo values so we can go back to them.
const DEMO_LIVE_FIELDS = {
  angle: DEMO_STATUS.angle,
  lux: DEMO_STATUS.lux,
  indoorTemp: DEMO_STATUS.indoorTemp,
  minTemp: DEMO_STATUS.minTemp,
  maxTemp: DEMO_STATUS.maxTemp,
  minLux: DEMO_STATUS.minLux,
  maxLux: DEMO_STATUS.maxLux,
};

// Asks one /get/... address and turns the reply ("23.5") into a number.
// Returns null if the reply isn't a number (e.g. "nan" when the DHT11 fails);
// throws if the ESP32 can't be reached at all.
async function getNumber(path) {
  const res = await fetch(path, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  const n = parseFloat(await res.text());
  return Number.isNaN(n) ? null : n;
}

async function getThresholds() {
  const res = await fetch('/get/thresholds', { cache: 'no-store' });
  if (!res.ok) throw new Error(`/get/thresholds answered ${res.status}`);
  const values = await res.json();
  const asNumber = (value) => {
    const number = typeof value === 'number' ? value : parseFloat(value);
    return Number.isFinite(number) ? number : null;
  };

  return {
    minTemp: asNumber(values.T_low),
    maxTemp: asNumber(values.T_high),
    minLux: asNumber(values.L_low),
    maxLux: asNumber(values.L_high),
  };
}

// Live values are copied INTO DEMO_STATUS (not a new object), so zone, windows,
// schedule and the thresholds are kept, and panels.js keeps working.
async function getStatus() {
  try {
    // Ask the ESP32 in parallel; thresholds can fail without blocking live sensor data.
    const [lux, temp, angle, autoMode, thresholds] = await Promise.all([
      getNumber('/get/lightlevel'),
      getNumber('/get/temp'),
      getNumber('/get/angle'),
      getNumber('/get/mode').catch(() => null), // 1 = auto, 0 = manual
      getThresholds().catch(() => null),
    ]);
    Object.assign(DEMO_STATUS, {
      demo: false,
      lux: lux === null ? null : Math.round(lux),
      indoorTemp: temp === null ? null : Math.round(temp * 10) / 10,
      angle: angle === null ? DEMO_STATUS.angle : Math.round(angle),
      mode: autoMode === null ? DEMO_STATUS.mode : (autoMode === 1 ? 'auto' : 'manual'),
      minTemp: thresholds?.minTemp ?? DEMO_STATUS.minTemp,
      maxTemp: thresholds?.maxTemp ?? DEMO_STATUS.maxTemp,
      minLux: thresholds?.minLux ?? DEMO_STATUS.minLux,
      maxLux: thresholds?.maxLux ?? DEMO_STATUS.maxLux,
    });
  } catch (err) {
    if (!DEMO_STATUS.demo) {
      // we were live and lost the ESP32: put the demo numbers back
      Object.assign(DEMO_STATUS, DEMO_LIVE_FIELDS);
      console.warn('Lost the ESP32, showing demo data:', err.message);
    }
    DEMO_STATUS.demo = true;
  }
  return DEMO_STATUS;
}

// ---------- Sending to the ESP32 ----------

// Sends all four thresholds together (the ESP32 expects all four every time),
// using the current values for the ones that didn't change.
function sendThresholds(s) {
  const formData = new URLSearchParams();
  formData.append('T_low', s.minTemp);
  formData.append('T_high', s.maxTemp);
  formData.append('L_low', s.minLux);
  formData.append('L_high', s.maxLux);

  if (s.demo) {
    console.log('ESP32 not connected, would send:', formData.toString());
    return;
  }
  fetch('/set/thresholds', { method: 'POST', body: formData })
    .then((res) => res.text())
    .then((msg) => console.log('ESP32:', msg))
    .catch((err) => console.warn('Could not send thresholds:', err.message));
}

// ---------- Auto / manual mode and angle (Angle Control panel) ----------

// Tells the ESP32 to run automatically (1) or follow the slider (0).
async function setMode(val) { // pass 1 for Auto, 0 for Manual
  if (DEMO_STATUS.demo) {
    console.log('ESP32 not connected, would send mode:', val);
    return;
  }
  const formData = new URLSearchParams();
  formData.append('auto', val);

  try {
    const response = await fetch('/set/mode', {
      method: 'POST',
      body: formData,
    });

    if (response.ok) {
      console.log('ESP32 says:', await response.text());
    } else {
      console.error('Failed to set mode:', response.status);
    }
  } catch (error) {
    console.error('Network error:', error);
  }
}

// Moves the blinds to this angle (only has an effect in manual mode).
async function setAngle(angle) {
  if (DEMO_STATUS.demo) {
    console.log('ESP32 not connected, would send angle:', angle);
    return;
  }
  const formData = new URLSearchParams();
  formData.append('angle', angle);

  try {
    const response = await fetch('/set/angle', {
      method: 'POST',
      body: formData,
    });

    if (response.ok) {
      console.log('ESP32 says:', await response.text());
    } else {
      console.error('Failed to set angle:', response.status);
    }
  } catch (error) {
    console.error('Network error:', error);
  }
}
