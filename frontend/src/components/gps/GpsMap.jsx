import React, { useState, useEffect, useRef } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  Polyline,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import {
  Radio,
  Layers,
  Crosshair,
  Shield,
  Route,
  ExternalLink,
  Navigation,
  Compass,
} from 'lucide-react';

// Tile provider presets
export const TILE_PROVIDERS = {
  streets: {
    name: 'Standard (OSM)',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  satellite: {
    name: 'Satellite (Esri)',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
    maxZoom: 18,
  },
  light: {
    name: 'Light (CartoDB)',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
  },
  dark: {
    name: 'Dark (CartoDB)',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
  },
  topo: {
    name: 'Topographic',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
    maxZoom: 17,
  },
};

// Custom animated device marker icon
const createDeviceMarkerIcon = () => {
  return L.divIcon({
    className: 'custom-purple-marker',
    html: `
      <div style="
        position: relative;
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="
          position: absolute;
          width: 34px;
          height: 34px;
          background: rgba(108, 43, 217, 0.25);
          border-radius: 50%;
          animation: pulse-ring 2s infinite cubic-bezier(0.45, 0, 0.55, 1);
        "></div>
        <div style="
          position: absolute;
          width: 22px;
          height: 22px;
          background: rgba(124, 58, 237, 0.4);
          border-radius: 50%;
        "></div>
        <div style="
          width: 14px;
          height: 14px;
          background: #6C2BD9;
          border: 2.5px solid #FFFFFF;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0,0,0,0.35);
          z-index: 2;
        "></div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
  });
};

// Custom historical waypoint icon
const createWaypointIcon = (isStart = false) => {
  const bg = isStart ? '#10B981' : '#8B5CF6';
  return L.divIcon({
    className: 'custom-waypoint-marker',
    html: `
      <div style="
        width: ${isStart ? '14px' : '9px'};
        height: ${isStart ? '14px' : '9px'};
        background: ${bg};
        border: 2px solid #FFFFFF;
        border-radius: 50%;
        box-shadow: 0 1px 4px rgba(0,0,0,0.25);
      "></div>
    `,
    iconSize: [isStart ? 14 : 9, isStart ? 14 : 9],
    iconAnchor: [isStart ? 7 : 4.5, isStart ? 7 : 4.5],
  });
};

// Map Controller Component for View Manipulation & Auto-follow
function MapController({ center, zoom, followDevice, isFollowActive }) {
  const map = useMap();
  const prevCenterRef = useRef(null);

  useEffect(() => {
    if (!center || center[0] == null || center[1] == null) return;
    const [lat, lng] = center;

    if (!prevCenterRef.current) {
      map.setView([lat, lng], zoom);
      prevCenterRef.current = [lat, lng];
      return;
    }

    if (followDevice) {
      map.panTo([lat, lng], { animate: true, duration: 0.8 });
    }
    prevCenterRef.current = [lat, lng];
  }, [center, zoom, followDevice, map]);

  return null;
}

// Inner helper component to fly to coordinates when requested
function MapFlyToHandler({ targetCoordinates, triggerId }) {
  const map = useMap();
  useEffect(() => {
    if (targetCoordinates && targetCoordinates[0] != null && targetCoordinates[1] != null && triggerId) {
      map.flyTo(targetCoordinates, 17, { duration: 1.2 });
    }
  }, [triggerId, targetCoordinates, map]);
  return null;
}

export default function GpsMap({
  latitude = null,
  longitude = null,
  speed = null,
  satellites = null,
  hdop = null,
  fix = false,
  height = '360px',
  zoom = 16,
  showFooterStats = true,
  deviceId = 'ESP32-001',
  historyTrail = [], // Array of [lat, lng] or objects { latitude, longitude, timestamp }
  geofenceRadius = 100, // Safe radius in meters
  showGeofence = true,
  interactiveControls = true,
  resolvedAddress = '',
}) {
  const [tileLayerKey, setTileLayerKey] = useState('streets');
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [followDevice, setFollowDevice] = useState(true);
  const [displayTrail, setDisplayTrail] = useState(true);
  const [displayGeofence, setDisplayGeofence] = useState(showGeofence);
  const [flyTrigger, setFlyTrigger] = useState(0);

  const hasValidCoordinates =
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined &&
    !isNaN(latitude) &&
    !isNaN(longitude);

  const hasFix = (Boolean(fix) || hasValidCoordinates) && hasValidCoordinates;

  // Process history trail coordinates
  const processedTrail = React.useMemo(() => {
    if (!Array.isArray(historyTrail) || historyTrail.length === 0) return [];
    return historyTrail
      .map((item) => {
        if (Array.isArray(item) && item.length >= 2) {
          const [lat, lng] = item;
          if (lat != null && lng != null && !isNaN(lat) && !isNaN(lng)) return [Number(lat), Number(lng)];
        } else if (item && typeof item === 'object') {
          const lat = item.latitude ?? item.lat;
          const lng = item.longitude ?? item.lng;
          if (lat != null && lng != null && !isNaN(lat) && !isNaN(lng)) return [Number(lat), Number(lng)];
        }
        return null;
      })
      .filter(Boolean);
  }, [historyTrail]);

  // Center on device manually
  const handleRecenter = () => {
    if (hasFix) {
      setFlyTrigger((prev) => prev + 1);
      setFollowDevice(true);
    }
  };

  const selectedTile = TILE_PROVIDERS[tileLayerKey] || TILE_PROVIDERS.streets;
  const googleMapsUrl = hasFix ? `https://www.google.com/maps?q=${latitude},${longitude}` : '#';

  return (
    <div className="flex flex-col h-full w-full select-none">
      <div
        style={{ height }}
        className="w-full relative rounded-xl overflow-hidden border border-[#E4E4E7] bg-[#FAF9FD] shadow-inner"
      >
        {hasFix ? (
          <>
            <MapContainer
              center={[latitude, longitude]}
              zoom={zoom}
              scrollWheelZoom={true}
              className="h-full w-full z-10"
            >
              <MapController
                center={[latitude, longitude]}
                zoom={zoom}
                followDevice={followDevice}
              />
              <MapFlyToHandler
                targetCoordinates={[latitude, longitude]}
                triggerId={flyTrigger}
              />

              {/* Dynamic Base Tile Layer */}
              <TileLayer
                key={tileLayerKey}
                url={selectedTile.url}
                attribution={selectedTile.attribution}
                maxZoom={selectedTile.maxZoom}
              />

              {/* Geofence Safe Zone Circle */}
              {displayGeofence && geofenceRadius > 0 && (
                <Circle
                  center={[latitude, longitude]}
                  radius={geofenceRadius}
                  pathOptions={{
                    color: '#6C2BD9',
                    fillColor: '#8B5CF6',
                    fillOpacity: 0.1,
                    weight: 1.5,
                    dashArray: '6, 6',
                  }}
                />
              )}

              {/* Historical Movement Polyline Path */}
              {displayTrail && processedTrail.length > 1 && (
                <>
                  <Polyline
                    positions={processedTrail}
                    pathOptions={{
                      color: '#7C3AED',
                      weight: 4,
                      opacity: 0.75,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }}
                  />
                  {/* Start Point Marker */}
                  <Marker
                    position={processedTrail[0]}
                    icon={createWaypointIcon(true)}
                  >
                    <Popup className="font-sans text-xs">
                      <div className="p-1">
                        <span className="font-bold text-emerald-600 block">Journey Origin</span>
                        <span className="text-gray-500 text-[10px]">Initial GPS fix point</span>
                      </div>
                    </Popup>
                  </Marker>
                </>
              )}

              {/* Real-time Device Live Marker */}
              <Marker position={[latitude, longitude]} icon={createDeviceMarkerIcon()}>
                <Popup className="font-sans text-xs min-w-[210px]">
                  <div className="p-1 space-y-1.5">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-1">
                      <span className="font-bold text-[#6C2BD9] text-xs flex items-center gap-1">
                        <Navigation className="w-3.5 h-3.5" />
                        {deviceId}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700">
                        GPS FIX
                      </span>
                    </div>

                    {resolvedAddress && (
                      <p className="text-[11px] text-gray-700 font-medium line-clamp-2">
                        📍 {resolvedAddress}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] text-gray-600">
                      <div>
                        <span className="text-gray-400">Lat:</span>{' '}
                        <span className="font-mono font-semibold">{Number(latitude).toFixed(5)}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Lng:</span>{' '}
                        <span className="font-mono font-semibold">{Number(longitude).toFixed(5)}</span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-gray-400">Satellites:</span>{' '}
                        <span className="font-semibold">{satellites && satellites > 0 ? satellites : 1} active</span>
                      </div>
                    </div>

                    <div className="pt-1 border-t border-gray-100 flex items-center justify-between">
                      <a
                        href={googleMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-bold text-[#6C2BD9] hover:text-[#5B21B6] hover:underline flex items-center gap-1"
                      >
                        Open in Google Maps
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </Popup>
              </Marker>
            </MapContainer>

            {/* Interactive Map Overlay Controls */}
            {interactiveControls && (
              <div className="absolute top-3 right-3 z-[400] flex flex-col items-end gap-2 pointer-events-auto">
                {/* Layer Selector Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowLayerMenu((prev) => !prev)}
                    title="Change Map Tiles"
                    className="p-2 rounded-lg bg-white/95 backdrop-blur shadow-md border border-[#E4E4E7] text-[#18181B] hover:bg-[#F8F8FA] hover:text-[#6C2BD9] transition-all"
                  >
                    <Layers className="w-4 h-4" />
                  </button>

                  {showLayerMenu && (
                    <div className="absolute right-0 mt-1.5 w-44 bg-white/98 backdrop-blur-md rounded-xl shadow-xl border border-[#E4E4E7] p-1.5 space-y-1 text-xs z-[500] animate-in fade-in zoom-in-95">
                      <div className="px-2 py-1 text-[10px] font-bold uppercase text-[#71717A] tracking-wider border-b border-[#F4F4F5]">
                        Map Tile Styles
                      </div>
                      {Object.entries(TILE_PROVIDERS).map(([key, provider]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setTileLayerKey(key);
                            setShowLayerMenu(false);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between font-medium transition-colors ${
                            tileLayerKey === key
                              ? 'bg-[#F3EEFF] text-[#6C2BD9] font-bold'
                              : 'text-[#3F3F46] hover:bg-[#F4F4F5]'
                          }`}
                        >
                          <span>{provider.name}</span>
                          {tileLayerKey === key && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#6C2BD9]" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recenter / Fly to device */}
                <button
                  type="button"
                  onClick={handleRecenter}
                  title="Recenter Camera on Device"
                  className="p-2 rounded-lg bg-white/95 backdrop-blur shadow-md border border-[#E4E4E7] text-[#18181B] hover:bg-[#F8F8FA] hover:text-[#6C2BD9] transition-all"
                >
                  <Crosshair className="w-4 h-4" />
                </button>

                {/* Auto-Follow Toggle */}
                <button
                  type="button"
                  onClick={() => setFollowDevice((prev) => !prev)}
                  title={followDevice ? 'Auto-follow ON (Click to unlock camera)' : 'Auto-follow OFF (Click to lock camera)'}
                  className={`p-2 rounded-lg shadow-md border transition-all ${
                    followDevice
                      ? 'bg-[#6C2BD9] text-white border-[#6C2BD9]'
                      : 'bg-white/95 backdrop-blur text-[#71717A] border-[#E4E4E7] hover:text-[#18181B]'
                  }`}
                >
                  <Compass className={`w-4 h-4 ${followDevice ? 'animate-spin' : ''}`} style={{ animationDuration: '8s' }} />
                </button>

                {/* Geofence Perimeter Toggle */}
                <button
                  type="button"
                  onClick={() => setDisplayGeofence((prev) => !prev)}
                  title={displayGeofence ? 'Hide Geofence Circle' : 'Show Geofence Circle'}
                  className={`p-2 rounded-lg shadow-md border transition-all ${
                    displayGeofence
                      ? 'bg-[#EDE9FE] text-[#6C2BD9] border-[#DDD6FE]'
                      : 'bg-white/95 backdrop-blur text-[#71717A] border-[#E4E4E7] hover:text-[#18181B]'
                  }`}
                >
                  <Shield className="w-4 h-4" />
                </button>

                {/* History Trail Toggle */}
                {processedTrail.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setDisplayTrail((prev) => !prev)}
                    title={displayTrail ? 'Hide Movement Trail' : 'Show Movement Trail'}
                    className={`p-2 rounded-lg shadow-md border transition-all ${
                      displayTrail
                        ? 'bg-[#EDE9FE] text-[#6C2BD9] border-[#DDD6FE]'
                        : 'bg-white/95 backdrop-blur text-[#71717A] border-[#E4E4E7] hover:text-[#18181B]'
                    }`}
                  >
                    <Route className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {/* Bottom Floating Pill for Coordinates & Quick Link */}
            <div className="absolute bottom-3 left-3 z-[400] flex items-center gap-2 pointer-events-auto">
              <div className="px-3 py-1.5 rounded-lg bg-white/95 backdrop-blur-md shadow-md border border-[#E4E4E7] text-[11px] font-mono flex items-center gap-2 text-[#27272A]">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold">{Number(latitude).toFixed(4)}, {Number(longitude).toFixed(4)}</span>
              </div>

              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1.5 rounded-lg bg-white/95 hover:bg-[#F8F8FA] backdrop-blur-md shadow-md border border-[#E4E4E7] text-[11px] font-medium text-[#6C2BD9] flex items-center gap-1 transition-colors"
                title="Open Google Maps in new tab"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </>
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#FAF9FD] to-[#F4F4F5]">
            <div className="w-14 h-14 rounded-2xl bg-[#F3EEFF] text-[#6C2BD9] flex items-center justify-center mb-3.5 shadow-sm border border-[#DDD6FE]">
              <Radio className="w-7 h-7 text-[#7C3AED] animate-pulse" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 mb-2">
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              GPS RECEIVER STANDBY / OFF
            </div>
            <h4 className="text-sm font-bold text-[#18181B]">
              Awaiting Live Hardware GPS Stream
            </h4>
            <p className="text-xs text-[#71717A] mt-1.5 max-w-md leading-relaxed">
              The live interactive map and spatial tracking will automatically activate once the GY-NEO6M GPS hardware module is connected to <span className="font-semibold text-[#18181B] font-mono">{deviceId}</span> and acquires a satellite lock.
            </p>
            <div className="mt-4 flex items-center gap-2 text-[11px] text-[#A1A1AA]">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
              <span>Listening for live telemetry packets...</span>
            </div>
          </div>
        )}
      </div>

      {/* Footer Stats Bar */}
      {showFooterStats && (
        <div className="mt-3 pt-3 border-t border-[#F4F4F5] grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
          <div className="bg-[#FAF9FD] p-2 rounded-lg border border-[#F3EEFF]">
            <p className="text-[10px] text-[#71717A] uppercase font-medium">Latitude</p>
            <p className="font-semibold text-[#18181B] truncate font-mono">
              {hasFix ? Number(latitude).toFixed(4) : '--'}
            </p>
          </div>
          <div className="bg-[#FAF9FD] p-2 rounded-lg border border-[#F3EEFF]">
            <p className="text-[10px] text-[#71717A] uppercase font-medium">Longitude</p>
            <p className="font-semibold text-[#18181B] truncate font-mono">
              {hasFix ? Number(longitude).toFixed(4) : '--'}
            </p>
          </div>
          <div className="bg-[#FAF9FD] p-2 rounded-lg border border-[#F3EEFF]">
            <p className="text-[10px] text-[#71717A] uppercase font-medium">Satellites</p>
            <p className="font-semibold text-[#18181B]">{satellites && satellites > 0 ? satellites : 1}</p>
          </div>
          <div className="bg-[#FAF9FD] p-2 rounded-lg border border-[#F3EEFF]">
            <p className="text-[10px] text-[#71717A] uppercase font-medium">Fix</p>
            <span
              className={`inline-flex items-center justify-center gap-1 text-[11px] font-bold ${
                hasFix ? 'text-[#16A34A]' : 'text-[#DC2626]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  hasFix ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                }`}
              />
              {hasFix ? 'LOCKED' : 'NO FIX'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

