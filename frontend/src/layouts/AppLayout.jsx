import { useState } from 'react'; import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Library, LogOut, Menu, X, Sparkles, ScanSearch, Lightbulb, Target, MessageSquare, CalendarDays, Settings as Cog } from 'lucide-react'; import { useAuth } from '../hooks/useAuth'; import { cn } from '../components/ui';
// Add an entry here as each page is built.
const NAV = [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/library', label: 'Content Library', icon: Library }, { to: '/analysis', label: 'Content Analysis', icon: ScanSearch }, { to: '/insights', label: 'AI Insights', icon: Lightbulb }, { to: '/recommendations', label: 'Strategy', icon: Target }, { to: '/assistant', label: 'AI Assistant', icon: MessageSquare }, { to: '/calendar', label: 'Content Calendar', icon: CalendarDays }, { to: '/settings', label: 'Settings', icon: Cog }];
export default function AppLayout() {
  const { user, logout } = useAuth(); const [open, setOpen] = useState(false);
  const side = (
    <div className="flex h-full flex-col bg-slate-900 p-4 text-slate-300">
      <div className="mb-8 flex items-center gap-2 px-2 text-white"><Sparkles className="h-5 w-5 text-indigo-400" /><span className="font-semibold">Content Intelligence</span></div>
      <nav className="flex-1 space-y-1">{NAV.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
          className={({ isActive }) => cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition', isActive ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800')}>
          <n.icon className="h-4 w-4" />{n.label}</NavLink>))}</nav>
      <div className="border-t border-slate-800 pt-4"><div className="mb-2 truncate px-2 text-xs text-slate-400">{user?.email}</div>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-slate-800"><LogOut className="h-4 w-4" />Sign out</button></div>
    </div>);
  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">{side}</aside>
      {open && <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 w-64">{side}</aside></div>}
      <header className="flex items-center gap-3 border-b bg-white px-4 py-3 lg:hidden"><button aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button><span className="font-semibold">Content Intelligence</span></header>
      <main className="mx-auto max-w-7xl p-4 sm:p-8"><Outlet /></main>
    </div>);
}
