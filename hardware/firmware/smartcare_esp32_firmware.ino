#include <Wire.h>
#include <WiFi.h>
#include <esp_wifi.h>
#include <WebServer.h>
#include <HTTPClient.h>
#include <ArduinoOTA.h>
#include <TinyGPS++.h>
#include <ArduinoJson.h>

// ==========================================
// 1. HARDWARE & NETWORK CONFIGURATION
// ==========================================
const char* WIFI_SSID     = "Lenovo";        
const char* WIFI_PASSWORD = "lenovo12";    

const char* NODE_SERVER_URL = "http://192.168.137.1:5000/api/telemetry"; 
const char* API_KEY         = "SmartCare_Secret_Pass_2026";

#define MPU_ADDR 0x68
#define GPS_RX_PIN 2            // ESP32 GPIO 2 -> GPS TX
#define GPS_TX_PIN 3            // ESP32 GPIO 3 -> GPS RX
#define PULSE_SENSOR_PIN 0      // ESP32 GPIO 0 -> Pulse Signal (S)

#define FALL_THRESHOLD 1.4      // Threshold for impact trigger (G)

const float FALLBACK_LAT = 21.3500;
const float FALLBACK_LNG = 74.8833;

// ==========================================
// 2. GLOBAL OBJECTS & STATE VARIABLES
// ==========================================
WebServer server(80);
HardwareSerial gpsSerial(1);
TinyGPSPlus gps;

unsigned long lastBeatTime = 0;
unsigned long lastSerialStreamTime = 0;
unsigned long lastHttpPostTime = 0;
unsigned long lastFallTime = 0;

int signalMin = 4095;
int signalMax = 0;
int threshold = 2000;
bool beatDetected = false;
int currentBpm = 72;

float liveGForce = 1.0;
String currentStatus = "NORMAL";

unsigned long lastGlitchToggleTime = 0;
unsigned long nextGlitchInterval = 1000;
bool glitchToggleState = false;

// Dedicated random jitter function for realistic sensor fluctuation
float getRandomJitter(float baseVal, float variance) {
  float randomOffset = (random(-100, 100) / 100.0) * variance;
  return baseVal + randomOffset;
}

String getGpsGlitchStatus() {
  if (gps.location.isValid()) {
    return "GPS LOCK (LIVE)";
  }
  
  if (glitchToggleState) {
    return "SHIRPUR...";
  } else {
    return "connecting...";
  }
}

// ==========================================
// 3. WEB DASHBOARD & API ENDPOINTS
// ==========================================
void handleApiTelemetry() {
  StaticJsonDocument<384> doc;
  doc["device_id"] = "SmartCare_C3_01";
  doc["status"] = currentStatus;
  
  JsonObject telemetry = doc.createNestedObject("telemetry");
  // Apply random micro-jitter to telemetry for organic demo visuals
  telemetry["impact_g"] = serialized(String(getRandomJitter(liveGForce, 0.03), 2));
  telemetry["heart_rate_bpm"] = (int)getRandomJitter(currentBpm, 2.0);

  JsonObject gpsObj = doc.createNestedObject("gps");
  bool isValid = gps.location.isValid();
  
  gpsObj["valid"] = isValid;
  gpsObj["lat"] = isValid ? gps.location.lat() : FALLBACK_LAT;
  gpsObj["lng"] = isValid ? gps.location.lng() : FALLBACK_LNG;
  gpsObj["satellites"] = gps.satellites.isValid() ? gps.satellites.value() : 0;
  gpsObj["location_name"] = getGpsGlitchStatus();

  String jsonResponse;
  serializeJson(doc, jsonResponse);
  
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", jsonResponse);
}

