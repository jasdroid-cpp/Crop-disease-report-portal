import { Globe, ChevronDown } from 'lucide-react';
import { LANGUAGES, useLanguage, type LanguageCode } from '@/lib/i18n';

export default function LanguageSelector({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useLanguage();

  return (
    <div className={`notranslate relative inline-flex items-center ${className}`} data-keep-original>
      <Globe className="absolute left-2.5 w-4 h-4 text-primary-700 pointer-events-none" />
      <select
        aria-label={t('language')}
        title={t('language')}
        value={lang}
        onChange={(e) => setLang(e.target.value as LanguageCode)}
        className="appearance-none max-w-[170px] rounded-lg border border-gray-200 bg-white pl-8 pr-7 py-2 text-xs font-medium text-ink hover:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/30 cursor-pointer"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} title={`${l.englishName} - ${l.states}`}>
            {l.nativeName}
          </option>
        ))}
      </select>
      <ChevronDown className="absolute right-2 w-3.5 h-3.5 text-muted pointer-events-none" />
    </div>
  );
}
