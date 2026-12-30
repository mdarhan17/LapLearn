import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Doodle from '../components/Doodle.jsx';
import Logo from '../components/Logo.jsx';
import { Avatar, Button } from '../components/ui.jsx';
import brand from '../config/brand.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import useFetch from '../hooks/useFetch.js';

const LINKS = [['/courses', 'Courses'], ['/internships', 'Internships'], ['/trainers', 'Trainers'], ['/verify', 'Verify certificate'], ['/about', 'About'], ['/contact', 'Contact']];

export default function PublicLayout() {
  const { user } = useAuth();
  const { dark, setDark } = useTheme();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const { data: site } = useFetch('/public/site');
  useEffect(() => setOpen(false), [pathname]);

  const link = ({ isActive }) => `rounded-xl px-3 py-2 font-semibold transition-colors hover:bg-violet/15 ${isActive ? 'bg-violet/20 text-brand' : ''}`;
  const account = user ? (
    <Link to="/app" className="btn btn-main"><Avatar user={user} size={26} /> Open app</Link>
  ) : (
    <>
      <Button kind="soft" to="/login">Log in</Button>
      <Button to="/register">Join free</Button>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 px-3 pt-3">
        <div className="glass mx-auto flex max-w-6xl items-center gap-2 !rounded-[22px] px-3 py-2">
          <Link to="/" className="mr-auto rounded-xl transition-transform hover:-rotate-2"><Logo size={38} /></Link>
          <nav className="hidden items-center lg:flex" aria-label="Main menu">
            {LINKS.map(([to, text]) => <NavLink key={to} to={to} className={link}>{text}</NavLink>)}
          </nav>
          <Button kind="ghost" icon={dark ? Sun : Moon} aria-label={dark ? 'Use light mode' : 'Use dark mode'} onClick={() => setDark(!dark)} />
          <div className="hidden gap-2 sm:flex">{account}</div>
          <Button kind="ghost" icon={open ? X : Menu} aria-label="Menu" aria-expanded={open} className="lg:!hidden" onClick={() => setOpen(!open)} />
        </div>
        {open && (
          <nav className="glass glass-strong pop mx-auto mt-2 grid max-w-6xl gap-1 p-3 lg:hidden" aria-label="Mobile menu">
            {LINKS.map(([to, text]) => <NavLink key={to} to={to} className={link}>{text}</NavLink>)}
            <div className="mt-2 flex gap-2 sm:hidden">{account}</div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12"><Outlet /></main>

      <footer className="px-3 pb-3">
        <div className="glass mx-auto grid max-w-6xl gap-6 p-6 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-2 max-w-xs text-soft">{brand.tagline}</p>
            <div className="mt-3 flex gap-1"><Doodle name="book" size={54} /><Doodle name="clock" size={54} /><Doodle name="bulb" size={54} /><Doodle name="trophy" size={54} /></div>
          </div>
          <nav className="grid content-start gap-1.5" aria-label="Footer menu">
            {LINKS.map(([to, text]) => <Link key={to} to={to} className="w-fit hover:text-brand hover:underline">{text}</Link>)}
          </nav>
          <address className="grid content-start gap-1.5 not-italic text-soft">
            {site?.supportEmail && <a href={`mailto:${site.supportEmail}`} className="w-fit break-all hover:text-brand hover:underline">{site.supportEmail}</a>}
            {site?.supportPhone && <a href={`tel:${site.supportPhone}`} className="w-fit hover:text-brand hover:underline">{site.supportPhone}</a>}
            {site?.address && <span>{site.address}</span>}
            <span>© {new Date().getFullYear()} {brand.name}</span>
          </address>
        </div>
      </footer>
    </div>
  );
}
