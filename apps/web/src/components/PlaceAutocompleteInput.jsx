import React, { useState, useEffect, useRef } from 'react';

const CITY_SHORT_CODES = {
  hyderabad: 'HYD',
  bengaluru: 'BLR',
  bangalore: 'BLR',
  mumbai: 'BOM',
  delhi: 'DEL',
  'new delhi': 'DEL',
  chennai: 'MAA',
  kolkata: 'CCU',
  pune: 'PNQ',
  ahmedabad: 'AMD',
  jaipur: 'JAI',
  surat: 'STV',
  nagpur: 'NAG',
  vijayawada: 'VGA',
  visakhapatnam: 'VTZ',
  hubli: 'HBX',
  hubballi: 'HBX',
  gulbarga: 'GBR',
  kalaburagi: 'GBR',
  indore: 'IDR',
  bhopal: 'BHO',
  lucknow: 'LKO',
  kanpur: 'KNU',
  patna: 'PAT',
  coimbatore: 'CJB',
  kochi: 'COK',
  vadodara: 'BDQ',
  nashik: 'ISK',
  aurangabad: 'IXU',
  raipur: 'RPR',
  bhubaneswar: 'BBI',
  guwahati: 'GAU',
};

export function deriveShortCode(cityName) {
  const clean = String(cityName || '').trim();
  if (!clean) return 'LOC';
  const mapped = CITY_SHORT_CODES[clean.toLowerCase()];
  if (mapped) return mapped;
  const letters = clean.replace(/[^a-zA-Z]/g, '').toUpperCase();
  return (letters.slice(0, 3) || 'LOC').padEnd(3, 'X');
}

