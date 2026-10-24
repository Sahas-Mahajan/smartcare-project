import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldAlert,
  MapPin,
  History,
  Bell,
  Settings,
  LogOut,
  HeartPulse,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ onCloseMobile }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Fall Detection', path: '/fall-detection', icon: ShieldAlert },
    { name: 'GPS Tracking', path: '/gps-tracking', icon: MapPin },
    { name: 'History', path: '/history', icon: History },
    { name: 'Alerts', path: '/alerts', icon: Bell },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Compute Initials
  const getInitials = (name) => {
    if (!name) return 'SC';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const displayName = user?.name || 'Caregiver User';

  return (
    <aside className="w-64 bg-white border-r border-[#E4E4E7] flex flex-col justify-between h-full select-none">
      {/* Top Branding */}
      <div>
        <div className="h-16 flex items-center px-6 border-b border-[#F1F1F4] gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#6C2BD9] text-white flex items-center justify-center shadow-sm">
            <HeartPulse className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-[#18181B] flex items-center">
              Smart<span className="text-[#6C2BD9]">Care</span>
            </span>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="p-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#F3EEFF] text-[#6C2BD9] font-semibold shadow-none'
                      : 'text-[#71717A] hover:bg-[#F8F8FA] hover:text-[#18181B]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive ? 'text-[#6C2BD9] stroke-[2.2]' : 'text-[#71717A] stroke-[1.8]'
                      }`}
                    />
                    <span>{item.name}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Profile & Logout */}
      <div className="p-4 border-t border-[#F1F1F4]">
        <div
          onClick={() => navigate('/settings', { state: { tab: 'Profile' } })}
          className="flex items-center gap-3 p-2 rounded-lg bg-[#FAF9FD] border border-[#F3EEFF] mb-2 cursor-pointer hover:bg-[#F3EEFF] transition-colors"
          title="View Profile Settings"
        >
          <div className="w-9 h-9 rounded-full bg-[#6C2BD9] text-white font-semibold text-xs flex items-center justify-center">
            {getInitials(displayName)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#18181B] truncate">
              {displayName}
            </p>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border text-purple-700 bg-purple-50 border-purple-200">
                Caregiver
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#71717A] hover:text-[#DC2626] hover:bg-[#FEE2E2]/40 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
