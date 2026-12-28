import React, { useEffect, useState } from 'react';
import { AlertTriangle, CalendarClock, Phone, MessageSquare, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function DockClosureAlertBanner({
  clientId = '',
  originLocationId = '',
  destinationLocationId = '',
  pickupDateTime = '',
  deliveryEta = '',
  truckNumber = '',
  onShiftEta,
}) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!deliveryEta && !pickupDateTime) {
      setResult(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/calendar/check-dock-closure', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin: pickupDateTime
              ? { locationId: originLocationId || '', clientId: clientId || '', dateTimeIso: pickupDateTime }
              : null,
            destination: deliveryEta
              ? { locationId: destinationLocationId || '', clientId: clientId || '', dateTimeIso: deliveryEta }
              : null,
          }),
        });
        if (!res.ok) return;
        const json = await res.json();
        setResult(json);
      } catch {
        setResult(null);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [clientId, originLocationId, destinationLocationId, pickupDateTime, deliveryEta]);

  const activeAlerts = [];
  if (result?.loading && result.loading.status !== 'OPEN') {
    activeAlerts.push({ label: 'Origin / Loading', ...result.loading });
  }
  if (result?.unloading && result.unloading.status !== 'OPEN') {
    activeAlerts.push({ label: 'Destination / Unloading', ...result.unloading });
  }

  if (activeAlerts.length === 0) return null;

  return (
    <div className="space-y-2">
      {activeAlerts.map((alert) => {
        const isClosed = alert.status === 'CLOSED';
        const firstContact = alert.location_contacts?.[0];
        const waMsg = encodeURIComponent(
          `Hello ${firstContact?.name || ''}, confirming dock availability on ${alert.date} for truck ${truckNumber || ''}. Our system shows a holiday/closure (${alert.reasons?.[0]?.title || ''}). Is your gate open for ${alert.role}?`
        );
        return (
          <div
            key={alert.label}
            className={`rounded-xl border p-3 text-xs space-y-2 ${
              isClosed
                ? 'border-rose-500/50 bg-rose-500/10 text-rose-200'
                : 'border-amber-500/50 bg-amber-500/10 text-amber-200'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                {isClosed ? (
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold flex flex-wrap items-center gap-1.5">
                    <span>{isClosed ? 'LOCKED GATE RISK' : 'DOCK HOURS / HALF-DAY WARNING'} — {alert.label}</span>
                    {alert.state_code && <Badge variant="outline" className="text-[10px] py-0">{alert.state_code}</Badge>}
                  </div>
                  <div className="text-[11px] opacity-90 mt-0.5">
                    {(alert.reasons || []).map((r) => r.title).join(' • ')}
                    {alert.location?.name ? ` at ${alert.location.name}` : ''}
                  </div>
                  {alert.next_open_slot && (
                    <div className="text-[11px] font-semibold mt-1 flex items-center gap-1 text-emerald-300">
                      <CalendarClock className="w-3.5 h-3.5" />
                      Next Open Slot: {alert.next_open_slot.replace('T', ' ')} IST
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {alert.role === 'unloading' && alert.next_open_slot && onShiftEta && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px] rounded-lg border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15"
                    onClick={() => onShiftEta(alert.next_open_slot)}
                  >
                    Shift ETA
                  </Button>
                )}
                {firstContact?.phone && (
                  <>
                    <a href={`tel:${firstContact.phone}`}>
                      <Button type="button" size="sm" variant="outline" className="h-7 text-[11px] rounded-lg">
                        <Phone className="w-3 h-3 mr-1" /> Call
                      </Button>
                    </a>
                    <a href={`https://wa.me/91${firstContact.phone.replace(/\D/g, '').slice(-10)}?text=${waMsg}`} target="_blank" rel="noreferrer">
                      <Button type="button" size="sm" variant="outline" className="h-7 text-[11px] rounded-lg text-emerald-400">
                        <MessageSquare className="w-3 h-3 mr-1" /> Verify
                      </Button>
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
