import React, { useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { heartRateTimeSeries } from '../../data/mockData';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function HeartRateChart({
  height = 200,
  showControls = true,
  currentBpm = null,
  status = 'Normal',
  timestamp = null,
  historyReadings = null, // array of { timestamp, heartRate }
}) {
  const [activeRange] = useState('Live');
  const ranges = ['Live'];

  // Prepare chart data from real backend history readings if provided
  let labels = [];
  let dataPoints = [];

  if (Array.isArray(historyReadings) && historyReadings.length > 0) {
    // Reverse so oldest is on the left, newest on the right
    const sorted = [...historyReadings].reverse();
    labels = sorted.map((r) => {
      const d = new Date(r.timestamp);
      return isNaN(d.getTime())
        ? 'Reading'
        : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    });
    dataPoints = sorted.map((r) => r.heartRate ?? 0);
  } else {
    // Fallback to range template
    const timeData = heartRateTimeSeries[activeRange] || heartRateTimeSeries.Live;
    labels = timeData.labels;
    dataPoints = timeData.data;
  }

  const chartData = {
    labels: labels.length > 0 ? labels : ['Current'],
    datasets: [
      {
        label: 'Heart Rate (BPM)',
        data: dataPoints.length > 0 ? dataPoints : [currentBpm || 75],
        borderColor: '#6C2BD9',
        backgroundColor: (context) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, 0, 0, 200);
          gradient.addColorStop(0, 'rgba(108, 43, 217, 0.18)');
          gradient.addColorStop(1, 'rgba(108, 43, 217, 0.00)');
          return gradient;
        },
        fill: true,
        tension: 0.35,
        borderWidth: 2.2,
        pointRadius: labels.length <= 1 ? 5 : 3,
        pointHoverRadius: 6,
        pointBackgroundColor: '#6C2BD9',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 1.5,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: '#18181B',
        titleFont: { family: 'Inter', size: 11, weight: 'bold' },
        bodyFont: { family: 'Inter', size: 12 },
        padding: 8,
        cornerRadius: 6,
        displayColors: false,
        callbacks: {
          label: (context) => `${context.parsed.y} BPM`,
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
          drawBorder: false,
        },
        ticks: {
          font: { family: 'Inter', size: 10 },
          color: '#A1A1AA',
          maxRotation: 0,
        },
      },
      y: {
        min: 40,
        max: 130,
        grid: {
          color: '#F4F4F5',
          drawBorder: false,
        },
        ticks: {
          stepSize: 20,
          font: { family: 'Inter', size: 10 },
          color: '#A1A1AA',
        },
      },
    },
  };

  const displayBpm = currentBpm !== null && currentBpm !== undefined ? currentBpm : '--';

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#18181B]">{displayBpm} BPM</span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
              {status}
            </span>
          </div>
          <p className="text-[11px] text-[#71717A] mt-0.5">
            PulseSensor Optical PPG Signal {timestamp ? `• ${timestamp}` : ''}
          </p>
        </div>

        {showControls && (
          <div className="flex items-center bg-[#F4F4F5] p-0.5 rounded-lg text-xs font-medium">
            <span className="bg-white text-[#6C2BD9] font-semibold shadow-xs px-2.5 py-1 rounded-md">
              Live
            </span>
          </div>
        )}
      </div>

      <div style={{ height: `${height}px` }} className="w-full">
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
}
