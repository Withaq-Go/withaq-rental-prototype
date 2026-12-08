import { NavLink } from 'react-router-dom';

export type NavIcon = 'home' | 'document' | 'wallet' | 'reply' | 'list' | 'inspect' | 'settle' | 'summary';

export interface NavItem {
  to: string;
  label: string;
  icon: NavIcon;
  end?: boolean;
}

const PATHS: Record<NavIcon, string> = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3Z',
  document: 'M6 2h9l5 5v15H6ZM14 2v6h6M9 12h8M9 16h8',
  wallet: 'M3 6h16v14H3ZM3 6l12-3v3M15 12h6v4h-6Z',
  reply: 'M4 4h16v12H9l-5 4Z',
  list: 'M4 5h16M4 12h16M4 19h16',
  inspect: 'M10.5 3a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15ZM16 16l5 5',
  settle: 'M5 3h14v18H5ZM8 7h8M8 11h2M14 11h2M8 15h2M14 15h2',
  summary: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
};

export function BottomNav({ label, items }: { label: string; items: NavItem[] }) {
  return (
    <nav className="bottom-nav" aria-label={label}>
      <ul>
        {items.slice(0, 4).map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} end={item.end} className="bottom-nav__link">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d={PATHS[item.icon]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
              <span>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
