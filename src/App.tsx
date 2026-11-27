import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { SiteDataProvider } from './context/SiteDataContext';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminLayout } from './components/AdminLayout';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminProfilePage } from './pages/admin/AdminProfilePage';
import { AdminLinksPage } from './pages/admin/AdminLinksPage';
import { AdminMediaPage } from './pages/admin/AdminMediaPage';
import { AdminThemePage } from './pages/admin/AdminThemePage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SiteDataProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Profile Routes */}
              <Route path="/" element={<PublicProfilePage />} />

              {/* Admin Auth & Protected Dashboard Routes */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminOverviewPage />} />
                <Route path="profile" element={<AdminProfilePage />} />
                <Route path="links" element={<AdminLinksPage />} />
                <Route path="media" element={<AdminMediaPage />} />
                <Route path="theme" element={<AdminThemePage />} />
                <Route path="analytics" element={<AdminAnalyticsPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>

              {/* Single Shared Profile Custom Slug Route */}
              <Route path="/:slug" element={<PublicProfilePage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SiteDataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
