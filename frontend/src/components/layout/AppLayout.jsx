import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import Sidebar from '../sidebar/Sidebar';
import './AppLayout.css';

const storage = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignorujemy błędy zapisu (np. tryb prywatny lub zablokowany storage)
    }
  },
};

const getInitialTheme = () => {
  const savedTheme = storage.get('theme');
  if (savedTheme) return savedTheme;

  const prefersDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
};

function AppLayout() {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState(getInitialTheme);
  const [isCollapsed, setIsCollapsed] = useState(() => storage.get('sidebarCollapsed') === 'true');
  const [logoutError, setLogoutError] = useState('');
  const { pathname } = useLocation();

  const handleLogout = async () => {
    setLogoutError('');
    try {
      await logout();
    } catch (error) {
      setLogoutError(error?.message || 'Logout failed');
    }
  };

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    storage.set('theme', theme);
  }, [theme]);

  useEffect(() => {
    storage.set('sidebarCollapsed', String(isCollapsed));
  }, [isCollapsed]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="app-layout">
      <Sidebar
        user={user}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        onLogout={handleLogout}
        logoutError={logoutError}
      />

      <div className="main-area">
        <main className="main-content">
          <Outlet context={{ theme, setTheme }} />
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
