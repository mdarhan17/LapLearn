import { Bell, LogOut, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Buddy from '../components/Buddy.jsx';
import Logo from '../components/Logo.jsx';
import QuickSearch from '../components/QuickSearch.jsx';
import { Avatar, Button } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLive } from '../context/LiveContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { COMMON, MENUS } from './menu.js';

const Counter = ({ value }) => (value > 0 ? <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-[#d11a5b] px-1.5 text-xs font-bold text-white shadow-[0_0_12px_#e83e9c]">{value > 99 ? '99+' : value}</span> : null);

function Sidebar({ user, unreadChats, unreadNotes, onLogout }) {
  const link = ({ isActive }) =>
    `flex items-center gap-3 rounded-2xl px-3 py-2 font-semibold transition-all hover:translate-x-1 ${isActive ? 'bg-gradient-to-r from-[#4f35e0] via-[#8a2be2] to-[#c4267a] text-white shadow-[0_10px_24px_-10px_#8a2be2]' : 'hover:bg-violet/15'}`;
  const row = ([to, text, Icon]) => (
    <NavLink key={to} to={to} end={to === '/app'} className={link}>
      <Icon size={19} aria-hidden="true" /> {text}
      {to === '/app/chat' && <Counter value={unreadChats} />}
      {to === '/app/notifications' && <Counter value={unreadNotes} />}
    </NavLink>
  );
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      <Link to="/" className="px-2 pt-1" title="Open the website"><Logo size={36} /></Link>
      <nav className="grid gap-4" aria-label="App menu">
        {MENUS[user.role].map(([title, items]) => (
          <div key={title}>
            <p className="mb-1 px-3 text-sm font-semibold text-soft">{title}</p>
            <div className="grid gap-0.5">{items.map(row)}</div>
          </div>
        ))}
      </nav>
      <div className="mt-auto grid gap-0.5 border-t border-[var(--hair)] pt-3">
        {COMMON.map(row)}
        <button type="button" onClick={onLogout} className="flex items-center gap-3 rounded-2xl px-3 py-2 text-left font-semibold hover:bg-ruby/15 hover:text-[var(--bad)]"><LogOut size={19} aria-hidden="true" /> Log out</button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { unreadChats, unreadNotes } = useLive();
  const { dark, setDark } = useTheme();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  // Ctrl + K opens the quick search
  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearching(true);
      }
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const side = <Sidebar user={user} unreadChats={unreadChats} unreadNotes={unreadNotes} onLogout={() => { logout(); navigate('/'); }} />;
  return (
    <div className="lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen p-3 lg:block"><div className="glass h-full overflow-hidden">{side}</div></aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-[#140942]/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="glass glass-strong absolute inset-y-2 left-2 w-72 max-w-[85vw] overflow-hidden">
            <Button kind="ghost" size="sm" icon={X} aria-label="Close menu" className="!absolute right-2 top-3 z-10" onClick={() => setOpen(false)} />
            {side}
          </aside>
        </div>
      )}

      <div className="min-w-0 px-3 pb-24 sm:px-5">
        <header className="sticky top-0 z-30 py-3">
          <div className="glass flex items-center gap-2 !rounded-[20px] p-2">
            <Button kind="ghost" icon={Menu} aria-label="Open menu" className="lg:!hidden" onClick={() => setOpen(true)} />
            <button type="button" onClick={() => setSearching(true)} className="input flex min-w-0 flex-1 items-center gap-2 text-left text-soft sm:max-w-md">
              <Search size={18} aria-hidden="true" /> <span className="truncate">Search anything</span>
              <kbd className="ml-auto hidden rounded-lg border px-1.5 text-xs sm:block">Ctrl K</kbd>
            </button>
            <span className="ml-auto" />
            <Button kind="ghost" icon={dark ? Sun : Moon} aria-label={dark ? 'Use light mode' : 'Use dark mode'} onClick={() => setDark(!dark)} />
            <Link to="/app/notifications" className="btn btn-ghost btn-icon !overflow-visible" aria-label={`Notifications, ${unreadNotes} unread`}>
              <Bell size={20} />
              {unreadNotes > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#d11a5b] px-1 text-xs font-bold text-white shadow-[0_0_12px_#e83e9c]">{unreadNotes > 9 ? '9+' : unreadNotes}</span>}
            </Link>
            <Link to="/app/settings" aria-label="Profile and settings" className="rounded-full transition-transform hover:scale-110"><Avatar user={user} size={40} /></Link>
          </div>
        </header>
        <main className="mx-auto max-w-6xl pt-3"><Outlet /></main>
      </div>
      <Buddy />
      {searching && <QuickSearch onClose={() => setSearching(false)} />}
    </div>
  );
}
