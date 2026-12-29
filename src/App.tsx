import { LoaderCircle } from 'lucide-react';
import './styles/sitrep-split.css';
import { CircleUser, ClipboardList, FilePlus, FileText, House, Inbox, Map as MapIcon, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import type { AuthUser } from './lib/api';
import { useAuth } from './lib/auth';
import AppLayout, { type NavItem } from './layouts/AppLayout';
import Login from './pages/Login';
import FloodMap from './pages/FloodMap';
import ReportView from './pages/ReportView';
import Team from './pages/Team';
import BdrrmoDashboard from './pages/BdrrmoDashboard';
import Officers from './pages/Officers';
import PriorityList from './pages/PriorityList';
import MdrrmoDashboard from './pages/MdrrmoDashboard';
import SitrepArchive from './components/SitrepArchive';
import SitrepGenerator from './components/SitrepGenerator';
import SitrepReview from './components/SitrepReview';
import FieldReportSubmit from './components/field-reporter/FieldReportSubmit';
import FieldReportDetail from './components/field-reporter/FieldReportDetail';
import FieldReporterDashboard from './components/field-reporter/FieldReporterDashboard';
import Profile from './components/field-reporter/Profile';
import BdrrmoReportsInbox from './components/bdrrmo/BdrrmoReportsInbox';
import BarangaySitrep from './components/bdrrmo/BarangaySitrep';
import './App.css';

type Page = NavItem & { element: ReactNode };

const modulePaths: Record<string, string> = {
  Dashboard: '/dashboard',
  'Submit Field Report': '/field-reports/create',
  'My Reports': '/field-reports',
  Profile: '/profile',
};


function usePages(user: AuthUser, token: string): Page[] {
  const navigate = useNavigate();
  const location = useLocation();
  const reportTypeId = (location.state as { reportTypeId?: number } | null)?.reportTypeId;
  const profile: Page = {
    path: '/profile',
    label: 'My Profile',
    icon: <CircleUser size={18} />,
    element: <Profile token={token} user={user} onUpdated={() => window.location.reload()} />,
  };

  if (user.role === 'field_reporter') {
    return [
      {
        path: '/dashboard',
        label: 'Dashboard',
        icon: <House size={18} />,
        element: (
          <FieldReporterDashboard
            token={token}
            onOpenModule={(m: string, id?: number) =>
              navigate(modulePaths[m] ?? '/dashboard', { state: { reportTypeId: id } })
            }
          />
        ),
      },
      {
        path: '/field-reports/create',
        label: 'New Report',
        icon: <FilePlus size={18} />,
        element: <FieldReportSubmit token={token} initialReportTypeId={reportTypeId} />,
      },
      {
        path: '/field-reports',
        label: 'My Reports',
        icon: <FileText size={18} />,
        element: <FieldReportDetail token={token} />,
      },
      profile,
    ];
  }

  if (user.role === 'bdrrmo_officer') {
    return [
      { path: '/dashboard', label: 'Dashboard', icon: <House size={18} />, element: <BdrrmoDashboard token={token} /> },
      {
        path: '/bdrrmo/inbox',
        label: 'Reports Inbox',
        icon: <Inbox size={18} />,
        element: <BdrrmoReportsInbox token={token} />,
      },
      {
        path: '/bdrrmo/sitreps/generate',
        label: 'Generate SitRep',
        group: 'SitRep',
        icon: <ClipboardList size={18} />,
        element: <div key="generate" className="sitrep-generate"><BarangaySitrep token={token} /></div>,
      },
      {
        path: '/bdrrmo/sitreps',
        label: 'Barangay SitReps',
        group: 'SitRep',
        element: <div key="list" className="sitrep-list"><BarangaySitrep token={token} /></div>,
      },
      { path: '/bdrrmo/team', label: 'Team', icon: <Users size={18} />, element: <Team token={token} /> },
      profile,
    ];
  }

  const sitreps = 'SitRep';
  const priority = 'Monitoring';
  return [
    { path: '/dashboard', label: 'Dashboard', icon: <House size={18} />, element: <MdrrmoDashboard token={token} /> },
    { path: '/mdrrmo/map', label: 'Flood Map', icon: <MapIcon size={18} />, element: <FloodMap token={token} /> },
    {
      path: '/mdrrmo/sitreps',
      label: 'Barangay SitReps',
      group: sitreps,
      element: <SitrepReview token={token} />,
    },
    {
      path: '/sitreps',
      label: 'Municipal SitReps',
      group: sitreps,
      element: <SitrepArchive token={token} />,
    },
    {
      path: '/sitreps/generate',
      label: 'Generate SitRep',
      group: sitreps,
      element: <SitrepGenerator token={token} onOpenArchive={() => navigate('/sitreps')} />,
    },
    {
      path: '/mdrrmo/priority/evacuations',
      label: 'Evacuation List',
      group: priority,
      element: <PriorityList key="evacuations" token={token} kind="evacuations" />,
    },
    {
      path: '/mdrrmo/priority/vulnerable-residents',
      label: 'Vulnerable Residents',
      group: priority,
      element: <PriorityList key="vulnerable-residents" token={token} kind="vulnerable-residents" />,
    },
    {
      path: '/mdrrmo/priority/deepest-locations',
      label: 'Deepest Locations',
      group: priority,
      element: <PriorityList key="deepest-locations" token={token} kind="deepest-locations" />,
    },
    {
      path: '/mdrrmo/officers',
      label: 'BDRRMO Officers',
      icon: <Users size={18} />,
      element: <Officers token={token} />,
    },
    profile,
  ];
}

function SignedIn({ user, token }: { user: AuthUser; token: string }) {
  const pages = usePages(user, token);
  return (
    <Routes>
      <Route element={<AppLayout user={user} nav={pages} />}>
        {pages.map((page) => (
          <Route key={page.path} path={page.path === '/mdrrmo/officers' || page.path === '/bdrrmo/team' || page.path === '/bdrrmo/inbox' || page.path === '/bdrrmo/sitreps' ? page.path + '/*' : page.path} element={page.element} />
        ))}
        <Route path="/mdrrmo/reports/:id" element={<ReportView token={token} />} />
        {user.role === 'field_reporter' && (<Route path="/field-reports/:id" element={<FieldReportDetail token={token} />} />)}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  const { token, user, loading } = useAuth();

  if (loading) {
    return (
      <main className="loading-screen">
        <LoaderCircle size={20} className="fi-spin" aria-label="Loading" />
      </main>
    );
  }

  if (!user || !token) return <Login />;

  return (
    <BrowserRouter>
      <SignedIn user={user} token={token} />
    </BrowserRouter>
  );
}

