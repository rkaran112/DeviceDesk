import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ArrowLeftRight, History, LayoutDashboard, Menu, MonitorSmartphone, X } from 'lucide-react';
import { resetDemo } from '../services/api.js';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/inventory', label: 'Inventory', icon: MonitorSmartphone },
  { to: '/checkouts', label: 'Checkouts', icon: ArrowLeftRight },
  { to: '/history', label: 'History', icon: History },
];

function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-[15px] font-semibold text-white">
      <span className="grid size-7 place-items-center rounded-md bg-indigo-600">
        <MonitorSmartphone className="size-4" aria-hidden="true" />
      </span>
      DeviceDesk
    </span>
  );
}

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const MenuIcon = menuOpen ? X : Menu;

  return (
    <div className="lg:flex">
      <aside className="sticky top-0 z-30 bg-navy-900 lg:h-dvh lg:w-60 lg:shrink-0">
        <div className="flex h-14 items-center justify-between px-4 lg:h-16 lg:px-5">
          <Logo />
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-md p-2 text-slate-300 hover:bg-navy-800 hover:text-white lg:hidden"
          >
            <MenuIcon className="size-5" aria-hidden="true" />
          </button>
        </div>
        <nav
          id="main-menu"
          aria-label="Main"
          className={`${menuOpen ? 'block' : 'hidden'} space-y-1 border-t border-navy-800 p-3 lg:block lg:border-0 lg:pt-2`}
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-400 ${
                  isActive ? 'bg-navy-800 text-white' : 'text-slate-300 hover:bg-navy-800/60 hover:text-white'
                }`
              }
            >
              <Icon className="size-[18px]" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3 bg-indigo-50 px-4 py-2 text-[13px] text-indigo-900 sm:px-6 lg:px-8">
          <span><strong>Live demo</strong> · Sample data only. Changes stay in this tab.</span>
          <button type="button" className="shrink-0 font-medium text-indigo-700 underline underline-offset-2" onClick={resetDemo}>Reset demo</button>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
