import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface AppLocation {
  city: string;
  state: string;
}

type LocationSource = 'gps' | 'saved' | 'default';

interface LocationContextValue {
  location: AppLocation;
  source: LocationSource;
  detecting: boolean;
  setLocation: (next: AppLocation, source?: LocationSource) => void;
  detectLocation: () => Promise<boolean>;
}

export const DEFAULT_LOCATION: AppLocation = { city: 'Pune', state: 'Maharashtra' };
const STORAGE_KEY = 'km-location';

const LocationContext = createContext<LocationContextValue | null>(null);

function readSaved(): AppLocation | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppLocation>;
    if (parsed.city && parsed.state) return { city: parsed.city, state: parsed.state };
  } catch {
    // Ignore blocked or corrupt storage.
  }
  return null;
}

function saveLocation(next: AppLocation) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore blocked storage.
  }
}

async function reverseGeocode(lat: number, lon: number): Promise<AppLocation | null> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const city = data.city || data.locality || data.principalSubdivision || '';
    const state = data.principalSubdivision || data.countryName || '';
    if (!city || !state) return null;
    return { city, state };
  } catch {
    return null;
  }
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocationState] = useState<AppLocation>(() => readSaved() ?? DEFAULT_LOCATION);
  const [source, setSource] = useState<LocationSource>(() => (readSaved() ? 'saved' : 'default'));
  const [detecting, setDetecting] = useState(false);
  const [askedOnce, setAskedOnce] = useState(false);

  const setLocation = useCallback((next: AppLocation, nextSource: LocationSource = 'saved') => {
    setLocationState(next);
    setSource(nextSource);
    saveLocation(next);
  }, []);

  const detectLocation = useCallback(async (): Promise<boolean> => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return false;
    setDetecting(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 600000,
        });
      });
      const place = await reverseGeocode(position.coords.latitude, position.coords.longitude);
      if (!place) return false;
      setLocation(place, 'gps');
      return true;
    } catch {
      return false;
    } finally {
      setDetecting(false);
    }
  }, [setLocation]);

  // Ask the browser for permission on first visit when no saved choice exists.
  useEffect(() => {
    if (askedOnce) return;
    setAskedOnce(true);
    const saved = readSaved();
    if (saved) {
      setLocationState(saved);
      setSource('saved');
      return;
    }
    void detectLocation();
  }, [askedOnce, detectLocation]);

  const value = useMemo(
    () => ({ location, source, detecting, setLocation, detectLocation }),
    [location, source, detecting, setLocation, detectLocation]
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationContext must be used inside LocationProvider');
  return ctx;
}
