import { Bell, Pin, PinOff, ChevronDown, ChevronsLeft, ChevronsRight, ChevronUp, CircleUser, ClipboardList, FileText, Flag, LoaderCircle, LogOut, Search , Clock} from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import type { AuthUser } from '../lib/api';
import { useAuth } from '../lib/auth';
import '../styles/sidebar.css';

export interface NavItem {
  path: string;
  label: string;
  icon?: ReactNode;
  group?: string;
  section?: string;
}

const roleLabels: Record<AuthUser['role'], string> = {
  field_reporter: 'Field Reporter',
  bdrrmo_officer: 'BDRRMO Officer',
  mdrrmo_officer: 'MDRRMO Officer',
  administrator: 'Administrator',
};

const groupIcons: Record<string, ReactNode> = {
  SitRep: <ClipboardList size={18} />,
  'Monitoring': <Flag size={18} />,
};

function formatPhTime(): string {
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(new Date());
}

function formatPhDate(): string {
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(new Date());
}
export default function AppLayout({ user, nav: allNav }: { user: AuthUser; nav: NavItem[] }) {
  const [pageHeading, setPageHeading] = useState<{ base: string; sub: string }>({ base: 'New Report', sub: '' });

  const [phTime, setPhTime] = useState(() => formatPhTime());
  const [phDate, setPhDate] = useState(() => formatPhDate());
  useEffect(() => {
    const id = setInterval(() => {
      setPhTime(formatPhTime());
      setPhDate(formatPhDate());
    }, 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ base?: string; sub?: string; title?: string }>).detail;
      if (detail?.base !== undefined) {
        setPageHeading({ base: detail.base || 'New Report', sub: detail.sub || '' });
      } else if (detail?.title) {
        const parts = detail.title.split('\\').map((s) => s.trim());
        setPageHeading({ base: parts[0] || 'New Report', sub: parts.slice(1).join(' \\ ') || '' });
      }
    };
    window.addEventListener('fi:page-heading', handler);
    return () => window.removeEventListener('fi:page-heading', handler);
  }, []);

  useEffect(() => {
    const btn = document.getElementById('fi-global-back-button') as HTMLButtonElement | null;
    const onVis = (e: Event) => {
      const detail = (e as CustomEvent<{ visible?: boolean }>).detail;
      if (btn) btn.style.display = detail?.visible ? 'inline-flex' : 'none';
    };
    const onClick = () => window.dispatchEvent(new CustomEvent('fi:back'));
    window.addEventListener('fi:back-available', onVis);
    btn?.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('fi:back-available', onVis);
      btn?.removeEventListener('click', onClick);
    };
  }, []);
  useEffect(() => {
    const close = (e: Event) => {
      const panel = document.querySelector<HTMLDetailsElement>('details.fi-notify');
      if (!panel?.open) return;
      if (e instanceof KeyboardEvent) {
        if (e.key !== 'Escape') return;
      } else if (panel.contains(e.target as Node)) {
        return;
      }
      panel.open = false;
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);

  const { logout } = useAuth();
  const nav = useMemo(() => allNav.filter((item) => !/profile/i.test(item.label)), [allNav]);
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pinned, setPinned] = useState(() => localStorage.getItem('floodintel_sidebar_pinned') !== 'false');
  const [hovered, setHovered] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 960px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 960px)');
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const collapsed = !isMobile && !pinned && !hovered;
  const togglePin = () => {
    localStorage.setItem('floodintel_sidebar_pinned', String(!pinned));
    setPinned(!pinned);
  };
