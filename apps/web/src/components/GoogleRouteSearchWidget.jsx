import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, Search, Clock, Route, AlertTriangle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { loadGoogleMapsScript, calculateGoogleRoute, getMapsConfig } from '@/lib/googleMapsLoader.js';

export default function GoogleRouteSearchWidget({
  title = 'Google Maps Route & Distance Finder',
  defaultOrigin = '',
  defaultDestination = '',
  onRouteFound,
  compact = false,
}) {
  const [origin, setOrigin] = useState(defaultOrigin);
  const [destination, setDestination] = useState(defaultDestination);
  const [loading, setLoading] = useState(false);
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsConfigured, setMapsConfigured] = useState(true);
  const [routeResult, setRouteResult] = useState(null);

  const originInputRef = useRef(null);
  const destInputRef = useRef(null);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const overlaysRef = useRef([]);

  useEffect(() => {
    if (defaultOrigin) setOrigin(defaultOrigin);
  }, [defaultOrigin]);

  useEffect(() => {
    if (defaultDestination) setDestination(defaultDestination);
  }, [defaultDestination]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const cfg = await getMapsConfig();
      if (!mounted) return;
      setMapsConfigured(Boolean(cfg?.enabled));
      if (!cfg?.enabled) return;

      const maps = await loadGoogleMapsScript();
      if (!mounted || !maps) return;
      setMapsReady(true);

      if (mapContainerRef.current && !mapInstanceRef.current) {
        mapInstanceRef.current = new maps.Map(mapContainerRef.current, {
          center: { lat: 20.5937, lng: 78.9629 },
          zoom: 5,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });
      }

      if (maps.places) {
        if (originInputRef.current) {
          const ac1 = new maps.places.Autocomplete(originInputRef.current, {
            componentRestrictions: { country: 'in' },
          });
          ac1.addListener('place_changed', () => {
            const p = ac1.getPlace();
            if (p?.formatted_address || p?.name) {
              setOrigin(p.formatted_address || p.name);
            }
          });
        }
        if (destInputRef.current) {
          const ac2 = new maps.places.Autocomplete(destInputRef.current, {
            componentRestrictions: { country: 'in' },
          });
          ac2.addListener('place_changed', () => {
            const p = ac2.getPlace();
            if (p?.formatted_address || p?.name) {
              setDestination(p.formatted_address || p.name);
            }
          });
        }
      }
    })();
    return () => { mounted = false; };
  }, []);

  const clearOverlays = () => {
    for (const ov of overlaysRef.current) {
      if (ov?.setMap) ov.setMap(null);
    }
    overlaysRef.current = [];
  };

  const renderRouteOnMap = async (res) => {
    const maps = await loadGoogleMapsScript();
    if (!maps || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = new maps.Map(mapContainerRef.current, {
        center: res.originCoords || { lat: 20.5937, lng: 78.9629 },
        zoom: 6,
        mapTypeControl: false,
        streetViewControl: false,
      });
    }

    clearOverlays();
    const map = mapInstanceRef.current;
    const bounds = new maps.LatLngBounds();

    if (res.originCoords) {
      const m1 = new maps.Marker({ position: res.originCoords, map, label: 'A', title: res.startAddress });
      overlaysRef.current.push(m1);
      bounds.extend(res.originCoords);
    }
    if (res.destinationCoords) {
      const m2 = new maps.Marker({ position: res.destinationCoords, map, label: 'B', title: res.endAddress });
      overlaysRef.current.push(m2);
      bounds.extend(res.destinationCoords);
    }

    if (res.overviewPolyline && maps.geometry?.encoding) {
      const path = maps.geometry.encoding.decodePath(res.overviewPolyline);
      const poly = new maps.Polyline({
        path,
        geodesic: true,
        strokeColor: '#3b82f6',
        strokeOpacity: 0.9,
        strokeWeight: 4,
        map,
      });
      overlaysRef.current.push(poly);
      path.forEach((pt) => bounds.extend(pt));
    }

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 36);
    }
  };

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!origin.trim() || !destination.trim()) {
      return toast.error('Please enter both Origin and Destination.');
    }
    setLoading(true);
    try {
      const data = await calculateGoogleRoute(origin.trim(), destination.trim());
      setRouteResult(data);
      await renderRouteOnMap(data);
      if (typeof onRouteFound === 'function') {
        onRouteFound({
          origin: data.startAddress || origin.trim(),
          destination: data.endAddress || destination.trim(),
          distanceKm: data.distanceKm,
          durationText: data.durationText,
        });
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="rounded-2xl border-border/60 bg-card/85 shadow-sm overflow-hidden">
      <CardHeader className={compact ? 'pb-2 pt-4 px-4' : 'pb-3'}>
        <CardTitle className="text-base flex items-center justify-between gap-2 flex-wrap">
          <span className="flex items-center gap-2">
            <Navigation className="w-4 h-4 text-blue-400" />
            {title}
          </span>
          {routeResult && (
            <div className="flex items-center gap-2">
              <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 font-mono">
                <Route className="w-3 h-3 mr-1" /> {routeResult.distanceKm} km
              </Badge>
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 font-mono">
                <Clock className="w-3 h-3 mr-1" /> {routeResult.durationText}
              </Badge>
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className={compact ? 'px-4 pb-4 space-y-3' : 'space-y-3'}>
        {!mapsConfigured && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Add <code className="px-1 py-0.5 bg-black/40 rounded font-mono">GOOGLE_MAPS_API_KEY</code> in Render Environment Variables to enable live Google Maps search.</span>
          </div>
        )}

        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-5 relative">
            <MapPin className="w-4 h-4 text-emerald-400 absolute left-3 top-3 pointer-events-none" />
            <Input
              ref={originInputRef}
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="Origin city / hub (e.g., Hyderabad)"
              className="pl-9 rounded-xl"
            />
          </div>
          <div className="md:col-span-5 relative">
            <MapPin className="w-4 h-4 text-rose-400 absolute left-3 top-3 pointer-events-none" />
            <Input
              ref={destInputRef}
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Destination city / dock (e.g., Pune)"
              className="pl-9 rounded-xl"
            />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" disabled={loading || !mapsConfigured} className="w-full rounded-xl">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Search className="w-4 h-4 mr-1.5" /> Search</>}
            </Button>
          </div>
        </form>

        <div
          ref={mapContainerRef}
          className={`w-full rounded-xl border border-border/50 bg-slate-950/60 overflow-hidden ${compact ? 'h-56' : 'h-64'}`}
        >
          {!mapsReady && (
            <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
              {mapsConfigured ? 'Loading Google Maps...' : 'Google Maps preview will appear here once GOOGLE_MAPS_API_KEY is set'}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
