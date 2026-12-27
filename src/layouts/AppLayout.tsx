import { Bell } from 'lucide-react';
import type { ReactNode } from 'react';
import { ChevronDown, ChevronUp, ChevronsLeft, ChevronsRight, ClipboardList, FileText, Flag, Menu, Search } from 'lucide-react';
import { CircleUser, LoaderCircle, LogOut } from 'lucide-react';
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
  'Priority Monitoring': <Flag size={18} />,
};

export default function AppLayout({ user, nav: allNav }: { user: AuthUser; nav: NavItem[] }) {
  const { logout } = useAuth();
  const nav = useMemo(() => allNav.filter((item) => !/profile/i.test(item.label)), [allNav]);
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const initial = user.name.trim().charAt(0).toUpperCase() || 'U';
  const current = nav.find((item) => item.path === pathname)
    ?? nav.find((item) => pathname.startsWith(item.path + '/'));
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
          >
            <summary title={item.group}>
              <span className="fi-nav-icon">{groupIcons[item.group] ?? <FileText size={18} />}</span>
              <span className="fi-nav-text">{item.group}</span>
              <span className="fi-nav-chevron" />
            </summary>
            <div className="fi-subnav">
              {children.map((child) => (
                <NavLink
                  key={child.path}
                  to={child.path}
                  end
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
            end={item.path !== '/mdrrmo/officers' && item.path !== '/bdrrmo/team'}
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

          <div className="fi-rail-bottom">
            <button
              type="button"
              className="fi-rail-collapse"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
            </button>
          </div>
        </div>

        <div className="fi-sidebar-panel">
          <div className="fi-brand-row">
            <Link to="/dashboard" className="fi-brand" onClick={closeMobile}>
              <span className="fi-brand-mark">F</span>
              <span className="fi-brand-text">
                <strong>FloodIntel</strong>
              </span>
            </Link>
            <button
              type="button"
              className="fi-panel-collapse"
              onClick={() => window.matchMedia('(max-width: 960px)').matches ? setMobileOpen(false) : setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            ><ChevronsLeft size={16} /></button>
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

          <div className="fi-sidebar-account">
            <button
              type="button"
              className="fi-account-trigger"
              aria-expanded={accountOpen}
              onClick={() => setAccountOpen((value) => !value)}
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
            ><Menu size={18} /></button>
            <div className="fi-page-heading">
              <h1>{current?.label ?? (pathname === '/profile' ? 'My Profile' : 'Dashboard')}</h1>
            </div>
          </div>

          <div className="fi-header-right">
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
