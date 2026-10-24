/**
 * SmartCare Responsive HTML & Plain-Text Email Templates
 * Supports 5 core alert types: FALL, HIGH_HEART_RATE, LOW_HEART_RATE, GPS_LOST, DEVICE_OFFLINE
 */

const getThemeForType = (type, severity = 'INFO') => {
  switch (type) {
    case 'FALL':
      return {
        badgeColor: '#dc2626',
        badgeBg: '#fee2e2',
        accentColor: '#b91c1c',
        title: '🚨 EMERGENCY FALL DETECTED',
        icon: '🚨',
      };
    case 'HIGH_HEART_RATE':
      return {
        badgeColor: '#e11d48',
        badgeBg: '#ffe4e6',
        accentColor: '#be123c',
        title: '⚠️ HIGH HEART RATE ALERT (Tachycardia)',
        icon: '💓',
      };
    case 'LOW_HEART_RATE':
      return {
        badgeColor: '#d97706',
        badgeBg: '#fef3c7',
        accentColor: '#b45309',
        title: '⚠️ LOW HEART RATE ALERT (Bradycardia)',
        icon: '🫀',
      };
    case 'GPS_LOST':
      return {
        badgeColor: '#4f46e5',
        badgeBg: '#e0e7ff',
        accentColor: '#4338ca',
        title: '🛰️ GPS FIX LOST NOTIFICATION',
        icon: '📍',
      };
    case 'DEVICE_OFFLINE':
      return {
        badgeColor: '#475569',
        badgeBg: '#f1f5f9',
        accentColor: '#334155',
        title: '🔌 DEVICE OFFLINE WARNING',
        icon: '⚠️',
      };
    default:
      return {
        badgeColor: severity === 'CRITICAL' ? '#dc2626' : severity === 'WARNING' ? '#d97706' : '#2563eb',
        badgeBg: severity === 'CRITICAL' ? '#fee2e2' : severity === 'WARNING' ? '#fef3c7' : '#dbeafe',
        accentColor: '#1e293b',
        title: `📢 SMARTCARE NOTIFICATION: ${type}`,
        icon: 'ℹ️',
      };
  }
};

/**
 * Format date nicely for email display
 */
const formatDate = (date) => {
  const d = date ? new Date(date) : new Date();
  return d.toUTCString();
};

/**
 * Generate telemetry cards HTML depending on alert type
 */
