import { Fragment } from 'react';
import { NavLink } from 'react-router-dom';
import {
  DashboardIcon,
  WorkoutIcon,
  ExercisesIcon,
  ReportsIcon,
  ProfileIcon,
  SettingsIcon,
  FeedbackIcon,
  LogoutIcon,
  GymAppIcon,
  ChevronLeftIcon,
} from '../icons/Icons';
import './Sidebar.css';

const NAV_SECTIONS = [
  {
    heading: 'OVERVIEW',
    items: [
      { to: '/', label: 'Dashboard', icon: DashboardIcon, end: true },
      { to: '/workout', label: 'Workout', icon: WorkoutIcon },
      { to: '/exercises', label: 'Exercises', icon: ExercisesIcon },
      { to: '/reports', label: 'Reports', icon: ReportsIcon },
    ],
  },
  {
    heading: 'ACCOUNT',
    items: [
      { to: '/profile', label: 'Profile', icon: ProfileIcon },
      { to: '/settings', label: 'Settings', icon: SettingsIcon },
      { to: '/feedback', label: 'Feedback', icon: FeedbackIcon },
    ],
  },
];

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '?';

function Sidebar({ user, isCollapsed, onToggleCollapse, onLogout, logoutError }) {
  const initials = getInitials(user?.username);
  const toggleLabel = isCollapsed ? 'Expand sidebar' : 'Collapse sidebar';

  return (
    <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <NavLink to="/" end className="sidebar-brand" title="GymApp">
          <GymAppIcon />
          {!isCollapsed && (
            <span className="brand-text">
              <span className="brand-gym">Gym</span>
              <span className="brand-app">App</span>
            </span>
          )}
        </NavLink>

        <button
          type="button"
          className="collapse-btn"
          onClick={onToggleCollapse}
          title={toggleLabel}
          aria-label={toggleLabel}
        >
          <ChevronLeftIcon className="collapse-icon" />
        </button>
      </div>

      <nav className="side-nav" aria-label="Main navigation">
        {NAV_SECTIONS.map((section) => (
          <Fragment key={section.heading}>
            {!isCollapsed && <p className="nav-heading">{section.heading}</p>}
            {section.items.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className="nav-item" title={isCollapsed ? label : undefined}>
                <span className="nav-icon">
                  <Icon />
                </span>
                {!isCollapsed && <span>{label}</span>}
              </NavLink>
            ))}
          </Fragment>
        ))}
      </nav>

      {logoutError && (
        <p className="login-notice" role="alert">
          {logoutError}
        </p>
      )}

      <div className="sidebar-footer">
        <NavLink to="/profile" className="user-profile-card" title={user?.username}>
          <div className="user-avatar">{initials}</div>
          {!isCollapsed && (
            <>
              <div className="user-info">
                <span className="user-name">{user?.username}</span>
                <span className="user-plan">{user?.email}</span>
              </div>
              <span className="user-chevron" aria-hidden="true">
                ›
              </span>
            </>
          )}
        </NavLink>

        <button type="button" className="logout-btn" title="Logout" aria-label="Logout" onClick={onLogout}>
          <LogoutIcon />
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
