import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  User,
  Bell,
  HardDrive,
  Save,
  CheckCircle2,
  AlertCircle,
  Radio,
  Check,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { sensorService } from '../services/sensorService';
import {
  notificationPreferences,
} from '../data/mockData';

export default function SettingsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, updateProfile, deleteProfile } = useAuth();
  const { deviceId, latestReading, lastPacketTime, deviceStatus } = useSocket();
  const [activeTab, setActiveTab] = useState(() => location.state?.tab || 'Profile');
  const [profile, setProfile] = useState({
    name: user?.name || 'Caregiver User',
    email: user?.email || 'caregiver@smartcare.io',
    role: user?.role || 'caregiver',
  });
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('smartcare_notifications_prefs');
      return saved ? JSON.parse(saved) : notificationPreferences;
    } catch {
      return notificationPreferences;
    }
  });
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [latestTelemetry, setLatestTelemetry] = useState(null);

  // Switch tab if location state changes
  React.useEffect(() => {
    if (location.state?.tab) {
      setActiveTab(location.state.tab);
    }
  }, [location.state]);

  // Fetch persisted latest sensor reading if socket hasn't received packet yet
  React.useEffect(() => {
    let isMounted = true;
    const loadLatestTelemetry = async () => {
      try {
        const res = await sensorService.getLatestSensorData(deviceId);
        if (isMounted && res?.data) {
          setLatestTelemetry(res.data);
        }
      } catch (err) {
        console.warn('[SettingsPage] Fetch latest sensor warning:', err.message);
      }
    };
    loadLatestTelemetry();
    return () => {
      isMounted = false;
    };
  }, [deviceId]);

  // Check if device is actually online and transmitting fresh data
  const isDeviceOnline =
    deviceStatus === 'ONLINE' ||
    (latestReading?.timestamp &&
      Date.now() - new Date(latestReading.timestamp).getTime() < 60000);

  // Active reading only if device is currently online
  const activeReading = isDeviceOnline ? (latestReading || latestTelemetry) : null;
  const lastSeenReading = latestReading || latestTelemetry;

  // Sensor connectivity checks - only connected when hardware is online and transmitting data
  const isMpuConnected = Boolean(
    isDeviceOnline &&
      activeReading?.accelerometer &&
      (activeReading.accelerometer.x !== undefined ||
        activeReading.accelerometer.y !== undefined ||
        activeReading.accelerometer.z !== undefined ||
        typeof activeReading.accelerometer === 'object')
  );

  const isPulseConnected = Boolean(
    isDeviceOnline &&
      activeReading?.heartRate !== undefined &&
      activeReading?.heartRate !== null &&
      activeReading.heartRate > 0
  );

  const isGpsConnected = Boolean(
    isDeviceOnline &&
      (activeReading?.gps?.fix ||
        (activeReading?.gps?.latitude && activeReading?.gps?.longitude) ||
        (activeReading?.gps?.satellites !== undefined && activeReading.gps.satellites > 0))
  );

  const allSensorsConnected = isDeviceOnline && isMpuConnected && isPulseConnected && isGpsConnected;
  const anySensorConnected = isDeviceOnline && (isMpuConnected || isPulseConnected || isGpsConnected);

  // Sync profile when user updates
  React.useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        email: user.email || '',
        role: user.role || 'caregiver',
      });
    }
  }, [user]);

  const tabs = [
    { name: 'Profile', icon: User },
    { name: 'Notifications', icon: Bell },
    { name: 'Device', icon: HardDrive },
  ];

  const handleToggleNotification = (key) => {
    setNotifications((prev) => {
      const updated = {
        ...prev,
        [key]: !prev[key],
      };
      try {
        localStorage.setItem('smartcare_notifications_prefs', JSON.stringify(updated));
      } catch (err) {
        console.warn('[SettingsPage] Save notification prefs error:', err);
      }
      return updated;
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    try {
      if (activeTab === 'Profile') {
        await updateProfile({ name: profile.name });
      } else if (activeTab === 'Notifications') {
        localStorage.setItem('smartcare_notifications_prefs', JSON.stringify(notifications));
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setSaveError(err.message || 'Failed to save changes');
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteProfile();
      navigate('/register', {
        replace: true,
        state: {
          successMessage: 'Your profile has been deleted successfully.',
        },
      });
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete account. Please try again.');
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E4E4E7] pb-2 overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.name;
          return (
            <button
              key={tab.name}
              onClick={() => setActiveTab(tab.name)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-[#F3EEFF] text-[#6C2BD9] border-b-2 border-[#6C2BD9]'
                  : 'text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* Profile Tab */}
      {activeTab === 'Profile' && (
        <div className="max-w-2xl space-y-6">
          <Card title="Caregiver Profile" subtitle="Manage your account credentials">
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              {saveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-semibold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Profile updated successfully!</span>
                </div>
              )}
              {saveError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-semibold text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span>{saveError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#18181B] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profile.name}
                  onChange={(e) =>
                    setProfile({ ...profile, name: e.target.value })
                  }
                  className="w-full px-3.5 py-2 bg-white border border-[#E4E4E7] rounded-lg text-xs font-medium text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#18181B]">
                    Email Address
                  </label>
                  <span className="text-[10px] text-[#71717A] italic">Read-only</span>
                </div>
                <input
                  type="email"
                  disabled
                  value={profile.email}
                  className="w-full px-3.5 py-2 bg-[#F8F8FA] border border-[#E4E4E7] rounded-lg text-xs font-medium text-[#71717A] cursor-not-allowed"
                />
                <p className="text-[11px] text-[#A1A1AA] mt-1">
                  Email address cannot be changed as it is used for alert delivery and sign-in.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#18181B] mb-1">
                  Role
                </label>
                <input
                  type="text"
                  disabled
                  value="Caregiver"
                  className="w-full px-3.5 py-2 bg-[#F8F8FA] border border-[#E4E4E7] rounded-lg text-xs font-medium text-[#71717A] cursor-not-allowed"
                />
              </div>

              <div className="pt-2">
                <Button type="submit" size="md">
                  Save Changes
                </Button>
              </div>
            </form>
          </Card>

          {/* Danger Zone: Delete Profile Card */}
          <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-[#991B1B] flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-rose-600" />
                  Delete Profile
                </h3>
                <p className="text-xs text-[#71717A] mt-1">
                  Permanently delete your profile and caregiver account. This action cannot be undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all flex items-center justify-center gap-1.5 flex-shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'Notifications' && (
        <div className="max-w-2xl">
          <Card title="Notification Settings" subtitle="Configure system notification channels">
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-[#F4F4F5]">
                <div>
                  <p className="font-semibold text-[#18181B]">Sound Alerts</p>
                  <p className="text-[#71717A] text-[11px]">Play audio alert on fall detection</p>
                </div>
                <input type="checkbox" defaultChecked className="w-4 h-4 text-[#6C2BD9] rounded" />
              </div>

              <div className="flex items-center justify-between py-2 border-b border-[#F4F4F5]">
                <div>
                  <p className="font-semibold text-[#18181B]">Email Notifications</p>
                  <p className="text-[#71717A] text-[11px]">Send incident summary to caregiver email</p>
                </div>
                <input type="checkbox" defaultChecked className="w-4 h-4 text-[#6C2BD9] rounded" />
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Device Tab */}
      {activeTab === 'Device' && (
        <div className="max-w-2xl space-y-6">
          <Card title="Connected Hardware Node" subtitle="ESP32 Wearable Telemetry Unit">
            <div className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-[#F4F4F5]">
                <span className="text-[#71717A] font-medium">Device Identifier</span>
                <span className="font-semibold font-mono text-[#18181B] bg-[#FAF9FD] px-2 py-0.5 rounded border border-[#F3EEFF]">
                  {deviceId || 'ESP32-001'}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-[#F4F4F5]">
                <span className="text-[#71717A] font-medium">Operating Status</span>
                {allSensorsConnected ? (
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#16A34A] bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                    Online (All Sensors Connected)
                  </span>
                ) : anySensorConnected ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Partial Online (Some Sensors Offline)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded border border-rose-200">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Offline (No Sensors Connected)
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-[#F4F4F5]">
                <span className="text-[#71717A] font-medium">Last Transmission</span>
                <span className="text-[#18181B] font-medium">
                  {lastSeenReading?.timestamp
                    ? new Date(lastSeenReading.timestamp).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })
                    : 'No telemetry packets received yet'}
                </span>
              </div>

              <div className="pt-2">
                <p className="text-[11px] font-semibold text-[#71717A] uppercase tracking-wider mb-2">
                  Sensor Diagnostics
                </p>
                <div className="space-y-2">
                  {/* MPU6050 Motion & Gyro */}
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#FAF9FD] border border-[#F3EEFF]">
                    <div>
                      <span className="font-semibold text-[#18181B] block">MPU6050 (Motion & Gyro)</span>
                      <span className="text-[10px] text-[#71717A]">3-Axis Accelerometer & Gyroscope</span>
                    </div>
                    {isMpuConnected ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Connected & Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                        Disconnected
                      </span>
                    )}
                  </div>

                  {/* PulseSensor Heart Rate */}
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#FAF9FD] border border-[#F3EEFF]">
                    <div>
                      <span className="font-semibold text-[#18181B] block">PulseSensor (Heart Rate)</span>
                      <span className="text-[10px] text-[#71717A]">Optical PPG Heart Rate Monitor</span>
                    </div>
                    {isPulseConnected ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Connected ({activeReading?.heartRate} BPM)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                        Disconnected
                      </span>
                    )}
                  </div>

                  {/* GY-NEO6M GPS Module */}
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#FAF9FD] border border-[#F3EEFF]">
                    <div>
                      <span className="font-semibold text-[#18181B] block">GY-NEO6M (GPS Module)</span>
                      <span className="text-[10px] text-[#71717A]">Satellite Geolocation Receiver</span>
                    </div>
                    {isGpsConnected ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {activeReading?.gps?.fix
                          ? `GPS Fix Acquired (${activeReading.gps.satellites || 0} Sats)`
                          : `GPS Connected (${activeReading?.gps?.latitude ? `${activeReading.gps.latitude.toFixed(2)}, ${activeReading.gps.longitude.toFixed(2)}` : 'Active'})`}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                        Disconnected
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Delete Profile Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-100 space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#18181B]">
                  Are you sure you want to delete your profile?
                </h3>
                <p className="text-xs text-[#71717A] leading-relaxed">
                  This will permanently delete your account (<strong className="text-[#18181B]">{profile.email}</strong>) and remove your access to SmartCare. You will be redirected to the registration page.
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F4F4F5]">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteError('');
                }}
                className="px-4 py-2 rounded-lg border border-[#E4E4E7] text-xs font-semibold text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B] transition-all disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteAccount}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? (
                  <span>Deleting...</span>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete Profile</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