const generateTelemetrySection = (type, { alert, fallEvent, vitals }) => {
  const items = [];

  if (type === 'FALL' && fallEvent) {
    if (fallEvent.impactMagnitude !== undefined && fallEvent.impactMagnitude !== null) {
      items.push(`<tr><td style="padding: 8px 12px; font-weight: 600; color: #475569;">Impact Magnitude</td><td style="padding: 8px 12px; font-weight: 700; color: #0f172a;">${fallEvent.impactMagnitude} g</td></tr>`);
    }
    if (fallEvent.orientationChange !== undefined && fallEvent.orientationChange !== null) {
      items.push(`<tr><td style="padding: 8px 12px; font-weight: 600; color: #475569;">Tilt Angle / Change</td><td style="padding: 8px 12px; font-weight: 700; color: #0f172a;">${fallEvent.orientationChange}°</td></tr>`);
    }
    if (fallEvent.confidence !== undefined && fallEvent.confidence !== null) {
      items.push(`<tr><td style="padding: 8px 12px; font-weight: 600; color: #475569;">Detection Confidence</td><td style="padding: 8px 12px; font-weight: 700; color: #0f172a;">${fallEvent.confidence}%</td></tr>`);
    }
    if (fallEvent.inactivityDetected !== undefined) {
      items.push(`<tr><td style="padding: 8px 12px; font-weight: 600; color: #475569;">Post-Fall Inactivity</td><td style="padding: 8px 12px; font-weight: 700; color: ${fallEvent.inactivityDetected ? '#dc2626' : '#16a34a'};">${fallEvent.inactivityDetected ? 'Yes (Wearer stationary)' : 'No movement anomaly'}</td></tr>`);
    }
  }

  if ((type === 'HIGH_HEART_RATE' || type === 'LOW_HEART_RATE') && vitals) {
    const hr = vitals.heartRate || (alert && alert.message && alert.message.match(/(\d+)\s*bpm/i)?.[1]);
    if (hr) {
      items.push(`<tr><td style="padding: 8px 12px; font-weight: 600; color: #475569;">Heart Rate Reading</td><td style="padding: 8px 12px; font-weight: 700; font-size: 18px; color: ${type === 'HIGH_HEART_RATE' ? '#e11d48' : '#d97706'};">${hr} BPM</td></tr>`);
      items.push(`<tr><td style="padding: 8px 12px; font-weight: 600; color: #475569;">Normal Range</td><td style="padding: 8px 12px; color: #64748b;">60 – 100 BPM</td></tr>`);
    }
  }

  // Location / GPS details if present
  const lat = fallEvent?.latitude || vitals?.gps?.latitude || alert?.latitude;
  const lng = fallEvent?.longitude || vitals?.gps?.longitude || alert?.longitude;

  let mapSection = '';
  if (lat !== undefined && lng !== undefined && lat !== null && lng !== null) {
    const mapsUrl = `https://maps.google.com/?q=${lat},${lng}`;
    items.push(`<tr><td style="padding: 8px 12px; font-weight: 600; color: #475569;">GPS Coordinates</td><td style="padding: 8px 12px; font-weight: 600; color: #0f172a;">${lat}, ${lng}</td></tr>`);
    mapSection = `
      <div style="margin-top: 16px; text-align: center;">
        <a href="${mapsUrl}" target="_blank" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 20px; font-weight: 600; border-radius: 6px; font-size: 14px;">
          📍 View Device Location on Google Maps
        </a>
      </div>
    `;
  }

  if (items.length === 0 && !mapSection) {
    return '';
  }

  return `
    <div style="margin: 20px 0; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px;">
      <h3 style="margin: 0 0 12px 0; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b;">Telemetry & Diagnostics</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        ${items.join('')}
      </table>
      ${mapSection}
    </div>
  `;
};

/**
 * Generate full HTML email
 */
