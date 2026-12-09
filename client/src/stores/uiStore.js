import { create } from 'zustand';

const THEME_KEY = 'dd_theme';
const SIDEBAR_KEY = 'dd_sidebar_collapsed';

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const useUIStore = create((set) => ({
  theme: getInitialTheme(),
  sidebarCollapsed: typeof window !== 'undefined' && localStorage.getItem(SIDEBAR_KEY) === '1',
  mobileNavOpen: false,
  commandOpen: false,
  setTheme: (theme) => {
    localStorage.setItem(THEME_KEY, theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    set({ theme });
  },
  toggleTheme: () => set((s) => {
    const theme = s.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    return { theme };
  }),
  setSidebarCollapsed: (v) => {
    localStorage.setItem(SIDEBAR_KEY, v ? '1' : '0');
    set({ sidebarCollapsed: v });
  },
  toggleSidebar: () => set((s) => {
    const v = !s.sidebarCollapsed;
    localStorage.setItem(SIDEBAR_KEY, v ? '1' : '0');
    return { sidebarCollapsed: v };
  }),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  setCommandOpen: (commandOpen) => set({ commandOpen }),
}));
