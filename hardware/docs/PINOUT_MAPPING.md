# 🔌 SmartCare Hardware Pinout & Wiring Specification

This document outlines the pin-by-pin connections between the **ESP32 DevKit** microcontroller and all peripheral sensor modules.

---

## 📌 Sensor Pin Mapping Table

| Sensor / Module | Sensor Pin | ESP32 GPIO Pin | Protocol / Interface | Function |
| :--- | :--- | :--- | :--- | :--- |
| **MPU6050** | VCC | 3.3V | Power | Power supply |
| **MPU6050** | GND | GND | Power | Ground |
| **MPU6050** | SDA | GPIO 21 | I2C (Data) | Tri-axial acceleration & gyroscope data |
| **MPU6050** | SCL | GPIO 22 | I2C (Clock) | I2C synchronization clock |
| **MAX30100** | VCC | 3.3V | Power | Optical vitals sensor power |
| **MAX30100** | GND | GND | Power | Ground |
| **MAX30100** | SDA | GPIO 21 | Shared I2C (Data) | Heart rate & SpO2 optical readings |
| **MAX30100** | SCL | GPIO 22 | Shared I2C (Clock) | I2C synchronization clock |
| **NEO-6M GPS**| VCC | 3.3V / 5V | Power | GPS module power |
| **NEO-6M GPS**| GND | GND | Power | Ground |
| **NEO-6M GPS**| TX | GPIO 16 (RX2) | UART (Serial) | NMEA sentence transmission to ESP32 |
| **NEO-6M GPS**| RX | GPIO 17 (TX2) | UART (Serial) | Configuration reception |
| **Piezo Buzzer**| (+) | GPIO 25 | Digital Output | Audible alarm on fall confirmation |
| **Emergency Push Button** | Pin 1 | GPIO 4 | Hardware Interrupt | Manual SOS trigger (Pull-Up) |

---

## ⚙️ Fall Detection Logic Specification
- **Primary Threshold:** Accelerometer magnitude spike $\ge 2.8g$ to $3.5g$.
- **Orientation Check:** Pitch / Roll deviation confirmation within 500ms post-impact.
- **Inactivity Check:** 2-second stillness verification following impact spike.
- **Emergency Action:** Ingestion payload emitted via HTTP POST / WebSockets with status `FALL_DETECTED`.