let mapsPlacesPromise = null;
function loadPlacesLibrary() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.google?.maps?.places?.AutocompleteSuggestion) {
    return Promise.resolve(window.google.maps.places);
  }
  if (mapsPlacesPromise) return mapsPlacesPromise;

  mapsPlacesPromise = fetch('/api/maps/config')
    .then((r) => r.json())
    .then(async (cfg) => {
      if (!cfg?.enabled || !cfg?.browserKey) return null;
      if (!window.google?.maps) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(cfg.browserKey)}&libraries=places&v=weekly`;
          s.async = true;
          s.defer = true;
          s.onload = resolve;
          s.onerror = () => reject(new Error('Google Maps JS failed to load'));
          document.head.appendChild(s);
        });
      }
      if (window.google?.maps?.importLibrary) {
        return await window.google.maps.importLibrary('places');
      }
      return window.google?.maps?.places || null;
    })
    .catch(() => {
      mapsPlacesPromise = null;
      return null;
    });

  return mapsPlacesPromise;
}

export default function PlaceAutocompleteInput({
  value,
  textValue = '',
  onSelect,
  onTextChange,
  placeholder = 'Search city, industrial hub, logistics park...',
  required = false,
  className = '',
}) {
  const [query, setQuery] = useState(value?.city || value?.formattedAddress || textValue || '');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const sessionTokenRef = useRef(null);
  const containerRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const nextText = value?.city || value?.formattedAddress || textValue || '';
    setQuery(nextText);
  }, [value?.placeId, value?.city, textValue]);

  useEffect(() => {
    const handleOutside = (ev) => {
      if (containerRef.current && !containerRef.current.contains(ev.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const ensureSessionToken = async () => {
    const places = await loadPlacesLibrary();
    if (!places) return null;
    if (!sessionTokenRef.current && places.AutocompleteSessionToken) {
      sessionTokenRef.current = new places.AutocompleteSessionToken();
    }
    return places;
  };

  const fetchSuggestions = async (input) => {
    const trimmed = String(input || '').trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    try {
      const places = await ensureSessionToken();
      if (!places?.AutocompleteSuggestion) {
        setSuggestions([]);
        return;
      }
      const req = {
        input: trimmed,
        includedRegionCodes: ['IN'],
        includedPrimaryTypes: [
          'locality',
          'sublocality',
          'administrative_area_level_3',
          'establishment',
          'transit_station',
        ],
        sessionToken: sessionTokenRef.current,
      };
      let res;
      try {
        res = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions(req);
      } catch {
        const fallbackReq = {
          input: trimmed,
          includedRegionCodes: ['IN'],
          sessionToken: sessionTokenRef.current,
        };
        res = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions(fallbackReq);
      }
      const list = Array.isArray(res?.suggestions) ? res.suggestions : [];
      setSuggestions(list);
      setActiveIdx(-1);
      setOpen(list.length > 0);
    } catch {
      setSuggestions([]);
      setOpen(false);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    onTextChange?.(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(val);
    }, 300);
  };

  const handleSelectSuggestion = async (suggestion) => {
    const pred = suggestion?.placePrediction;
    if (!pred) return;
    setOpen(false);
    setLoading(true);
    try {
      const places = await loadPlacesLibrary();
      const place = pred.toPlace();
      await place.fetchFields({
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'addressComponents'],
      });
      // Immediately terminate current session & generate a new token
      sessionTokenRef.current = places?.AutocompleteSessionToken
        ? new places.AutocompleteSessionToken()
        : null;

      const comps = Array.isArray(place.addressComponents) ? place.addressComponents : [];
      const pickComp = (type) =>
        comps.find((c) => Array.isArray(c.types) && c.types.includes(type))?.longText || '';
      const city =
        pickComp('locality') ||
        pickComp('administrative_area_level_3') ||
        pickComp('administrative_area_level_2') ||
        place.displayName ||
        pred.mainText?.text ||
        '';
      const formattedAddress = place.formattedAddress || pred.text?.text || city;
      const lat = typeof place.location?.lat === 'function' ? place.location.lat() : Number(place.location?.lat || 0);
      const lng = typeof place.location?.lng === 'function' ? place.location.lng() : Number(place.location?.lng || 0);

      const point = {
        placeId: place.id || pred.placeId || '',
        city: String(city).trim(),
        formattedAddress: String(formattedAddress).trim(),
        shortCode: deriveShortCode(city),
        lat,
        lng,
      };
      setQuery(point.city || point.formattedAddress);
      onSelect?.(point);
    } catch {
      const fallbackCity = pred.mainText?.text || query;
      const point = {
        placeId: pred.placeId || '',
        city: fallbackCity,
        formattedAddress: pred.text?.text || fallbackCity,
        shortCode: deriveShortCode(fallbackCity),
        lat: 0,
        lng: 0,
      };
      setQuery(point.city);
      onSelect?.(point);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(suggestions.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[activeIdx]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <input
        type="text"
        required={required}
        value={query}
        onFocus={ensureSessionToken}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full h-9 px-3 rounded-md border border-slate-700/80 bg-slate-950/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
      {loading && (
        <span className="absolute right-2.5 top-2.5 text-[10px] text-blue-400">...</span>
      )}
      {open && suggestions.length > 0 && (
        <div className="absolute z-50 mt-1 w-full rounded-xl border border-slate-700 bg-[#0c1324] shadow-2xl max-h-56 overflow-y-auto">
          {suggestions.map((sug, idx) => {
            const pred = sug.placePrediction;
            const mainText = pred?.mainText?.text || pred?.text?.text || '';
            const secondaryText = pred?.secondaryText?.text || '';
            return (
              <button
                key={pred?.placeId || idx}
                type="button"
                onMouseDown={(ev) => {
                  ev.preventDefault();
                  handleSelectSuggestion(sug);
                }}
                className={`w-full text-left px-3 py-2 text-xs transition border-b border-slate-800/70 last:border-b-0 ${
                  idx === activeIdx ? 'bg-blue-600/20 text-white' : 'hover:bg-slate-800/70 text-slate-200'
                }`}
              >
                <div className="font-bold text-slate-100 truncate">{mainText}</div>
                {secondaryText && (
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">{secondaryText}</div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
