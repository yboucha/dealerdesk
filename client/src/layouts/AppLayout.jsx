import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard, Car, BadgeDollarSign, Users, CalendarDays, ShoppingCart, UserCog,
  BarChart3, Settings, Search, ChevronDown, PanelLeftClose, PanelLeftOpen, X, LogOut,
  User, HelpCircle, Command, Menu, Moon, Sun, Plus,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { api } from '@/api/client';
import { useUIStore } from '@/stores/uiStore';

const mainMenu = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/inventory', label: 'Inventory', icon: Car },
  { to: '/sales', label: 'Sales', icon: BadgeDollarSign },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/appointments', label: 'Test Drives', icon: CalendarDays },
];

const mgmtMenu = [
  { to: '/purchases', label: 'Purchases & Suppliers', icon: ShoppingCart },
  { to: '/employees', label: 'Employees', icon: UserCog, badge: 'New' },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
];

function useViewTransitionNavigate() {
  const navigate = useNavigate();
  return (to) => {
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(() => navigate(to));
    } else {
      navigate(to);
    }
  };
}

function SidebarContent({ collapsed, onCloseMobile }) {
  const [supportOpen, setSupportOpen] = useState(true);

  const Item = ({ item }) => {
    const Icon = item.icon;
    return (
      <NavLink
        to={item.to}
        end={item.end}
        onClick={() => onCloseMobile?.()}
        className={({ isActive }) =>
          cn(
            'group relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] transition-all duration-150 ease-out',
            collapsed ? 'justify-center px-2' : '',
            isActive
              ? 'bg-surface border border-line text-foreground shadow-card'
              : 'text-foreground-muted hover:bg-surface/70 hover:text-foreground border border-transparent'
          )
        }
      >
        {({ isActive }) => (
          <>
            {isActive && <span className="absolute inset-0 rounded-[10px] bg-surface border border-line shadow-card" />}
            <Icon size={18} strokeWidth={1.75} className="relative shrink-0" />
            {!collapsed && <span className="relative flex-1 truncate">{item.label}</span>}
            {!collapsed && item.badge && (
              <span className="relative ml-auto rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary">{item.badge}</span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className={cn('px-4 pt-5 pb-4', collapsed && 'px-3')}>
        <div className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-fg font-semibold text-sm shrink-0 shadow-sm">D</div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-[15px] font-semibold text-foreground tracking-tight">DealerDesk</span>
                <ChevronDown size={14} className="text-foreground-subtle" />
              </div>
              <div className="text-[11px] text-foreground-subtle truncate">Casablanca showroom</div>
            </div>
          )}
        </div>
      </div>

      {!collapsed && (
        <div className="px-4 pb-4">
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open-command-palette'))}
            className="flex w-full items-center gap-2 h-10 rounded-[10px] border border-line bg-surface px-3 text-[13px] text-foreground-subtle hover:bg-surface-2 hover:border-line-strong transition-all duration-150"
          >
            <Search size={15} strokeWidth={1.75} />
            <span className="flex-1 text-left">Search...</span>
            <kbd className="rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono text-foreground-subtle">⌘K</kbd>
          </button>
        </div>
      )}
      {collapsed && (
        <div className="px-3 pb-4 flex justify-center">
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open-command-palette'))}
            className="btn-ghost"
            aria-label="Open command palette"
          >
            <Search size={16} strokeWidth={1.75} />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3">
        {!collapsed && <div className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[0.06em] text-foreground-subtle">Main menu</div>}
        <nav className="space-y-1" aria-label="Main menu">
          {mainMenu.map((item) => <Item key={item.to} item={item} />)}
        </nav>

        {!collapsed && <div className="px-3 pt-5 pb-2 text-[11px] font-medium uppercase tracking-[0.06em] text-foreground-subtle">Management</div>}
        {collapsed && <div className="pt-4" />}
        <nav className="space-y-1" aria-label="Management">
          {mgmtMenu.map((item) => <Item key={item.to} item={item} />)}
        </nav>
      </div>

      <div className="mt-auto p-3">
        <AnimatePresence initial={false}>
          {!collapsed && supportOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mb-3 rounded-2xl border border-line bg-surface p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <HelpCircle size={18} strokeWidth={1.75} />
                </div>
                <button onClick={() => setSupportOpen(false)} className="text-foreground-subtle hover:text-foreground transition-colors" aria-label="Dismiss support card">
                  <X size={14} />
                </button>
              </div>
              <div className="mt-3 text-[14px] font-medium text-foreground">Need support?</div>
              <p className="mt-1 text-[12px] leading-5 text-foreground-subtle">Get help with setup, inventory imports, and reports.</p>
              <button className="mt-3 text-[12px] font-medium text-primary hover:underline">Contact support</button>
            </motion.div>
          )}
        </AnimatePresence>

        <NavLink
          to="/settings"
          onClick={() => onCloseMobile?.()}
          className={({ isActive }) => cn(
            'flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] transition-all duration-150 border',
            collapsed ? 'justify-center px-2' : '',
            isActive ? 'bg-surface border-line text-foreground shadow-card' : 'text-foreground-muted hover:bg-surface/70 hover:text-foreground border-transparent'
          )}
        >
          <Settings size={18} strokeWidth={1.75} className="shrink-0" />
          {!collapsed && <span>Settings</span>}
        </NavLink>
      </div>
    </div>
  );
}

function CommandPalette({ open, onClose }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState({ cars: [], customers: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useViewTransitionNavigate();

  useEffect(() => {
    if (!open) return;
    setQ('');
    setResults({ cars: [], customers: [] });
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || q.trim().length < 2) { setResults({ cars: [], customers: [] }); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const [carsRes, custRes] = await Promise.all([
          api.get(`/cars?q=${encodeURIComponent(q)}&limit=5`),
          api.get(`/customers?q=${encodeURIComponent(q)}&limit=5`),
        ]);
        if (!cancelled) setResults({ cars: carsRes.data || [], customers: custRes.data || [] });
      } catch { /* ignore */ }
      finally { if (!cancelled) setLoading(false); }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q, open]);

  const pages = [
    { label: 'Dashboard', to: '/', hint: 'G D' },
    { label: 'Inventory', to: '/inventory', hint: 'G I' },
    { label: 'Sales', to: '/sales' },
    { label: 'Customers', to: '/customers' },
    { label: 'Test Drives & Appointments', to: '/appointments' },
    { label: 'Purchases & Suppliers', to: '/purchases' },
    { label: 'Employees', to: '/employees' },
    { label: 'Reports', to: '/reports' },
    { label: 'Settings', to: '/settings' },
  ].filter((p) => p.label.toLowerCase().includes(q.toLowerCase()));

  const actions = [
    { label: 'Add car', to: '/inventory?new=1', icon: Plus },
    { label: 'New sale', to: '/sales?new=1', icon: BadgeDollarSign },
    { label: 'Add customer', to: '/customers?new=1', icon: Users },
  ].filter((a) => a.label.toLowerCase().includes(q.toLowerCase()));

  const go = (to) => { navigate(to); onClose(); };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[10vh] sm:pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-overlay/25 backdrop-blur-[3px]"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-2xl rounded-2xl border border-line bg-surface shadow-float overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <Search size={18} className="text-foreground-subtle shrink-0" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search pages, cars, customers..."
                className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-foreground-subtle"
                aria-label="Search"
              />
              {loading && <span className="text-[11px] text-foreground-subtle">Searching…</span>}
              <kbd className="rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono text-foreground-subtle">ESC</kbd>
            </div>
            <div className="max-h-[420px] overflow-y-auto p-2">
              {actions.length > 0 && q.length === 0 && (
                <div className="mb-2">
                  <div className="px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-foreground-subtle">Quick actions</div>
                  {actions.map((a) => {
                    const Icon = a.icon;
                    return (
                      <button key={a.label} onClick={() => go(a.to)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground-muted hover:bg-surface-2 hover:text-foreground transition-colors">
                        <Icon size={15} className="text-foreground-subtle" />
                        <span className="flex-1 text-left">{a.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              {pages.length > 0 && (
                <div className="mb-2">
                  <div className="px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-foreground-subtle">Pages</div>
                  {pages.map((p) => (
                    <button key={p.to} onClick={() => go(p.to)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground-muted hover:bg-surface-2 hover:text-foreground transition-colors">
                      <Command size={15} className="text-foreground-subtle" />
                      <span className="flex-1 text-left">{p.label}</span>
                      {p.hint && <span className="text-[11px] font-mono text-foreground-subtle">{p.hint}</span>}
                    </button>
                  ))}
                </div>
              )}
              {results.cars.length > 0 && (
                <div className="mb-2">
                  <div className="px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-foreground-subtle">Cars</div>
                  {results.cars.map((c) => (
                    <button key={c.id} onClick={() => go(`/inventory/${c.id}`)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground-muted hover:bg-surface-2 hover:text-foreground transition-colors">
                      <Car size={15} className="text-foreground-subtle" />
                      <span className="flex-1 text-left truncate">{c.brand} {c.model} <span className="text-foreground-subtle">· {c.year}</span></span>
                      <span className="text-[11px] text-foreground-subtle tabular-nums">{c.status}</span>
                    </button>
                  ))}
                </div>
              )}
              {results.customers.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-foreground-subtle">Customers</div>
                  {results.customers.map((c) => (
                    <button key={c.id} onClick={() => go(`/customers/${c.id}`)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground-muted hover:bg-surface-2 hover:text-foreground transition-colors">
                      <Users size={15} className="text-foreground-subtle" />
                      <span className="flex-1 text-left truncate">{c.fullName} <span className="text-foreground-subtle">· {c.phone}</span></span>
                    </button>
                  ))}
                </div>
              )}
              {q.trim().length >= 2 && pages.length === 0 && results.cars.length === 0 && results.customers.length === 0 && !loading && (
                <div className="px-3 py-10 text-center text-sm text-foreground-subtle">No results for “{q}”</div>
              )}
            </div>
            <div className="border-t border-line px-4 py-2.5 flex items-center gap-4 text-[11px] text-foreground-subtle">
              <span className="inline-flex items-center gap-1"><kbd className="font-mono">↑↓</kbd> navigate</span>
              <span className="inline-flex items-center gap-1"><kbd className="font-mono">↵</kbd> open</span>
              <span className="inline-flex items-center gap-1"><kbd className="font-mono">esc</kbd> close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useViewTransitionNavigate();
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const mobileOpen = useUIStore((s) => s.mobileNavOpen);
  const setMobileOpen = useUIStore((s) => s.setMobileNavOpen);
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const cmdOpen = useUIStore((s) => s.commandOpen);
  const setCmdOpen = useUIStore((s) => s.setCommandOpen);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const gPressed = useRef(false);

  useEffect(() => { setMobileOpen(false); setUserMenuOpen(false); }, [location.pathname, setMobileOpen]);

  useEffect(() => {
    const isTypingTarget = (el) => {
      if (!el) return false;
      const tag = el.tagName?.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
    };
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(!useUIStore.getState().commandOpen);
        return;
      }
      if (isTypingTarget(e.target)) return;
      if (e.key === '/' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setCmdOpen(true);
        return;
      }
      if (e.key.toLowerCase() === 'g') { gPressed.current = true; setTimeout(() => { gPressed.current = false; }, 700); return; }
      if (gPressed.current) {
        if (e.key.toLowerCase() === 'd') { e.preventDefault(); navigate('/'); }
        if (e.key.toLowerCase() === 'i') { e.preventDefault(); navigate('/inventory'); }
      }
    };
    const onOpen = () => setCmdOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('open-command-palette', onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('open-command-palette', onOpen); };
  }, [navigate, setCmdOpen]);

  const title = useMemo(() => {
    const p = location.pathname;
    if (p === '/') return 'Dashboard';
    if (p.startsWith('/inventory/')) return 'Car details';
    if (p.startsWith('/inventory')) return 'Inventory';
    if (p.startsWith('/sales')) return 'Sales';
    if (p.startsWith('/customers/')) return 'Customer profile';
    if (p.startsWith('/customers')) return 'Customers';
    if (p.startsWith('/appointments')) return 'Test Drives';
    if (p.startsWith('/purchases')) return 'Purchases & Suppliers';
    if (p.startsWith('/employees')) return 'Employees';
    if (p.startsWith('/reports')) return 'Reports';
    if (p.startsWith('/settings')) return 'Settings';
    return 'DealerDesk';
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground-muted">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-foreground focus:shadow-float">Skip to content</a>

      <aside className={cn('fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-surface-2/80 backdrop-blur lg:flex lg:flex-col transition-[width] duration-200 ease-out', collapsed ? 'w-[84px]' : 'w-[260px]')}>
        <SidebarContent collapsed={collapsed} />
        <button
          onClick={toggleSidebar}
          className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-surface text-foreground-subtle hover:text-foreground shadow-sm transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-pressed={collapsed}
        >
          {collapsed ? <PanelLeftOpen size={13} /> : <PanelLeftClose size={13} />}
        </button>
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-overlay/25" onClick={() => setMobileOpen(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-y-0 left-0 w-[280px] border-r border-line bg-surface-2">
              <SidebarContent collapsed={false} onCloseMobile={() => setMobileOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className={cn('min-h-screen transition-[padding] duration-200 ease-out', collapsed ? 'lg:pl-[84px]' : 'lg:pl-[260px]')}>
        <header className="sticky top-0 z-20 border-b border-line/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button className="lg:hidden btn-ghost" onClick={() => setMobileOpen(true)} aria-label="Open menu">
                <Menu size={18} />
              </button>
              <div className="min-w-0">
                <h1 className="text-[20px] sm:text-[22px] font-semibold tracking-tight text-foreground truncate">{title}</h1>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <button className="btn-ghost" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <div className="hidden md:block text-right mr-1">
                <div className="text-[12px] text-foreground-subtle">Wednesday</div>
                <div className="text-[12px] text-foreground-muted tabular-nums">Dec 9, 2026</div>
              </div>
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-xl border border-transparent px-2 py-1.5 hover:bg-surface hover:border-line transition-all duration-150"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-primary font-semibold text-sm">
                    {(user?.name || 'U').split(' ').map((p) => p[0]).slice(0, 2).join('')}
                  </div>
                  <div className="hidden sm:block text-left">
                    <div className="text-[13px] font-medium text-foreground leading-tight">{user?.name || 'User'}</div>
                    <div className="text-[11px] text-foreground-subtle leading-tight capitalize">{user?.role?.toLowerCase()}</div>
                  </div>
                  <ChevronDown size={15} className="text-foreground-subtle hidden sm:block" />
                </button>
                <AnimatePresence>
                  {userMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                      <motion.div initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.15 }} className="absolute right-0 top-full z-20 mt-2 w-52 rounded-xl border border-line bg-surface p-1.5 shadow-float">
                        <button onClick={() => { setUserMenuOpen(false); navigate('/settings'); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground-muted hover:bg-surface-2 hover:text-foreground transition-colors">
                          <User size={15} className="text-foreground-subtle" /> Profile & Settings
                        </button>
                        <div className="my-1 h-px bg-line" />
                        <button onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger hover:bg-danger-soft transition-colors">
                          <LogOut size={15} /> Logout
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