const generateAlertHtml = ({ type, alert, fallEvent, vitals }) => {
  const theme = getThemeForType(type, alert?.severity);
  const deviceId = alert?.deviceId || fallEvent?.deviceId || vitals?.deviceId || 'ESP32-001';
  const timestamp = formatDate(alert?.timestamp || fallEvent?.timestamp || vitals?.timestamp);
  const title = alert?.title || theme.title;
  const message = alert?.message || 'Emergency vital condition or fall event detected.';
  const severity = (alert?.severity || (type === 'FALL' ? 'CRITICAL' : 'WARNING')).toUpperCase();
  const telemetryHtml = generateTelemetrySection(type, { alert, fallEvent, vitals });

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 24px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #e2e8f0;">
          
          <!-- Header Bar -->
          <tr>
            <td style="background-color: ${theme.accentColor}; padding: 20px 24px; color: #ffffff;">
              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="font-size: 20px; font-weight: 800; letter-spacing: -0.025em; text-transform: uppercase;">SmartCare Monitor</span>
                  </td>
                  <td align="right">
                    <span style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); color: #ffffff; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 700; text-transform: uppercase;">
                      ${severity}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 24px 28px;">
              
              <!-- Alert Badge & Title -->
              <div style="margin-bottom: 16px;">
                <span style="display: inline-block; background-color: ${theme.badgeBg}; color: ${theme.badgeColor}; font-weight: 700; font-size: 12px; padding: 4px 12px; border-radius: 4px; margin-bottom: 8px;">
                  ${theme.icon} ${type}
                </span>
                <h1 style="margin: 6px 0 0 0; font-size: 20px; font-weight: 700; color: #0f172a; line-height: 1.3;">
                  ${title}
                </h1>
              </div>

              <!-- Message Box -->
              <div style="background-color: #f8fafc; border-left: 4px solid ${theme.accentColor}; padding: 14px 16px; border-radius: 0 6px 6px 0; margin-bottom: 20px;">
                <p style="margin: 0; font-size: 15px; color: #334155; line-height: 1.5;">
                  ${message}
                </p>
              </div>

              <!-- Device & Event Summary Table -->
              <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 20px; font-size: 14px; border-collapse: collapse;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 35%;">Device ID:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${deviceId}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Timestamp (UTC):</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${timestamp}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Alert Severity:</td>
                  <td style="padding: 6px 0; font-weight: 700; color: ${theme.badgeColor};">${severity}</td>
                </tr>
              </table>

              <!-- Telemetry Details -->
              ${telemetryHtml}

              <!-- Recommended Caregiver Actions -->
              <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
                <h4 style="margin: 0 0 8px 0; font-size: 13px; color: #475569; text-transform: uppercase; letter-spacing: 0.05em;">Recommended Actions:</h4>
                <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #475569; line-height: 1.6;">
                  ${type === 'FALL' ? '<li>Attempt immediate contact with the person wearing the device.</li><li>Dispatch on-site assistance or emergency services if wearer is unresponsive.</li><li>Check live location coordinates on dashboard.</li>' : ''}
                  ${type === 'HIGH_HEART_RATE' ? '<li>Check on wearer activity level (resting vs. exertion).</li><li>Verify sensor placement on wrist.</li><li>Seek medical guidance if symptoms persist.</li>' : ''}
                  ${type === 'LOW_HEART_RATE' ? '<li>Confirm wearer alertness and responsiveness.</li><li>Ensure sensor contact is firmly attached.</li><li>Seek medical attention if wearer reports dizziness or fatigue.</li>' : ''}
                  ${type === 'GPS_LOST' ? '<li>Check if wearer is indoors or in an area with poor satellite visibility.</li><li>Device telemetry over WiFi is still active.</li>' : ''}
                  ${type === 'DEVICE_OFFLINE' ? '<li>Verify ESP32 power supply or battery level.</li><li>Check local WiFi connectivity and router status.</li>' : ''}
                </ul>
              </div>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 16px 24px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
              <p style="margin: 0 0 4px 0;">SmartCare IoT Real-Time Health and Fall Monitoring System</p>
              <p style="margin: 0;">This is an automated alert generated by the SmartCare backend telemetry engine.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
};

/**
 * Generate plain text fallback
 */
const generateAlertText = ({ type, alert, fallEvent, vitals }) => {
  const deviceId = alert?.deviceId || fallEvent?.deviceId || vitals?.deviceId || 'ESP32-001';
  const timestamp = formatDate(alert?.timestamp || fallEvent?.timestamp || vitals?.timestamp);
  const title = alert?.title || `SMARTCARE ALERT: ${type}`;
  const message = alert?.message || 'Emergency vital condition or fall event detected.';
  const severity = (alert?.severity || (type === 'FALL' ? 'CRITICAL' : 'WARNING')).toUpperCase();

  let text = `========================================\n`;
  text += `[SMARTCARE EMERGENCY ALERT] - ${severity}\n`;
  text += `========================================\n\n`;
  text += `Alert Type: ${type}\n`;
  text += `Device ID: ${deviceId}\n`;
  text += `Timestamp: ${timestamp}\n`;
  text += `Title: ${title}\n`;
  text += `Message: ${message}\n\n`;

  if (type === 'FALL' && fallEvent) {
    text += `Fall Telemetry:\n`;
    if (fallEvent.impactMagnitude) text += `- Impact: ${fallEvent.impactMagnitude}g\n`;
    if (fallEvent.orientationChange) text += `- Tilt: ${fallEvent.orientationChange}°\n`;
    if (fallEvent.confidence) text += `- Confidence: ${fallEvent.confidence}%\n`;
  }

  const lat = fallEvent?.latitude || vitals?.gps?.latitude || alert?.latitude;
  const lng = fallEvent?.longitude || vitals?.gps?.longitude || alert?.longitude;
  if (lat && lng) {
    text += `\nLocation: https://maps.google.com/?q=${lat},${lng} (Lat: ${lat}, Lng: ${lng})\n`;
  }

  text += `\n---\nSmartCare Automated Alert Dispatch\n`;
  return text;
};

module.exports = {
  generateAlertHtml,
  generateAlertText,
  getThemeForType,
};
