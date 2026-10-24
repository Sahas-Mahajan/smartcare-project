import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  CheckCircle2,
  HardDrive,
  User,
  Radio,
} from 'lucide-react';
import { activeDevice } from '../../data/mockData';
import { useSocket } from '../../context/SocketContext';

export default function Header({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [deviceDropdownOpen, setDeviceDropdownOpen] = useState(false);
  const { isConnected, deviceId, deviceStatus } = useSocket();

  // Derive title & subtitle from active path
  const getHeaderInfo = () => {
    switch (location.pathname) {
      case '/':
      case '/dashboard':
        return {
          title: 'Dashboard',
          subtitle: 'Real-time health and location monitoring',
        };
      case '/fall-detection':
        return {
          title: 'Fall Detection',
          subtitle: 'Monitor fall events and detection status',
        };
      case '/gps-tracking':
        return {
          title: 'GPS Tracking',
          subtitle: 'Live location and movement',
        };
      case '/history':
        return {
          title: 'Sensor History',
          subtitle: 'View historical data and trends',
        };
      case '/alerts':
        return {
          title: 'Alerts',
          subtitle: 'View and manage system alerts',
        };
      case '/settings':
        return {
          title: 'Settings',
          subtitle: 'Configure system and alert preferences',
        };
      default:
        return {
          title: 'SmartCare',
          subtitle: 'IoT Health and Fall Monitoring',
        };
    }
  };

  const { title, subtitle } = getHeaderInfo();

  return (
    <header className="h-16 bg-white border-b border-[#E4E4E7] px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left: Mobile Toggle & Page Titles */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-1.5 rounded-lg text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base font-semibold text-[#18181B] leading-tight">
            {title}
          </h1>
          <p className="text-xs text-[#71717A] hidden sm:block">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Right: Live WS Status, Device Selector, Alerts, User Avatar */}
      <div className="flex items-center gap-3">
        {/* Real-Time WebSocket Streaming Indicator */}
        <div
          className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide border transition-all ${
            isConnected
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
          }`}
          title={isConnected ? 'WebSocket stream active - 0ms latency' : 'Reconnecting to stream...'}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'
            }`}
          />
          <Radio className="w-3 h-3" />
          <span>{isConnected ? 'LIVE WS' : 'CONNECTING'}</span>
        </div>

        {/* Device Selector Pill */}
        <div className="relative">
          <button
            onClick={() => setDeviceDropdownOpen(!deviceDropdownOpen)}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F8F8FA] text-xs font-medium text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors"
          >
            <HardDrive className="w-3.5 h-3.5 text-[#6C2BD9]" />
            <span className="font-semibold">{deviceId || 'SmartCare_C3_01'}</span>
            {deviceStatus === 'ONLINE' ? (
              <div className="flex items-center gap-1 text-[#16A34A] text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse" />
                <span>Online</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-amber-600 text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span>Offline</span>
              </div>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-[#71717A]" />
          </button>

          {deviceDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-[#E4E4E7] shadow-dropdown py-2 z-50">
              <div className="px-3 py-1.5 border-b border-[#F4F4F5]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                  Connected Devices
                </p>
              </div>
              <div className="p-1.5">
                <button
                  onClick={() => setDeviceDropdownOpen(false)}
                  className="w-full flex items-center justify-between p-2 rounded-lg bg-[#F3EEFF] text-xs font-medium text-[#6C2BD9] text-left"
                >
                  <div>
                    <p className="font-semibold">{deviceId || activeDevice.id}</p>
                    <p className="text-[10px] text-[#71717A]">
                      {activeDevice.name}
                    </p>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-[#6C2BD9]" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Profile Avatar */}
        <button
          onClick={() => navigate('/settings', { state: { tab: 'Profile' } })}
          className="flex items-center justify-center w-8 h-8 rounded-full bg-[#F3EEFF] text-[#6C2BD9] border border-[#DDD6FE] hover:ring-2 hover:ring-[#6C2BD9]/30 transition-all cursor-pointer"
          title="User Profile"
        >
          <User className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}

