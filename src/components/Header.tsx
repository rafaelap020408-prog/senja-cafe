import React from 'react';
import { LogOut, Menu as MenuIcon, X, Shield, User, MonitorSmartphone } from 'lucide-react';
import { UserRole, Account } from '../types/index.ts';

interface HeaderProps {
  currentRole: UserRole;
  currentUser: Account | null;
  onLogout: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  sameAccountDeviceCount?: number;
  onOpenConnectedDevices?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  currentUser,
  onLogout,
  mobileMenuOpen,
  setMobileMenuOpen,
  sameAccountDeviceCount = 1,
  onOpenConnectedDevices,
}) => {
  // Badge styling according to Blueprint specs
  const getRoleBadgeClasses = (role: UserRole) => {
    switch (role) {
      case 'Owner':
        return 'bg-[#8B5E3C] text-white border border-[#A6754D]';
      case 'Kasir':
        return 'bg-[#D97706] text-white border border-[#B45309]';
      case 'Dapur':
        return 'bg-[#2E7D32] text-white border border-[#1B5E20]';
      default:
        return 'bg-stone-700 text-white';
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#2B1D14] text-white shadow-md border-b border-[#3E2B1F]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Tablet/Mobile hamburger & Logo */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-stone-300 hover:text-white hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5E3C] shrink-0 cursor-pointer"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden bg-[#2B1D14] ring-1 ring-[#D8CFC4]/50 relative shrink-0 shadow-sm">
              <img
                src="/assets/aistudio/logo-senja-cafe_d421ecb6.png"
                alt="Logo Senja Cafe"
                referrerPolicy="no-referrer"
                className="w-[112px] sm:w-[138px] max-w-none h-auto absolute left-1/2 -translate-x-1/2 -top-[5px] sm:-top-[7px] pointer-events-none select-none"
              />
            </div>
            <div className="min-w-0 flex items-baseline">
              <span className="font-heading font-bold text-sm sm:text-lg tracking-tight text-[#FAF6F1] truncate">
                Senja Cafe POS
              </span>
              <span className="hidden xl:inline-block ml-2 text-[11px] font-normal tracking-wide text-stone-400 whitespace-nowrap">
                Kopi dan langit sore
              </span>
            </div>
          </div>
        </div>

        {/* Right: Role badge, User info, Device Sync, Logout */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Locked active role badge (determined at login) */}
          <div
            title="Role terkunci sesuai akun saat login"
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold uppercase tracking-wider shadow-sm whitespace-nowrap select-none ${getRoleBadgeClasses(
              currentRole
            )}`}
          >
            <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="hidden xs:inline sm:inline">Role:</span>
            <span>{currentRole}</span>
          </div>

          {/* Same-Account Multi-Device Sync Indicator */}
          {currentUser && (
            <button
              type="button"
              onClick={onOpenConnectedDevices}
              title="Lihat perangkat yang saling terhubung pada akun ini"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition whitespace-nowrap cursor-pointer ${
                sameAccountDeviceCount > 1
                  ? 'bg-[#2E7D32]/25 text-emerald-200 border-emerald-400/40 hover:bg-[#2E7D32]/40'
                  : 'bg-white/5 text-stone-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <MonitorSmartphone className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums">
                {sameAccountDeviceCount > 1
                  ? `${sameAccountDeviceCount} Perangkat Terhubung`
                  : '1 Perangkat'}
              </span>
            </button>
          )}

          {/* User identifier */}
          {currentUser && (
            <div className="hidden lg:flex items-center gap-1.5 text-xs text-stone-300 bg-white/5 px-2.5 py-1.5 rounded-lg border border-white/10">
              <User className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              <span className="truncate max-w-[140px]">{currentUser.name || currentUser.emailOrPhone}</span>
            </div>
          )}

          {/* Keluar Button */}
          <button
            type="button"
            onClick={onLogout}
            aria-label="Keluar dari akun"
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium text-stone-200 bg-white/10 hover:bg-white/20 hover:text-white transition active:scale-95 border border-white/10 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
};
