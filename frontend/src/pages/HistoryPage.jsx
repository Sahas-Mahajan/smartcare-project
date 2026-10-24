import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Filter,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import StatusBadge from '../components/common/StatusBadge';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import EmptyState from '../components/common/EmptyState';
import { sensorService } from '../services/sensorService';
import { useSocket } from '../context/SocketContext';

export default function HistoryPage() {
  const socketContext = useSocket();
  const deviceId = socketContext?.deviceId || 'SmartCare_C3_01';
  const latestReading = socketContext?.latestReading;
  const isConnected = socketContext?.isConnected;

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const itemsPerPage = 10;

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: currentPage,
        limit: itemsPerPage,
      };
      if (dateFrom) params.startDate = new Date(dateFrom).toISOString();
      if (dateTo) params.endDate = new Date(dateTo).toISOString();

      const res = await sensorService.getSensorHistory(deviceId, params);
      setReadings(res?.data || []);
      setTotalPages(res?.meta?.totalPages || 1);
      setTotalCount(res?.meta?.total || 0);
    } catch (err) {
      console.error('[History Page Error]', err);
      setError(err.message || 'Unable to load sensor history records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [currentPage]);

  // Real-time live update for history when on page 1 without active date filters
  useEffect(() => {
    if (!latestReading) return;
    if (currentPage === 1 && !dateFrom && !dateTo) {
      setReadings((prev) => {
        const exists = prev.some(
          (r) =>
            (r._id && latestReading._id && r._id === latestReading._id) ||
            (r.timestamp && latestReading.timestamp && r.timestamp === latestReading.timestamp)
        );
        if (exists) return prev;
        const updated = [latestReading, ...prev];
        return updated.slice(0, itemsPerPage);
      });
      setTotalCount((prev) => prev + 1);
    }
  }, [latestReading, currentPage, dateFrom, dateTo]);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchHistory();
  };

  const formatTimestamp = (ts) => {
    if (!ts) return '--';
    const d = new Date(ts);
    return isNaN(d.getTime()) ? ts : d.toLocaleString();
  };

  const formatCoordinates = (gps) => {
    if (!gps || gps.latitude == null || gps.longitude == null) return 'No Fix';
    return `${Number(gps.latitude).toFixed(4)} / ${Number(gps.longitude).toFixed(4)}`;
  };

  const calculateGForce = (row) => {
    if (!row) return null;
    if (row.accelerometer?.impactG != null) {
      return Number(row.accelerometer.impactG);
    }
    if (row.telemetry?.impact_g != null) {
      return Number(row.telemetry.impact_g);
    }
    if (row.accelerometer) {
      const x = row.accelerometer.x ?? 0;
      const y = row.accelerometer.y ?? 0;
      const z = row.accelerometer.z ?? 9.81;
      return Math.sqrt(x * x + y * y + z * z) / 9.81;
    }
    return null;
  };

  const formatGForce = (row) => {
    const gf = calculateGForce(row);
    if (gf === null || isNaN(gf)) return '--';
    return `${gf.toFixed(2)} G`;
  };

  const getRowStatus = (row) => {
    const gf = calculateGForce(row);
    const isFall = row.status === 'FALL_DETECTED' || (gf !== null && gf >= 1.4);
    if (isFall) {
      return { type: 'danger', text: 'Fall Detected' };
    }
    if (row.heartRate != null) {
      if (row.heartRate < 60) return { type: 'warning', text: 'Low HR' };
      if (row.heartRate > 100) return { type: 'warning', text: 'Elevated HR' };
    }
    return { type: 'success', text: 'Normal' };
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <Card>
        <form
          onSubmit={handleApplyFilter}
          className="flex flex-wrap items-end gap-4 text-xs"
        >
          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs font-medium text-[#18181B] mb-1.5">
              Date From
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#E4E4E7] rounded-lg text-xs text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9]"
            />
          </div>

          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs font-medium text-[#18181B] mb-1.5">
              Date To
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#E4E4E7] rounded-lg text-xs text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9]"
            />
          </div>

          <div>
            <Button type="submit" size="md">
              Apply Filter
            </Button>
          </div>
        </form>
      </Card>

      {/* Sensor Data History Table */}
      {loading ? (
        <LoadingState message="Loading sensor history records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchHistory} />
      ) : readings.length === 0 ? (
        <Card>
          <EmptyState
            title="No history records found"
            description={`No sensor readings found in MongoDB for device ${deviceId}.`}
          />
        </Card>
      ) : (
        <Card noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#FAF9FD] border-b border-[#E4E4E7] text-[#71717A] font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Heart Rate</th>
                  <th className="py-3 px-4">G-Force (Motion)</th>
                  <th className="py-3 px-4">GPS (Lat/Lng)</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {readings.map((row) => {
                  const status = getRowStatus(row);
                  return (
                    <tr
                      key={row._id || row.id || row.timestamp}
                      className="hover:bg-[#FAF8FF]/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-medium text-[#18181B]">
                        {formatTimestamp(row.timestamp)}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#6C2BD9]">
                        {row.heartRate != null ? `${row.heartRate} BPM` : '--'}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium text-[#18181B]">
                        {formatGForce(row)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#71717A]">
                        {formatCoordinates(row.gps)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <StatusBadge
                          type={status.type}
                          text={status.text}
                          variant="pill"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="p-4 border-t border-[#E4E4E7] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#71717A]">
            <span>
              Showing {(currentPage - 1) * itemsPerPage + 1}-
              {Math.min(currentPage * itemsPerPage, totalCount)} of {totalCount} entries
            </span>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-md border border-[#E4E4E7] hover:bg-[#F4F4F5] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-7 h-7 rounded-md text-xs font-medium transition-all ${
                    currentPage === pageNum
                      ? 'bg-[#6C2BD9] text-white font-semibold shadow-xs'
                      : 'hover:bg-[#F4F4F5] text-[#71717A]'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-md border border-[#E4E4E7] hover:bg-[#F4F4F5] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