const [search, setSearch] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const initial = user.name.trim().charAt(0).toUpperCase() || 'U';
  const current = nav.find((item) => item.path === pathname)
    ?? nav.find((item) => pathname.startsWith(item.path + '/'));

  const isReport = /^\/field-reports\/\d+$/.test(pathname);
  const lastPart = pathname.split('/').pop() ?? '';
  const crumbs: { label: string; to?: string }[] = [];
  if (pathname === '/field-reports/create') {
    crumbs.push({ label: pageHeading.base });
    if (pageHeading.sub) crumbs.push({ label: pageHeading.sub });
  } else if (isReport) {
    crumbs.push({ label: 'My Reports', to: '/field-reports' }, { label: 'Report #' + lastPart });
  } else if (pathname.startsWith('/mdrrmo/reports/')) {
    crumbs.push({ label: 'Dashboard', to: '/dashboard' }, { label: 'Report #' + lastPart });
  } else if (pathname === '/profile') {
    crumbs.push({ label: 'My Profile' });
  } else if (current && current.path !== pathname) {
    const action = lastPart === 'new' ? 'Add' : lastPart === 'edit' ? 'Edit' : current.path === '/bdrrmo/inbox' ? 'Report #' + lastPart : 'Details';
    crumbs.push({ label: current.label, to: current.path }, { label: action });
  } else {
    if (current?.group) crumbs.push({ label: current.group });
    crumbs.push({ label: current?.label ?? 'Dashboard' });
  }

  if (/^\/bdrrmo\/sitreps\/\d+$/.test(pathname)) {
    crumbs.splice(0, crumbs.length,
      { label: 'SitRep' },
      { label: 'Barangay SitReps', to: '/bdrrmo/sitreps' },
      { label: 'Details' },
    );
  }

  if (/^\/bdrrmo\/inbox\/\d+$/.test(pathname)) {
    crumbs.splice(0, crumbs.length,
      { label: 'Reports Inbox', to: '/bdrrmo/inbox' },
      { label: 'Report #' + lastPart },
    );
  }

  useEffect(() => {
    if (pathname === '/field-reports/create') return;
    const btn = document.getElementById('fi-global-back-button');
    if (btn) btn.style.display = isReport || /^\/bdrrmo\/(inbox|sitreps)\/\d+$/.test(pathname) ? 'inline-flex' : 'none';
  }, [pathname, isReport]);
  const closeMobile = () => {
    setMobileOpen(false);
    setAccountOpen(false);
  };

  const filteredNav = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return nav;

    return nav.filter((item) =>
      item.label.toLowerCase().includes(query)
      || (item.group ?? '').toLowerCase().includes(query)
      || (item.section ?? '').toLowerCase().includes(query),
    );
  }, [nav, search]);

  const railItems = useMemo(
    () => nav.filter((item, index) =>
      !item.group || nav.findIndex((candidate) => candidate.group === item.group) === index,
    ),
    [nav],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setAccountOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const renderNavigation = () => {
    const renderedGroups = new Set<string>();

    return filteredNav.map((item) => {
      if (item.group) {
        if (renderedGroups.has(item.group)) return null;
        renderedGroups.add(item.group);

        const children = filteredNav.filter((candidate) => candidate.group === item.group);
        const groupActive = children.some((child) =>
          pathname === child.path || pathname.startsWith(child.path + '/'),
        );
return (
          <details
            key={item.group}
            className="fi-nav-group"
            open={groupActive || undefined}
            onPointerEnter={(e) => { if (!isMobile && e.pointerType === 'mouse') e.currentTarget.open = true; }}
            onPointerLeave={(e) => { if (!isMobile && e.pointerType === 'mouse') e.currentTarget.open = groupActive; }}
          >
            <summary title={item.group}
              onClick={(e) => { if (!isMobile && e.detail > 0 && window.matchMedia('(hover: hover)').matches) e.preventDefault(); }}>
              <span className="fi-nav-icon">{groupIcons[item.group] ?? <FileText size={18} />}</span>
              <span className="fi-nav-text">{item.group}</span>
              <span className="fi-nav-chevron" />
            </summary>
            <div className="fi-subnav">
              {children.map((child) => (
                <NavLink
                  key={child.path}
                  to={child.path}
                  end={child.path !== '/bdrrmo/sitreps' || !/^\/bdrrmo\/sitreps\/\d+$/.test(pathname)}
                  onClick={closeMobile}
                >
                  {child.label}
                </NavLink>
              ))}
            </div>
          </details>
        );
      }
return (
        <div className="fi-nav-entry" key={item.path}>
          {item.section && (
            <div className="fi-sidebar-label">{item.section}</div>
          )}
          <NavLink
            to={item.path}
            end={item.path !== '/mdrrmo/officers' && item.path !== '/bdrrmo/team' && item.path !== '/bdrrmo/inbox' && !(isReport && item.path === '/field-reports')}
            onClick={closeMobile}
            title={item.label}
          >
            <span className="fi-nav-icon">{item.icon ?? '•'}</span>
            <span className="fi-nav-text">{item.label}</span>
          </NavLink>
        </div>
      );
    });
  };
  // Close mobile sidebar when clicking outside
  useEffect(() => {
    if (!mobileOpen) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const sidebar = document.getElementById('fi-sidebar');
      if (sidebar?.contains(target)) return;
      if (target.closest('.fi-menu-toggle')) return;
      setMobileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [mobileOpen]);
return (
    <div className="fi-layout">
      {mobileOpen && (
        <button
          type="button"
          className="fi-sidebar-backdrop"
          aria-label="Close navigation"
          onClick={closeMobile}
        />
      )}

      <aside
        className={[
          'fi-sidebar',
          collapsed ? 'fi-sidebar-collapsed' : '',
          mobileOpen ? 'fi-sidebar-open' : '',
        ].filter(Boolean).join(' ')}
        id="fi-sidebar"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="fi-icon-rail">
          <Link
            to="/dashboard"
            className="fi-rail-brand"
            aria-label="FloodIntel dashboard"
            title="FloodIntel"
            onClick={closeMobile}
          >
            F
          </Link>

          <div className="fi-rail-divider" />

          <nav className="fi-rail-nav" aria-label="Quick navigation">
            {railItems.map((item) => {
              const target = item.group
                ? nav.find((candidate) => candidate.group === item.group)?.path ?? item.path
                : item.path;
              const active = item.group ? current?.group === item.group : current?.path === item.path;
return (
                <Link
                  key={item.group ?? item.path}
                  to={target}
                  className={active ? 'fi-rail-link is-active' : 'fi-rail-link'}
                  title={item.group ?? item.label}
                  aria-label={item.group ?? item.label}
                  onClick={closeMobile}
                >
                  {item.group ? groupIcons[item.group] ?? <FileText size={18} /> : item.icon ?? '•'}
                </Link>
              );
            })}
          </nav>

          <Link
            to="/profile"
            className={pathname === '/profile' ? 'fi-user-avatar fi-rail-profile is-active' : 'fi-user-avatar fi-rail-profile'}
            title="My Profile"
            aria-label="My Profile"
          >
            {initial}
          </Link>

          
        </div>

        <div className="fi-sidebar-panel">
          <div className="fi-brand-row">
            <div className="fi-brand" aria-label="FloodIntel" style={{ cursor: 'default', pointerEvents: 'none' }}>
              <span className="fi-brand-mark">F</span>
              <span className="fi-brand-text">
                <strong>FloodIntel</strong>
              </span>
            </div>
            <button
              type="button"
              className="fi-panel-collapse"
              onClick={() => window.matchMedia('(max-width: 960px)').matches ? setMobileOpen(false) : togglePin()}
              aria-label={pinned ? 'Unpin sidebar' : 'Keep sidebar open'}
              title={pinned ? 'Unpin sidebar' : 'Keep sidebar open'}
            >
              <span className="fi-icon-desktop">{pinned ? <PinOff size={16} /> : <Pin size={16} />}</span>
              <span className="fi-icon-mobile"><ChevronsLeft size={16} /></span>
            </button>
          </div>

          <label className="fi-sidebar-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search navigation"
              aria-label="Search navigation"
            />
            <kbd>/</kbd>
          </label>

          <nav className="fi-nav" aria-label="Main navigation">
            {renderNavigation()}
            {filteredNav.length === 0 && (
              <div className="fi-nav-empty">No matching navigation items.</div>
            )}
          </nav>

          <div
            className="fi-sidebar-account"
            onPointerEnter={(e) => { if (!isMobile && e.pointerType === 'mouse') setAccountOpen(true); }}
            onPointerLeave={(e) => { if (!isMobile && e.pointerType === 'mouse') setAccountOpen(false); }}
          >
            <button
              type="button"
              className="fi-account-trigger"
              aria-expanded={accountOpen}
              onClick={(e) => {
                const mouse = !isMobile && e.detail > 0 && window.matchMedia('(hover: hover)').matches;
                setAccountOpen((value) => (mouse ? true : !value));
              }}
            >
              <span className="fi-user-avatar">{initial}</span>
              <span className="fi-user-details">
                <strong>{user.name}</strong>
                <small>{roleLabels[user.role]}</small>
              </span>
              <span className="fi-account-chevron">{accountOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</span>
            </button>

            {accountOpen && (
              <div className="fi-account-menu">
                <Link to="/profile" onClick={() => {
                  setAccountOpen(false);
                  closeMobile();
                }}>
                  <CircleUser size={16} aria-hidden="true" />
                  My Profile
                </Link>
                <button type="button" disabled={signingOut} aria-busy={signingOut} onClick={async () => {
                  setSigningOut(true);
                  try {
                    await logout();
                  } catch {
                    setSigningOut(false);
                    window.alert('Sign out failed. Please try again.');
                  }
                }}>
                  {signingOut
                    ? <LoaderCircle size={16} className="fi-spin" aria-hidden="true" />
                    : <LogOut size={16} aria-hidden="true" />}
                  {signingOut ? 'Signing out…' : 'Sign Out'}
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="fi-main">
        <header className="fi-header">
          <div className="fi-header-left">
            <button
              type="button"
              className="fi-menu-toggle"
              aria-label="Toggle navigation"
              aria-controls="fi-sidebar"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((value) => !value)}
            ><ChevronsRight size={18} /></button>
            
          <button
            type="button"
            id="fi-global-back-button"
            className="fi-panel-collapse"
            aria-label="Back"
            title="Back"
            style={{ display: 'none', color: '#6b7280' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-left" aria-hidden="true">
              <path d="m15 18-6-6 6-6"></path>
            </svg>
          </button>
          <div className="fi-page-heading"><h1 id="fi-page-heading-title">
                {crumbs.map((crumb, index) => (
                  <span key={crumb.label}>
                    {index > 0 && <span style={{ color: '#6b7280', margin: '0 0.4rem' }}>\</span>}
                    {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : crumb.label}
                  </span>
                ))}
              </h1></div>
          </div>

          <div className="fi-header-right">
            <span className="fi-header-datetime" title="Philippine Standard Time">
              <Clock size={18} strokeWidth={2} className="lucide lucide-clock" aria-hidden="true" />
              <span className="fi-header-time">{phTime}</span>
              <span className="fi-header-date">{phDate}</span>
            </span>
            <details className="fi-notify">
              <summary aria-label="Notifications" title="Notifications">
                <Bell size={18} aria-hidden="true" />
              </summary>
              <div className="fi-notify-panel">No notifications yet</div>
            </details>
          </div>
        </header>

        <section
          className={pathname === '/mdrrmo/map' ? 'fi-content fi-content-full' : 'fi-content'}
          onClick={closeMobile}
        >
          <Outlet />
        </section>

        <footer className="fi-footer">
          <span>FloodIntel</span>
          <span>{user.role === 'bdrrmo_officer' ? 'Barangay' : 'Municipal'} Disaster Monitoring &amp; Reporting System</span>
        </footer>
      </main>
    </div>
  );
}








