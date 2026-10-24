import React, { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import Card from '../components/common/Card';
import EmptyState from '../components/common/EmptyState';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import AlertCard from '../components/alerts/AlertCard';
import { alertService } from '../services/alertService';
import { useSocket } from '../context/SocketContext';

export default function AlertsPage() {
  const { deviceId, recentAlerts } = useSocket();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAlerts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await alertService.getAlertsByDevice(deviceId);
      setAlerts(res?.data || []);
    } catch (err) {
      console.error('[Alerts Error]', err);
      setError(err.message || 'Unable to load alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [deviceId]);

  // Sync real-time alerts when received via Socket.io
  useEffect(() => {
    if (recentAlerts && recentAlerts.length > 0) {
      setAlerts((prev) => {
        const existingIds = new Set(prev.map((a) => a._id || a.id));
        const newOnes = recentAlerts.filter((a) => !existingIds.has(a._id || a.id));
        return [...newOnes, ...prev];
      });
    }
  }, [recentAlerts]);

  const handleMarkAsRead = async (id) => {
    setAlerts(
      alerts.map((a) => (a._id === id || a.id === id ? { ...a, read: true } : a))
    );
    try {
      await alertService.markAlertRead(id);
    } catch (err) {
      console.warn('[Mark Alert Read Error]', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Alerts List */}
      {loading ? (
        <LoadingState message="Fetching system alerts..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchAlerts} />
      ) : (
        <div className="space-y-3">
          {alerts.length === 0 ? (
            <Card>
              <EmptyState
                icon={Bell}
                title="No active alerts"
                description="All systems are operating normally with no active warnings."
              />
            </Card>
          ) : (
            alerts.map((alert) => (
              <AlertCard
                key={alert._id || alert.id}
                alert={alert}
                onMarkAsRead={handleMarkAsRead}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
