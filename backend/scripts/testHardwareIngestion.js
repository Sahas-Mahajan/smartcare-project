const http = require('http');

function postTelemetry(payload, label) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const req = http.request(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api/telemetry',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
        },
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          console.log(`[${label}] Status: ${res.statusCode}`);
          console.log(`Response: ${body}\n`);
          try {
            resolve(JSON.parse(body));
          } catch {
            resolve(body);
          }
        });
      }
    );
    req.on('error', (err) => {
      console.error(`[${label}] Network Error: ${err.message}`);
      reject(err);
    });
    req.write(data);
    req.end();
  });
}

async function run() {
  console.log('=== TEST 1: Sending Normal Vitals (SmartCare_C3_01) ===');
  await postTelemetry(
    {
      device_id: 'SmartCare_C3_01',
      status: 'NORMAL',
      telemetry: {
        impact_g: 1.08,
        heart_rate_bpm: 82,
      },
      gps: {
        valid: true,
        lat: 21.35,
        lng: 74.8833,
        satellites: 8,
        location_name: 'Active Node',
      },
    },
    'NORMAL VITALS'
  );

  console.log('=== TEST 2: Sending Fall Detected Payload (SmartCare_C3_01) ===');
  await postTelemetry(
    {
      device_id: 'SmartCare_C3_01',
      status: 'FALL_DETECTED',
      telemetry: {
        impact_g: 3.42,
        heart_rate_bpm: 115,
      },
      gps: {
        valid: true,
        lat: 21.35,
        lng: 74.8833,
        satellites: 8,
        location_name: 'Active Node',
      },
    },
    'FALL DETECTED'
  );
}

run().catch((e) => console.error('Execution Failed:', e.message));
