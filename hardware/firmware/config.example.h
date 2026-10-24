// hardware/firmware/config.example.h
// Copy or rename this file to config.h and insert your network credentials

#ifndef CONFIG_EXAMPLE_H
#define CONFIG_EXAMPLE_H

// Wi-Fi Credentials
const char* WIFI_SSID = "YOUR_WIFI_SSID_HERE";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD_HERE";

// Server API Endpoint
// Local testing: "http://192.168.1.100:5000/api/telemetry"
// Production:    "https://your-backend.onrender.com/api/telemetry"
const char* API_ENDPOINT = "https://your-backend.onrender.com/api/telemetry";

// Device Identifier
const char* DEVICE_ID = "SmartCare_C3_01";

#endif