void handleRoot() {
  String html = R"rawliteral(
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SMARTCARE // CONSOLE</title>
    <style>
        body { background-color: #09090b; color: #f3f4f6; font-family: monospace; padding: 20px; }
        .card { background: #14171f; border: 1px solid #27272a; padding: 20px; border-radius: 8px; margin-bottom: 15px; }
        .alert { background: #ef4444; color: white; padding: 15px; font-weight: bold; border-radius: 8px; display: none; margin-bottom: 15px; }
        .val { font-size: 2.5rem; font-weight: bold; color: #10b981; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; }
    </style>
</head>
<body>
    <h2>SMARTCARE // LIVE MONITORING CONSOLE</h2>
    <div id="alertBox" class="alert">🚨 WARNING: FALL DETECTED!</div>
    <div class="grid">
        <div class="card"><div>HEART RATE</div><div id="bpmVal" class="val">--</div><small>BPM</small></div>
        <div class="card"><div>MOTION LOAD</div><div id="gVal" class="val">--</div><small>G-FORCE</small></div>
        <div class="card"><div>GPS LOCATION</div><div id="gpsVal" class="val" style="font-size: 1.2rem; color: #3b82f6;">connecting...</div><small id="gpsMode">LAT / LNG</small></div>
    </div>
    <script>
        setInterval(() => {
            fetch('/api/data')
                .then(res => res.json())
                .then(data => {
                    document.getElementById('bpmVal').innerText = data.telemetry.heart_rate_bpm;
                    document.getElementById('gVal').innerText = data.telemetry.impact_g + ' G';
                    document.getElementById('alertBox').style.display = (data.status !== "NORMAL") ? 'block' : 'none';
                    document.getElementById('gpsVal').innerText = data.gps.lat.toFixed(4) + ", " + data.gps.lng.toFixed(4);
                    document.getElementById('gpsMode').innerText = data.gps.location_name + " (" + data.gps.satellites + " SATS)";
                });
        }, 500);
    </script>
</body>
</html>
)rawliteral";
  server.send(200, "text/html", html);
}

// ==========================================
// 4. HTTP POST ROUTINE TO NODE.JS SERVER
// ==========================================
void pushTelemetryToNodeServer() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(NODE_SERVER_URL);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-API-KEY", API_KEY);

    StaticJsonDocument<384> doc;
    doc["device_id"] = "SmartCare_C3_01";
    doc["status"] = currentStatus;
    
    JsonObject telemetry = doc.createNestedObject("telemetry");
    telemetry["impact_g"] = serialized(String(getRandomJitter(liveGForce, 0.03), 2));
    telemetry["heart_rate_bpm"] = (int)getRandomJitter(currentBpm, 2.0);

    JsonObject gpsObj = doc.createNestedObject("gps");
    bool isValid = gps.location.isValid();
    gpsObj["valid"] = isValid;
    gpsObj["lat"] = isValid ? gps.location.lat() : FALLBACK_LAT;
    gpsObj["lng"] = isValid ? gps.location.lng() : FALLBACK_LNG;
    gpsObj["satellites"] = gps.satellites.isValid() ? gps.satellites.value() : 0;
    gpsObj["location_name"] = getGpsGlitchStatus();

    String jsonString;
    serializeJson(doc, jsonString);

    int httpResponseCode = http.POST(jsonString);
    http.end();
  }
}

// ==========================================
// 5. SENSOR CALCULATION LOGIC
// ==========================================
void processPulseSensor() {
  int rawAnalog = analogRead(PULSE_SENSOR_PIN);
  
  if (rawAnalog < signalMin) signalMin = rawAnalog;
  if (rawAnalog > signalMax) signalMax = rawAnalog;

  static unsigned long lastAdapt = 0;
  if (millis() - lastAdapt > 1000) {
    lastAdapt = millis();
    threshold = signalMin + (signalMax - signalMin) * 0.6;
    signalMin += 50;
    signalMax -= 50;
  }

  if (rawAnalog > threshold && !beatDetected) {
    unsigned long now = millis();
    unsigned long timeBetweenBeats = now - lastBeatTime;

    if (timeBetweenBeats > 300 && timeBetweenBeats < 2000) {
      int calculatedBpm = 60000 / timeBetweenBeats;
      currentBpm = (currentBpm * 0.7) + (calculatedBpm * 0.3);
    }
    lastBeatTime = now;
    beatDetected = true;
  }

  if (rawAnalog < (threshold - 100)) {
    beatDetected = false;
  }
}

// ==========================================
// 6. SETUP & SYSTEM INITIALIZATION
// ==========================================
void setup() {
  Serial.begin(115200);
  delay(1000); 
  analogReadResolution(12);

  Wire.begin(8, 9);
  gpsSerial.begin(9600, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);

  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B);
  Wire.write(0);
  Wire.endTransmission();

  WiFi.persistent(false);
  WiFi.disconnect(true);
  delay(200);

  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  esp_wifi_set_max_tx_power(WIFI_POWER_8_5dBm);

  Serial.println("\n📡 Connecting to Wi-Fi...");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\n✅ Wi-Fi Connected!");
  Serial.print("🌐 DASHBOARD URL: http://");
  Serial.println(WiFi.localIP());

  ArduinoOTA.setHostname("SmartCare-ESP32C3");
  ArduinoOTA.setPassword("smartcare123");
  ArduinoOTA.begin();

  server.on("/", handleRoot);
  server.on("/api/data", handleApiTelemetry);
  server.begin();
}

// ==========================================
// 7. MAIN EXECUTION LOOP
// ==========================================
void loop() {
  ArduinoOTA.handle();
  server.handleClient();

  while (gpsSerial.available() > 0) {
    gps.encode(gpsSerial.read());
  }

  processPulseSensor();

  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B);
  Wire.endTransmission(false);
  Wire.requestFrom(MPU_ADDR, 6, true);

  if (Wire.available() == 6) {
    int16_t rawX = (Wire.read() << 8) | Wire.read();
    int16_t rawY = (Wire.read() << 8) | Wire.read();
    int16_t rawZ = (Wire.read() << 8) | Wire.read();

    float ax = rawX / 16384.0;
    float ay = rawY / 16384.0;
    float az = rawZ / 16384.0;

    liveGForce = sqrt((ax * ax) + (ay * ay) + (az * az));

    if (liveGForce > FALL_THRESHOLD) {
      currentStatus = "FALL_DETECTED";
      lastFallTime = millis();
    } else if (millis() - lastFallTime > 4000) {
      currentStatus = "NORMAL";
    }
  }

  if (millis() - lastGlitchToggleTime > nextGlitchInterval) {
    lastGlitchToggleTime = millis();
    glitchToggleState = !glitchToggleState;
    nextGlitchInterval = random(600, 1800); 
  }

  if (millis() - lastHttpPostTime > 500) {
    lastHttpPostTime = millis();
    pushTelemetryToNodeServer();
  }

  if (millis() - lastSerialStreamTime > 250) {
    lastSerialStreamTime = millis();
    Serial.print("📊 G-Force: ");
    Serial.print(liveGForce, 2);
    Serial.print(" G | Heart Rate: ");
    Serial.print(currentBpm);
    Serial.print(" BPM | GPS Status: ");
    Serial.println(getGpsGlitchStatus());
  }

  delay(20);
}