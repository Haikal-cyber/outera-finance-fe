/** Ikon nav top-level — SVG verbatim dari desain Wonder (artboard psi.*).
 * Body memakai currentColor → ikut warna state (muted / aksen saat aktif);
 * aksen internal (#B8D0FD/#E4EDFF/#FF9F2E/#DDE7FF) tetap seperti desain. */
export interface NavIconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

function I({ size = 17, className, children }: NavIconProps & { children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="currentColor"
      stroke="none"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function IconDashboard(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="12" cy="21.9" rx="8" ry="1.3" fill="#DDE7FF" />
      <path d="M4 10.5 12 3.8l8 6.7V19a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 19z" />
      <rect x="4.8" y="10.6" width="14.4" height="2.3" rx="1.15" fill="#B8D0FD" />
      <circle cx="7.4" cy="13.4" r="1.15" fill="#B8D0FD" />
      <circle cx="12" cy="13.4" r="1.15" fill="#B8D0FD" />
      <circle cx="16.6" cy="13.4" r="1.15" fill="#B8D0FD" />
      <rect x="8.2" y="15.3" width="3.4" height="5.3" rx="0.9" fill="#E4EDFF" />
      <rect x="13" y="15.3" width="3" height="3" rx="0.9" fill="#E4EDFF" />
    </I>
  );
}

export function IconSales(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="12" cy="22.1" rx="7.2" ry="1.3" fill="#DDE7FF" />
      <path d="M8.5 8V6.3a3.5 3.5 0 0 1 7 0V8" stroke="currentColor" strokeWidth="2.1" fill="none" />
      <path d="M5.5 8h13l.9 11.2a1.9 1.9 0 0 1-1.9 2H6.5a1.9 1.9 0 0 1-1.9-2z" />
      <path
        d="M12 11.6v5.4M9.8 14l2.2-2.2 2.2 2.2"
        stroke="#E4EDFF"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </I>
  );
}

export function IconPurchases(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="12" cy="22.1" rx="7.2" ry="1.3" fill="#DDE7FF" />
      <path d="M8.5 8V6.3a3.5 3.5 0 0 1 7 0V8" stroke="currentColor" strokeWidth="2.1" fill="none" />
      <path d="M5.5 8h13l.9 11.2a1.9 1.9 0 0 1-1.9 2H6.5a1.9 1.9 0 0 1-1.9-2z" />
      <path
        d="M12 17v-5.4M9.8 14.4l2.2 2.2 2.2-2.2"
        stroke="#E4EDFF"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </I>
  );
}

export function IconExpenses(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="11.5" cy="21.7" rx="7" ry="1.3" fill="#DDE7FF" />
      <rect x="4.5" y="3" width="13" height="17.5" rx="1.9" />
      <rect x="7" y="6.4" width="6.5" height="1.9" rx="0.95" fill="#E4EDFF" />
      <rect x="7" y="9.6" width="4.5" height="1.9" rx="0.95" fill="#B8D0FD" />
      <circle cx="16.8" cy="17.4" r="4.1" fill="#FF9F2E" />
      <circle cx="16.8" cy="17.4" r="2.1" fill="#FFD9A8" />
    </I>
  );
}

export function IconInventory(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="12" cy="22.2" rx="7.4" ry="1.3" fill="#DDE7FF" />
      <path d="M12 2.6 20.7 7.4v8.9L12 21l-8.7-4.7V7.4z" />
      <path d="M12 2.6 20.7 7.4 12 12.1 3.3 7.4z" fill="#B8D0FD" />
      <line x1="12" y1="12.1" x2="12" y2="21" stroke="#E4EDFF" strokeWidth="1.5" />
      <path d="M7.6 4.9 16.4 9.9" stroke="#1D5AFF" strokeWidth="2.3" strokeLinecap="round" />
    </I>
  );
}

export function IconCashBank(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="12" cy="22" rx="7.6" ry="1.3" fill="#DDE7FF" />
      <circle cx="8" cy="5.6" r="2.9" fill="#FF9F2E" />
      <circle cx="8" cy="5.6" r="1.5" fill="#FFD9A8" />
      <rect x="3" y="7.4" width="18" height="12.4" rx="2.4" />
      <rect x="14.2" y="11.4" width="6.8" height="4.8" rx="1.4" fill="#B8D0FD" />
      <circle cx="16.9" cy="13.8" r="1.15" fill="#E4EDFF" />
    </I>
  );
}

export function IconAccounting(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="12" cy="21.9" rx="6.6" ry="1.3" fill="#DDE7FF" />
      <rect x="5.5" y="2.8" width="12.8" height="18.2" rx="1.8" />
      <rect x="6.6" y="2.8" width="1.7" height="18.2" fill="#B8D0FD" />
      <path d="M12.8 2.8h3v6.4l-1.5-1.25-1.5 1.25z" fill="#FF9F2E" />
      <rect x="10.8" y="11.6" width="5.4" height="1.7" rx="0.85" fill="#E4EDFF" />
      <rect x="10.8" y="14.4" width="3.8" height="1.7" rx="0.85" fill="#B8D0FD" />
    </I>
  );
}

export function IconReports(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="12" cy="21.9" rx="6.8" ry="1.3" fill="#DDE7FF" />
      <rect x="5" y="3.2" width="14" height="17.6" rx="2.1" />
      <rect x="8.1" y="13.4" width="2.4" height="4.4" rx="0.85" fill="#B8D0FD" />
      <rect x="10.9" y="10.4" width="2.4" height="7.4" rx="0.85" fill="#E4EDFF" />
      <rect x="13.7" y="7.4" width="2.4" height="10.4" rx="0.85" fill="#E4EDFF" />
      <circle cx="16.9" cy="5.4" r="1.55" fill="#FF9F2E" />
    </I>
  );
}

export function IconSettings(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="12" cy="21.9" rx="7.4" ry="1.3" fill="#DDE7FF" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      <circle cx="12" cy="12" r="2.6" fill="#B8D0FD" />
    </I>
  );
}

export function IconProducts(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="12" cy="22.1" rx="7.2" ry="1.3" fill="#DDE7FF" />
      <path d="M4 4h7.2l8.8 8.8-7.4 7.4L4 11.6V4z" />
      <circle cx="7.7" cy="7.7" r="1.4" fill="#E4EDFF" />
    </I>
  );
}

export function IconContacts(p: NavIconProps) {
  return (
    <I {...p}>
      <ellipse cx="12" cy="22" rx="7.8" ry="1.3" fill="#DDE7FF" />
      <circle cx="9.3" cy="7.6" r="4" />
      <path d="M17.5 20.9v-1.7a4.5 4.5 0 0 0-4.5-4.5H6.1a4.5 4.5 0 0 0-4.5 4.5v1.7z" />
      <circle cx="16.9" cy="8.1" r="2.9" fill="#B8D0FD" />
      <path d="M15.8 15.2a3.7 3.7 0 0 1 3.5 3.6v2.1h3.2v-2.3a6 6 0 0 0-5.5-5.9z" fill="#B8D0FD" />
    </I>
  );
}
