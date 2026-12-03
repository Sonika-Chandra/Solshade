// Person B owns this file.
// Demo data for now. Later, getStatus() will fetch from the blind controller,
// e.g.  return fetch('http://<controller-ip>/status').then(r => r.json())

const DEMO_STATUS = {
  demo: true,
  zone: 'East wing · Floor 2',
  mode: 'auto',        // 'auto' | 'manual'
  angle: 35,           // degrees, 0 = open, 90 = closed
  indoorTemp: 24,
  outdoorTemp: 33,
  lux: 420,
  minLux: 500,      // brightness the user wants indoors
  maxLux: 1000,     // maximum brightness allowed
  glareFactor:  0.5,  
  minTemp: 23,
  maxTemp: 26,   
  mode: 'manual',  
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

async function getStatus() {
  return DEMO_STATUS;
}
