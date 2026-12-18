import { Link } from 'react-router-dom';
import { Sprout, Mail, Phone, MapPin } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';

const QUICK_LINKS = [
  { to: '/', key: 'navHome' },
  { to: '/weather', key: 'navWeather' },
  { to: '/season-crop', key: 'navSeason' },
  { to: '/fertilizer', key: 'navFertilizer' },
  { to: '/disease', key: 'navDisease' },
  { to: '/report', key: 'navReport' },
  { to: '/video-gallery', key: 'navVideoGallery' },
] as const;

const INFO_LINKS = [
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms of Use' },
];

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="bg-primary-900 text-primary-100 mt-auto">
      <div className="container-page py-12 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/10">
              <Sprout className="w-6 h-6 text-accent-400" />
            </span>
            <span className="text-lg font-bold text-white">KrishiMitra</span>
          </div>
          <p className="text-sm leading-relaxed text-primary-100/90">
            Your Farming Support Partner - accessible farming information, weather, seasonal crops, disease
            guidance and expert support for every farmer.
          </p>
        </div>

        <div>
          <h3 className="text-white font-semibold mb-4">Quick Links</h3>
          <ul className="space-y-2.5">
            {QUICK_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="text-sm hover:text-accent-400 transition-colors">{t(l.key)}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-white font-semibold mb-4">Information</h3>
          <ul className="space-y-2.5">
            {INFO_LINKS.map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="text-sm hover:text-accent-400 transition-colors">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-white font-semibold mb-4">Contact</h3>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-accent-400" /> support@krishimitra.in
            </li>
            <li className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-accent-400" /> 1800-123-4567 (toll free)
            </li>
            <li className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-accent-400 mt-0.5" />
              <span>KrishiMitra Agri Support Centre, Pune, Maharashtra 411001</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-primary-100/70">
          <p>© {new Date().getFullYear()} KrishiMitra. Demonstration prototype for educational purposes.</p>
          <p>Guidance content is general information - always confirm with your local agriculture officer.</p>
        </div>
      </div>
    </footer>
  );
}
