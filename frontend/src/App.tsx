import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { LocationProvider } from '@/context/LocationContext';
import { LanguageProvider } from '@/lib/i18n';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ErrorBoundary from '@/components/ErrorBoundary';
import GoogleTranslate from '@/components/GoogleTranslate';
import AiChatWidget from '@/components/AiChatWidget';
import { Spinner } from '@/components/ui';
import Home from '@/pages/Home';
import { About, Contact, Privacy, Terms } from '@/pages/InfoPages';

// Load the heavier pages on demand so the first screen appears faster.
const Weather = lazy(() => import('@/pages/Weather'));
const SeasonCrop = lazy(() => import('@/pages/SeasonCrop'));
const FertilizerGuide = lazy(() => import('@/pages/FertilizerGuide'));
const CropDisease = lazy(() => import('@/pages/CropDisease'));
const ReportProblem = lazy(() => import('@/pages/ReportProblem'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Account = lazy(() => import('@/pages/Account'));
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Jump to the top at once. Smooth scrolling here fought the new page's
    // layout and made navigation look like a scroll glitch.
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-4xl font-bold text-ink">Page not found</h1>
      <p className="mt-3 text-muted">The page you are looking for does not exist.</p>
      <Link to="/" className="btn-primary mt-8 inline-flex">Back to Home</Link>
    </div>
  );
}

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('km-sidebar-collapsed') === '1';
    } catch {
      return false;
    }
  });
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  useEffect(() => {
    if (!isMounted.current) return;
    try {
      localStorage.setItem('km-sidebar-collapsed', sidebarCollapsed ? '1' : '0');
    } catch {
      // Ignore storage errors (private mode, blocked storage).
    }
  }, [sidebarCollapsed]);

  return (
    <LanguageProvider>
      <AuthProvider>
        <LocationProvider>
        <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen bg-cream">
          <Header
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          />
          <div
            className={`min-h-screen flex flex-col transition-[padding] duration-300 ease-out ${
              sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'
            }`}
          >
            <main className="flex-1 pb-28 sm:pb-24">
              <ErrorBoundary>
              <Suspense fallback={<Spinner />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/weather" element={<Weather />} />
                <Route path="/season-crop" element={<SeasonCrop />} />
                <Route path="/fertilizer" element={<FertilizerGuide />} />
                <Route path="/disease" element={<CropDisease />} />
                <Route path="/report" element={<ReportProblem />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/account" element={<Account />} />
                <Route path="/expert-dashboard" element={<Dashboard />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              </Suspense>
              </ErrorBoundary>
            </main>
            <Footer />
            <GoogleTranslate />
            <AiChatWidget />
          </div>
        </div>
        </BrowserRouter>
        </LocationProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
