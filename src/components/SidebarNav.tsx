import React from 'react';
import {
  Activity,
  Code2,
  Gamepad2,
  History,
  Smartphone,
  ShieldCheck,
  X,
} from 'lucide-react';

export type NavSection = 'simulator' | 'explorer' | 'profiles' | 'history' | 'xiaomi';

interface SidebarNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  sessionCount: number;
  profileCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'simulator', label: 'Mô phỏng OCR', icon: Activity },
  { id: 'explorer', label: 'Mã nguồn & ZIP', icon: Code2 },
  { id: 'profiles', label: 'Cấu hình Game', icon: Gamepad2 },
  { id: 'history', label: 'Lịch sử phiên', icon: History },
  { id: 'xiaomi', label: 'Xiaomi & ADB', icon: Smartphone },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeSection,
  onSelectSection,
  sessionCount,
  profileCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 px-4 py-5">
      <div>
        <div className="px-2 pb-5 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <span className="font-display text-base font-bold tracking-tight text-slate-900">
              Reward Assistant
            </span>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Đóng menu"
              className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Android 13 · Xiaomi MIUI / HyperOS
          </p>
        </div>

        <nav className="mt-5 space-y-1" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const countText =
              item.id === 'profiles'
                ? String(profileCount)
                : item.id === 'history'
                  ? String(sessionCount)
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {countText !== null && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {countText}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 px-2">
        <div className="flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <p>
            Chỉ quan sát phiên do người dùng chủ động mở. Không tự click hay tạo
            lượt xem ảo.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
