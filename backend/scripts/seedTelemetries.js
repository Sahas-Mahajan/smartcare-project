const http = require('http');

const readings = [
  {
    deviceId: 'ESP32-001',
    timestamp: new Date(Date.now() - 60000 * 5).toISOString(),
    heartRate: 74,
    accelerometer: { x: 0.10, y: -0.04, z: 9.80 },
    gyroscope: { x: 0.25, y: -0.10, z: 0.12 },
    gps: { latitude: 19.9970, longitude: 73.7890, speed: 0.2, satellites: 8, hdop: 1.2, fix: true }
  },
  {
    deviceId: 'ESP32-001',
    timestamp: new Date(Date.now() - 60000 * 4).toISOString(),
    heartRate: 76,
    accelerometer: { x: 0.14, y: -0.06, z: 9.82 },
    gyroscope: { x: 0.30, y: -0.15, z: 0.18 },
    gps: { latitude: 19.9972, longitude: 73.7892, speed: 0.4, satellites: 8, hdop: 1.2, fix: true }
  },
  {
    deviceId: 'ESP32-001',
    timestamp: new Date(Date.now() - 60000 * 3).toISOString(),
    heartRate: 80,
    accelerometer: { x: 0.12, y: -0.05, z: 9.81 },
    gyroscope: { x: 0.28, y: -0.13, z: 0.15 },
    gps: { latitude: 19.9973, longitude: 73.7894, speed: 0.5, satellites: 8, hdop: 1.2, fix: true }
  },
  {
    deviceId: 'ESP32-001',
    timestamp: new Date(Date.now() - 60000 * 2).toISOString(),
    heartRate: 77,
    accelerometer: { x: 0.11, y: -0.03, z: 9.79 },
    gyroscope: { x: 0.22, y: -0.12, z: 0.14 },
    gps: { latitude: 19.9974, longitude: 73.7896, speed: 0.3, satellites: 8, hdop: 1.2, fix: true }
  },
  {
    deviceId: 'ESP32-001',
    timestamp: new Date().toISOString(),
    heartRate: 78,
    accelerometer: { x: 0.12, y: -0.05, z: 9.81 },
    gyroscope: { x: 0.28, y: -0.13, z: 0.15 },
    gps: { latitude: 19.9975, longitude: 73.7898, speed: 0.5, satellites: 8, hdop: 1.2, fix: true }
  }
];

function sendReading(reading) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(reading);
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/sensors/data',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function run() {
  console.log('Sending 5 sensor readings to Express API...');
  for (const r of readings) {
    const res = await sendReading(r);
    console.log(`Ingested reading: status ${res.status}`);
  }
  console.log('Done.');
}

run();
