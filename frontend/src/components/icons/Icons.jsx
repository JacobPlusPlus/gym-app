const Icon = ({ size = 20, strokeWidth = 2, children, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...props}
  >
    {children}
  </svg>
);

export function DashboardIcon(props) {
  return (
    <Icon strokeWidth={1.8} {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
    </Icon>
  );
}

export function WorkoutIcon(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2" />
      <path d="M10 2h4" />
      <path d="M12 2v3" />
      <path d="m19 6 1.5-1.5" />
    </Icon>
  );
}

export function ExercisesIcon(props) {
  return (
    <Icon {...props}>
      <path d="M6.5 6.5v11" />
      <path d="M17.5 6.5v11" />
      <path d="M3 9v6" />
      <path d="M21 9v6" />
      <path d="M3 12h18" />
    </Icon>
  );
}

export function ReportsIcon(props) {
  return (
    <Icon {...props}>
      <path d="M3 3v18h18" />
      <path d="M18 17V9" />
      <path d="M13 17V5" />
      <path d="M8 17v-3" />
    </Icon>
  );
}

export function ProfileIcon(props) {
  return (
    <Icon {...props}>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </Icon>
  );
}

export function SettingsIcon(props) {
  return (
    <Icon strokeWidth={1.8} {...props}>
      <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
      <path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l1.5-1.2-1.5-2.6-1.8.7a7.6 7.6 0 0 0-2.6-1.5L14.7 4h-5.4l-.3 1.9a7.6 7.6 0 0 0-2.6 1.5l-1.8-.7-1.5 2.6 1.5 1.2a7.6 7.6 0 0 0 0 3l-1.5 1.2 1.5 2.6 1.8-.7a7.6 7.6 0 0 0 2.6 1.5l.3 1.9h5.4l.3-1.9a7.6 7.6 0 0 0 2.6-1.5l1.8.7 1.5-2.6-1.5-1.2Z" />
    </Icon>
  );
}

export function FeedbackIcon(props) {
  return (
    <Icon strokeWidth={1.8} {...props}>
      <path d="M20.5 12a8.5 8.5 0 0 1-12.3 7.6L3.5 21l1.4-4.6A8.5 8.5 0 1 1 20.5 12Z" />
      <path d="M8.5 10.5h7" />
      <path d="M8.5 14h4.5" />
    </Icon>
  );
}

export function LogoutIcon(props) {
  return (
    <Icon {...props}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </Icon>
  );
}

export function GymAppIcon({ size = 25, className = 'gym-logo-icon', ...props }) {
  return (
    <Icon size={size} strokeWidth={2.2} stroke="var(--accent)" className={className} {...props}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <line x1="7" y1="7" x2="7" y2="17" />
      <line x1="17" y1="7" x2="17" y2="17" />
      <line x1="4" y1="9" x2="4" y2="15" />
      <line x1="20" y1="9" x2="20" y2="15" />
    </Icon>
  );
}

export function ChevronLeftIcon({ size = 14, ...props }) {
  return (
    <Icon size={size} strokeWidth={2.2} {...props}>
      <polyline points="15 18 9 12 15 6" />
    </Icon>
  );
}

export function DashboardBannerIcon(props) {
  return (
    <Icon {...props}>
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </Icon>
  );
}
