import { Shield } from 'lucide-react';
import type { AppTab } from '../types/employee.ts';

export const COMPANY_LOGO_SRC = '/assets/aistudio/Screenshot_from_2026-12-08_22-32-22_b434ef8a.png';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export function Header({ activeTab, onSelectTab }: HeaderProps) {
  const navItems: { id: AppTab; label: string }[] = [
    { id: 'apply', label: 'Apply for ID' },
    { id: 'track', label: 'Track Status' },
    { id: 'admin', label: 'HR Admin' },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-3 sm:px-8 h-16 flex items-center justify-between gap-3 sm:gap-8">
        <button
          type="button"
          onClick={() => onSelectTab('apply')}
          aria-label="ARCOS Warehouse of Workforce Home"
          className="inline-flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 rounded"
        >
          <img
            src={COMPANY_LOGO_SRC}
            alt="ARCOS Warehouse of Workforce"
            referrerPolicy="no-referrer"
            className="h-11 sm:h-12 w-auto object-contain mix-blend-multiply brightness-125 contrast-125"
          />
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-3.5 sm:gap-8 h-full">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`h-full inline-flex items-center text-xs sm:text-sm whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-sky-600 ${
                  isActive
                    ? 'border-sky-600 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => onSelectTab('admin')}
          className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0B1528] hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <Shield className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
          <span>HR Portal</span>
        </button>
      </div>
    </header>
  );
}
