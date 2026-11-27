import { useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Database,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Moon,
  Palette,
  QrCode,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteData } from '../context/SiteDataContext';
import { AdminDataProvider, useAdminData } from '../context/AdminDataContext';
import { seedInitialContentToFirestore } from '../services/firestoreService';
import { buildPublicProfileUrl } from '../utils/validation';
import { QrCodeModal } from '../components/QrCodeModal';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/admin/profile', label: 'Profile', icon: User, exact: false },
  { to: '/admin/links', label: 'Links', icon: Link2, exact: false },
  { to: '/admin/media', label: 'Media Library', icon: ImageIcon, exact: false },
  { to: '/admin/theme', label: 'Theme Settings', icon: Palette, exact: false },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3, exact: false },
  { to: '/admin/settings', label: 'Settings & Backup', icon: Settings, exact: false },
];

function AdminShellInner() {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleDarkMode, refreshPublicData } = useSiteData();
  const { profile, general, isDatabaseSeeded, loading, refreshAdminData } = useAdminData();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || NAV_ITEMS[0];

  const publicUrl = buildPublicProfileUrl(
    typeof window !== 'undefined' ? window.location.origin : 'https://linkwazzandvenn.vercel.app',
    general.customDomain,
    profile.profileSlug
  );

  const handleSeedDatabase = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      await seedInitialContentToFirestore();
      await Promise.all([refreshAdminData(), refreshPublicData()]);
      setSeedMessage('Starter Wazz & Venn profile, links, and media saved to Firestore.');
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Failed to initialize starter content.');
    } finally {
      setSeeding(false);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800">
        <Link to="/admin" className="flex items-center gap-2.5 font-bold text-[#172B4D] dark:text-[#F1F5F9]">
          <span className="w-8 h-8 rounded-xl bg-[#6EB4FF] text-white flex items-center justify-center text-xs font-bold">
            WV
          </span>
          <span className="truncate text-sm">LinkWazzAndVenn</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Admin Navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = item.exact
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileNavOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#E6F2FF] dark:bg-[#6EB4FF]/15 text-[#1D6FD8] dark:text-[#A8D5FF]'
                  : 'text-[#64748B] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-[#172B4D] dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
        <div className="px-2">
          <p className="text-xs font-medium text-[#172B4D] dark:text-slate-200 truncate">
            {user?.email || 'Admin'}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-slate-500">
            Authenticated Owner
          </p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-900 text-sm font-medium text-[#64748B] dark:text-slate-300 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F9FF] dark:bg-[#0B1220] text-[#172B4D] dark:text-[#F1F5F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white dark:bg-[#111C2E] border-r border-[#D6E8FF] dark:border-slate-800 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/50 backdrop-blur-xs flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-68 bg-white dark:bg-[#111C2E] h-full shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#111C2E]/90 backdrop-blur-md border-b border-[#D6E8FF] dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-[#172B4D] dark:text-slate-200 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
                <span>Admin</span>
                <span aria-hidden="true">/</span>
                <span className="font-medium text-[#172B4D] dark:text-slate-200 truncate">
                  {currentNav.label}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-[#172B4D] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label="Generate Public QR Code"
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6EB4FF] text-sm font-medium text-[#172B4D] dark:text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <QrCode className="w-4 h-4 text-[#6EB4FF]" />
              <span className="hidden sm:inline">QR Code</span>
            </button>

            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 rounded-xl bg-[#6EB4FF] hover:bg-[#58A3F7] text-white text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>View Public Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {!loading && !isDatabaseSeeded && (
            <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#6EB4FF]/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E6F2FF] dark:bg-slate-800 flex items-center justify-center text-[#6EB4FF] shrink-0">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
                    Firestore is ready for your first save
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    Currently displaying starter Wazz &amp; Venn defaults. Save starter content to Firestore so you can customize every link and photo.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedDatabase}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#6EB4FF] hover:bg-[#58A3F7] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {seeding ? 'Saving...' : 'Initialize Starter Data'}
              </button>
            </div>
          )}

          {seedMessage && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
              {seedMessage}
            </div>
          )}

          <Outlet />
        </main>
      </div>

      <QrCodeModal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        publicUrl={publicUrl}
        displayName={profile.displayName}
      />
    </div>
  );
}

export function AdminLayout() {
  const { user, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F9FF] dark:bg-[#0B1220] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-3 border-[#6EB4FF] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <AdminDataProvider>
      <AdminShellInner />
    </AdminDataProvider>
  );
}
