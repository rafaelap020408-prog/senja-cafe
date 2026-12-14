import React from 'react';
import {
  KeyRound,
  Calculator,
  PackagePlus,
  Users,
  UtensilsCrossed,
  Info
} from 'lucide-react';
import { PageRoute, UserRole } from '../types/index.ts';

interface SidebarProps {
  currentRoute: PageRoute;
  currentRole: UserRole;
  onNavigate: (route: PageRoute) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

interface NavItem {
  id: number;
  label: string;
  route: PageRoute;
  icon: React.ElementType;
  allowedRoles: UserRole[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 1,
    label: 'Menu & Primary Key',
    route: '/menu',
    icon: KeyRound,
    allowedRoles: ['Owner'],
  },
  {
    id: 2,
    label: 'Kasir',
    route: '/kasir',
    icon: Calculator,
    allowedRoles: ['Owner', 'Kasir'],
  },
  {
    id: 3,
    label: 'Stock Masuk',
    route: '/stock-masuk',
    icon: PackagePlus,
    allowedRoles: ['Owner', 'Kasir'],
  },
  {
    id: 4,
    label: 'Akun',
    route: '/akun',
    icon: Users,
    allowedRoles: ['Owner', 'Kasir', 'Dapur'],
  },
  {
    id: 5,
    label: 'Dapur',
    route: '/dapur',
    icon: UtensilsCrossed,
    allowedRoles: ['Owner', 'Dapur'],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  currentRole,
  onNavigate,
  mobileMenuOpen,
  setMobileMenuOpen,
}) => {
  // Filter navigation links allowed for the logged in role as specified in Section 3.1 & 3.2
  const visibleNavItems = NAV_ITEMS.filter((item) =>
    item.allowedRoles.includes(currentRole)
  );

  const handleNavClick = (route: PageRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const content = (
    <div className="w-[220px] h-full bg-[#F1E9DF] border-r border-[#D8CFC4] flex flex-col justify-between py-5 px-3">
      <div>
        <div className="px-2 pb-3 mb-2 border-b border-[#D8CFC4]/70">
          <p className="text-[11px] font-semibold tracking-wider text-stone-500 uppercase">
            Navigasi ({currentRole})
          </p>
        </div>

        <nav className="space-y-1.5" aria-label="Sidebar Menu">
          {visibleNavItems.map((item) => {
            const isActive = currentRoute === item.route;
            const Icon = item.icon;

            return (
              <button
                key={item.route}
                onClick={() => handleNavClick(item.route)}
                className={`w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#8B5E3C] text-white shadow-sm font-semibold'
                    : 'text-[#2B1D14] hover:bg-[#E5DCD1] hover:text-[#2B1D14]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 ${
                    isActive ? 'bg-white/20 text-white' : 'bg-black/5 text-stone-700'
                  }`}
                >
                  {item.id}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Role access brief indicator & student info footnote */}
      <div className="pt-4 border-t border-[#D8CFC4]/70 px-2 space-y-2 text-[11px] text-stone-600">
        <div className="bg-[#FAF6F1] p-2.5 rounded-lg border border-[#D8CFC4]/60">
          <div className="flex items-center gap-1 font-semibold text-[#8B5E3C] mb-1">
            <Info className="w-3.5 h-3.5" />
            <span>Hak Akses</span>
          </div>
          <p className="leading-tight text-[10px] text-stone-600">
            {currentRole === 'Owner' && 'Owner: Halaman 1, 2, 3, 4, 5 (Semua)'}
            {currentRole === 'Kasir' && 'Kasir: Halaman 2, 3, 4'}
            {currentRole === 'Dapur' && 'Dapur: Halaman 4, 5'}
          </p>
        </div>
        <p className="text-[10px] text-stone-500 leading-tight">
          Senja Cafe POS internal v1.0
        </p>
      </div>
    </div>
  );

  const getShortLabel = (route: PageRoute, label: string) => {
    if (route === '/menu') return 'Menu';
    if (route === '/stock-masuk') return 'Stok';
    return label;
  };

  return (
    <>
      {/* Desktop aside sidebar (1024px+) */}
      <aside className="hidden lg:block shrink-0 w-[220px]">
        <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          {content}
        </div>
      </aside>

      {/* Mobile & Tablet drawer with backdrop */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-[250px] max-w-[82vw] h-full shadow-2xl bg-[#F1E9DF]">
            {content}
          </div>
        </div>
      )}

      {/* Thumb-friendly Fixed Bottom Tab Bar for Mobile & Tablet (< 1024px) */}
      <nav
        aria-label="Navigasi Cepat Bawah"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FAF6F1]/95 backdrop-blur-md border-t border-[#D8CFC4] pb-safe"
      >
        <div
          className="grid h-14 max-w-2xl mx-auto"
          style={{ gridTemplateColumns: `repeat(${visibleNavItems.length}, minmax(0, 1fr))` }}
        >
          {visibleNavItems.map((item) => {
            const isActive = currentRoute === item.route;
            const Icon = item.icon;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNavClick(item.route)}
                className={`flex flex-col items-center justify-center gap-0.5 px-1 min-h-[44px] transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#8B5E3C] font-semibold'
                    : 'text-stone-600 hover:text-[#2B1D14]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.4]' : ''}`} />
                <span className="text-[10px] leading-none truncate max-w-full">
                  {getShortLabel(item.route, item.label)}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
