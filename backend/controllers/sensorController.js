const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const sensorService = require('../services/sensorService');

/**
 * @desc    Ingest real-time sensor reading from hardware (ESP32) or frontend API
 * @route   POST /api/telemetry OR POST /api/sensors/data
 * @access  Public / Device
 */
const postSensorData = asyncHandler(async (req, res) => {
  let body = req.body || {};
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (e) {
      try {
        body = JSON.parse(body.replace(/'/g, '"'));
      } catch (err) {
        console.warn('[SensorController] Body string parse error:', body);
      }
    }
  }

  console.log(`[SensorController] 📥 Raw Ingest Body:`, JSON.stringify(body));

  // Extract accelerometer values from nested or flat payload formats
  const rawAccel =
    body.accelerometer ||
    body.accel ||
    body.mpu6050?.accelerometer ||
    body.mpu6050?.accel ||
    body.mpu6050 ||
    body.mpu?.accelerometer ||
    body.mpu?.accel ||
    body.mpu ||
    body.telemetry?.accelerometer ||
    body.telemetry?.accel ||
    body.telemetry?.mpu6050?.accel ||
    body.telemetry?.mpu6050 ||
    body.telemetry?.mpu ||
    body.telemetry ||
    {};

  const findNum = (...candidates) => {
    for (const val of candidates) {
      if (val !== undefined && val !== null && val !== '') {
        const num = Number(val);
        if (Number.isFinite(num)) return num;
      }
    }
    return undefined;
  };

  const parsedAccelX = findNum(
    rawAccel.x,
    rawAccel.accel_x,
    rawAccel.acc_x,
    rawAccel.ax,
    rawAccel.aX,
    body.telemetry?.accel_x,
    body.telemetry?.acc_x,
    body.telemetry?.accelX,
    body.telemetry?.ax,
    body.telemetry?.aX,
    body.telemetry?.x,
    body.accel_x,
    body.acc_x,
    body.accelX,
    body.ax,
    body.aX,
    body.x
  );

  const parsedAccelY = findNum(
    rawAccel.y,
    rawAccel.accel_y,
    rawAccel.acc_y,
    rawAccel.ay,
    rawAccel.aY,
    body.telemetry?.accel_y,
    body.telemetry?.acc_y,
    body.telemetry?.accelY,
    body.telemetry?.ay,
    body.telemetry?.aY,
    body.telemetry?.y,
    body.accel_y,
    body.acc_y,
    body.accelY,
    body.ay,
    body.aY,
    body.y
  );

  const parsedAccelZ = findNum(
    rawAccel.z,
    rawAccel.accel_z,
    rawAccel.acc_z,
    rawAccel.az,
    rawAccel.aZ,
    body.telemetry?.accel_z,
    body.telemetry?.acc_z,
    body.telemetry?.accelZ,
    body.telemetry?.az,
    body.telemetry?.aZ,
    body.telemetry?.z,
    body.accel_z,
    body.acc_z,
    body.accelZ,
    body.az,
    body.aZ,
    body.z
  );

  const explicitImpact =
    rawAccel.impactG ??
    rawAccel.impact_g ??
    body.telemetry?.impact_g ??
    body.telemetry?.impactG ??
    body.impactG ??
    body.impact_g;

  const accelX = parsedAccelX !== undefined ? parsedAccelX : 0;
  const accelY = parsedAccelY !== undefined ? parsedAccelY : 0;
  const accelZ = parsedAccelZ !== undefined ? parsedAccelZ : (explicitImpact ? explicitImpact * 9.81 : 9.81);

  const calculatedImpact =
    Number.isFinite(accelX) && Number.isFinite(accelY) && Number.isFinite(accelZ)
      ? Math.sqrt(accelX * accelX + accelY * accelY + accelZ * accelZ) / 9.81
      : 1.0;

  const rawImpactG = explicitImpact !== undefined && explicitImpact !== null ? Number(explicitImpact) : calculatedImpact;
  const impactG = Number.isFinite(rawImpactG) && rawImpactG > 0 ? rawImpactG : 1.0;

  // Extract gyroscope values from nested or flat payload formats
  const rawGyro =
    body.gyroscope ||
    body.gyro ||
    body.mpu6050?.gyroscope ||
    body.mpu6050?.gyro ||
    body.mpu?.gyroscope ||
    body.mpu?.gyro ||
    body.telemetry?.gyroscope ||
    body.telemetry?.gyro ||
    body.telemetry?.mpu6050?.gyro ||
    body.telemetry?.mpu?.gyro ||
    body.telemetry ||
    {};

  const gyroX = findNum(
    rawGyro.x,
    rawGyro.gyro_x,
    rawGyro.gyr_x,
    rawGyro.gx,
    rawGyro.gX,
    body.telemetry?.gyro_x,
    body.telemetry?.gyr_x,
    body.telemetry?.gyroX,
    body.telemetry?.gx,
    body.telemetry?.gX,
    body.gyro_x,
    body.gyr_x,
    body.gyroX,
    body.gx,
    body.gX
  ) ?? 0;

  const gyroY = findNum(
    rawGyro.y,
    rawGyro.gyro_y,
    rawGyro.gyr_y,
    rawGyro.gy,
    rawGyro.gY,
    body.telemetry?.gyro_y,
    body.telemetry?.gyr_y,
    body.telemetry?.gyroY,
    body.telemetry?.gy,
    body.telemetry?.gY,
    body.gyro_y,
    body.gyr_y,
    body.gyroY,
    body.gy,
    body.gY
  ) ?? 0;

  const gyroZ = findNum(
    rawGyro.z,
    rawGyro.gyro_z,
    rawGyro.gyr_z,
    rawGyro.gz,
    rawGyro.gZ,
    body.telemetry?.gyro_z,
    body.telemetry?.gyr_z,
    body.telemetry?.gyroZ,
    body.telemetry?.gz,
    body.telemetry?.gZ,
    body.gyro_z,
    body.gyr_z,
    body.gyroZ,
    body.gz,
    body.gZ
  ) ?? 0;

  // Extract GPS values from nested or flat payload formats
  const rawGps = body.gps || body.telemetry?.gps || {};
  const rawLat =
    rawGps.latitude ??
    rawGps.lat ??
    body.telemetry?.lat ??
    body.telemetry?.latitude ??
    body.latitude ??
    body.lat;

  const rawLng =
    rawGps.longitude ??
    rawGps.lng ??
    rawGps.lon ??
    body.telemetry?.lng ??
    body.telemetry?.longitude ??
    body.telemetry?.lon ??
    body.longitude ??
    body.lng ??
    body.lon;

  const latNum = rawLat !== undefined && rawLat !== null && rawLat !== '' ? Number(rawLat) : null;
  const lngNum = rawLng !== undefined && rawLng !== null && rawLng !== '' ? Number(rawLng) : null;
  const hasValidGpsCoords =
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    latNum >= -90 &&
    latNum <= 90 &&
    lngNum >= -180 &&
    lngNum <= 180 &&
    (latNum !== 0 || lngNum !== 0);

  const isGpsFixed = Boolean(
    rawGps.fix ??
      rawGps.valid ??
      body.telemetry?.gps?.valid ??
      body.telemetry?.gps?.fix ??
      hasValidGpsCoords
  );

  const satellitesCount = Number(
    rawGps.satellites ??
      rawGps.sats ??
      body.telemetry?.gps?.satellites ??
      body.telemetry?.satellites ??
      body.satellites ??
      (hasValidGpsCoords ? 7 : 0)
  );

  const speedValue = Number(
    rawGps.speed ??
      rawGps.spd ??
      body.telemetry?.gps?.speed ??
      body.telemetry?.speed ??
      body.speed ??
      0
  );

  // Normalize ESP32 hardware payload format to match backend model schema
  const isFallEvent = impactG >= 1.4 || (String(body.status || '').toUpperCase() === 'FALL_DETECTED' && impactG >= 1.4);

  const normalizedPayload = {
    deviceId: body.device_id || body.deviceId || 'SmartCare_C3_01',
    status: isFallEvent ? 'FALL_DETECTED' : 'NORMAL',
    heartRate: Number(body.telemetry?.heart_rate_bpm ?? body.telemetry?.heartRate ?? body.heartRate ?? body.heart_rate ?? body.bpm ?? 0),
    accelerometer: {
      x: Number.isFinite(accelX) ? accelX : 0,
      y: Number.isFinite(accelY) ? accelY : 0,
      z: Number.isFinite(accelZ) ? accelZ : 9.81,
      impactG: Number.isFinite(impactG) ? parseFloat(impactG.toFixed(2)) : 1.0,
    },
    gyroscope: {
      x: Number.isFinite(gyroX) ? gyroX : 0,
      y: Number.isFinite(gyroY) ? gyroY : 0,
      z: Number.isFinite(gyroZ) ? gyroZ : 0,
    },
    gps: {
      valid: isGpsFixed,
      fix: isGpsFixed,
      latitude: Number.isFinite(latNum) ? latNum : 21.3500,
      longitude: Number.isFinite(lngNum) ? lngNum : 74.8833,
      satellites: Number.isFinite(satellitesCount) ? satellitesCount : 0,
      speed: Number.isFinite(speedValue) ? speedValue : 0,
      hdop: Number(rawGps.hdop ?? body.telemetry?.gps?.hdop ?? 1.1),
      locationName: body.gps?.location_name ?? body.gps?.locationName ?? 'Live GPS Location',
    },
    timestamp: body.timestamp ? new Date(body.timestamp).toISOString() : new Date().toISOString(),
  };

  console.log(`[SensorController] 📡 Ingested Telemetry for [${normalizedPayload.deviceId}]:`);
  console.log(`   📊 Accel -> X: ${normalizedPayload.accelerometer.x.toFixed(2)}, Y: ${normalizedPayload.accelerometer.y.toFixed(2)}, Z: ${normalizedPayload.accelerometer.z.toFixed(2)} (Impact: ${normalizedPayload.accelerometer.impactG}G)`);
  console.log(`   🔄 Gyro  -> X: ${normalizedPayload.gyroscope.x.toFixed(2)}, Y: ${normalizedPayload.gyroscope.y.toFixed(2)}, Z: ${normalizedPayload.gyroscope.z.toFixed(2)}`);
  console.log(`   ❤️ HeartRate -> ${normalizedPayload.heartRate} bpm | Status: ${normalizedPayload.status}`);

  const result = await sensorService.ingestSensorData(normalizedPayload);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Sensor data ingested successfully',
    data: result.reading,
  });
});

