import { useState } from 'react';
import { MapPin, LocateFixed, Check } from 'lucide-react';
import { useLocationContext } from '@/context/LocationContext';
import { useLanguage } from '@/lib/i18n';
import { STATES, DISTRICTS } from '@/data/knowledge';
import { stateLabel } from '@/lib/stateNames';

/**
 * Small "Change location" control. Stores city and state in the shared
 * location context so Weather, Season Crop and Fertilizer agree.
 */
export default function LocationControl({ light = false }: { light?: boolean }) {
  const { location, source, detecting, setLocation, detectLocation } = useLocationContext();
  const { t, lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [city, setCity] = useState(location.city);
  const [state, setState] = useState(location.state);

  const label = `${location.city}, ${stateLabel(location.state, lang)}`;

  // Cities we know for the chosen state. They help the visitor pick a city
  // that really belongs to the state.
  const stateCities = DISTRICTS[state] ?? [];

  // A state change must also fix the city: a city from the old state cannot
  // stay when the state changes. Free text stays allowed afterwards.
  const changeState = (nextState: string) => {
    setState(nextState);
    const cities = DISTRICTS[nextState] ?? [];
    if (cities.length === 0) return;
    const typed = city.trim().toLowerCase();
    const cityFits = cities.some((c) => c.toLowerCase() === typed);
    if (!cityFits) setCity(cities[0]);
  };

  const openPanel = () => {
    setCity(location.city);
    setState(location.state);
    setOpen((v) => !v);
  };

  const apply = () => {
    const nextCity = city.trim() || location.city;
    const nextState = state.trim() || location.state;
    setLocation({ city: nextCity, state: nextState }, 'saved');
    setOpen(false);
  };

  return (
    <div className="relative inline-block notranslate" translate="no">
      <button
        type="button"
        onClick={openPanel}
        aria-expanded={open}
        aria-label={t('locationAria').replace('{place}', label)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
          light
            ? 'border-white/30 bg-white/10 text-white hover:bg-white/20'
            : 'border-primary-200 bg-white text-primary-900 hover:bg-primary-50'
        }`}
      >
        <MapPin className="w-3.5 h-3.5" />
        {label}
        <span className={light ? 'text-primary-100' : 'text-muted'}>· {t('locationChange')}</span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl border border-gray-200 bg-white p-4 shadow-card-hover text-left notranslate" translate="no">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted mb-3">
            {t('locationChange')}
          </p>
          <div className="space-y-3">
            <div>
              <label htmlFor="km-loc-city" className="input-label">{t('locationCityLabel')}</label>
              <input
                id="km-loc-city"
                className="input-field"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Pune"
                list="km-loc-city-options"
              />
              <datalist id="km-loc-city-options">
                {stateCities.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
            <div>
              <label htmlFor="km-loc-state" className="input-label">{t('locationStateLabel')}</label>
              <select
                id="km-loc-state"
                className="input-field"
                value={state}
                onChange={(e) => changeState(e.target.value)}
              >
                {!STATES.includes(state) && <option value={state}>{stateLabel(state, lang)}</option>}
                {STATES.map((s) => (
                  <option key={s} value={s}>{stateLabel(s, lang)}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={apply} className="btn-primary !px-4 !py-2 text-xs">
                <Check className="w-3.5 h-3.5" /> {t('locationSave')}
              </button>
              <button
                type="button"
                onClick={() => { void detectLocation(); }}
                disabled={detecting}
                className="btn-outline !px-3 !py-2 text-xs"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {detecting ? t('locationDetecting') : t('locationUseMine')}
              </button>
            </div>
            <p className="text-[11px] text-muted">
              {source === 'gps' ? t('locationSourceGps') : source === 'saved' ? t('locationSourceSaved') : t('locationSourceDefault')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
