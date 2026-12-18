import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { LanguageProvider } from '@/lib/i18n';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AiChatWidget from '@/components/AiChatWidget';
import ErrorBoundary from '@/components/ErrorBoundary';
import GoogleTranslate from '@/components/GoogleTranslate';
import VideoGallery from '@/pages/VideoGallery';
import Home from '@/pages/Home';
import Weather from '@/pages/Weather';
import SeasonCrop from '@/pages/SeasonCrop';
import FertilizerGuide from '@/pages/FertilizerGuide';
import CropDisease from '@/pages/CropDisease';
import ReportProblem from '@/pages/ReportProblem';
import Dashboard from '@/pages/Dashboard';
import Account from '@/pages/Account';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import { About, Contact, Privacy, Terms } from '@/pages/InfoPages';
import { Link } from 'react-router-dom';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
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
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col">
          <Header />
          <main className="flex-1">
            <ErrorBoundary>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/weather" element={<Weather />} />
              <Route path="/season-crop" element={<SeasonCrop />} />
              <Route path="/fertilizer" element={<FertilizerGuide />} />
              <Route path="/disease" element={<CropDisease />} />
              <Route path="/report" element={<ReportProblem />} />
              <Route path="/video-gallery" element={<VideoGallery />} />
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
            </ErrorBoundary>
          </main>
          <Footer />
          <AiChatWidget />
          <GoogleTranslate />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
