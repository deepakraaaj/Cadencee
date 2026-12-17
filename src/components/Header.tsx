import { Mic, MicOff } from 'lucide-react';
import { NavSection } from '../types/coach';

interface HeaderProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  isLiveConnected: boolean;
  isConnecting: boolean;
  onToggleLive: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'practice', label: 'Practice' },
  { id: 'plan', label: 'Study Plan' },
  { id: 'facts', label: 'Project Facts' },
  { id: 'notes', label: 'Session Notes' },
];

export function Header({
  activeNav,
  onSelectNav,
  isLiveConnected,
  isConnecting,
  onToggleLive,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectNav('practice')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          Cadence
        </button>

        {/* Zone 2: 4 concise single-line text links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-blue-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={isConnecting}
            onClick={onToggleLive}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
              isLiveConnected
                ? 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600'
                : 'bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-600 disabled:opacity-60'
            }`}
          >
            {isLiveConnected ? (
              <>
                <MicOff className="w-4 h-4 shrink-0" />
                <span>End Live Voice</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 shrink-0" />
                <span>{isConnecting ? 'Connecting...' : 'Start Live Voice'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-around border-t border-slate-100 px-2 py-1.5 bg-white"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectNav(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-blue-700 bg-blue-50'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