/**
 * @desc    Get latest sensor reading for a device
 * @route   GET /api/sensors/latest/:deviceId
 * @access  Public / Client
 */
const getLatestSensorData = asyncHandler(async (req, res) => {
  const { deviceId } = req.params;

  if (!deviceId) {
    return sendError(res, {
      statusCode: 400,
      message: 'deviceId parameter is required',
    });
  }

  const latestReading = await sensorService.getLatestReading(deviceId);

  if (!latestReading) {
    return sendError(res, {
      statusCode: 404,
      message: `No sensor readings found for device ${deviceId}`,
    });
  }

  return sendSuccess(res, {
    statusCode: 200,
    data: latestReading,
  });
});

/**
 * @desc    Get sensor reading history for a device with pagination and date filters
 * @route   GET /api/sensors/history/:deviceId
 * @access  Public / Client
 */
const getSensorHistory = asyncHandler(async (req, res) => {
  const { deviceId } = req.params;
  const { startDate, endDate, limit, page } = req.query;

  if (!deviceId) {
    return sendError(res, {
      statusCode: 400,
      message: 'deviceId parameter is required',
    });
  }

  const result = await sensorService.getSensorHistory(deviceId, {
    startDate,
    endDate,
    limit,
    page,
  });

  return sendSuccess(res, {
    statusCode: 200,
    data: result.readings,
    meta: result.pagination,
  });
});

module.exports = {
  postSensorData,
  getLatestSensorData,
  getSensorHistory,
};