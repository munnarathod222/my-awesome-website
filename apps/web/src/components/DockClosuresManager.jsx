import React, { useState, useEffect } from 'react';
import { CalendarOff, Plus, Trash2, RefreshCw, Sparkles, MapPin, Building2, Globe } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';

const SCOPE_BADGE = {
  NATIONAL: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  STATE: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  CLIENT: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  LOCATION: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export default function DockClosuresManager() {
  const [closures, setClosures] = useState([]);
  const [clients, setClients] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [scopeFilter, setScopeFilter] = useState('ALL');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    scope: 'STATE',
    state_code: 'KA',
    client_id: '',
    location_id: '',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    closure_type: 'FULL_CLOSED',
    open_time: '09:00',
    close_time: '13:00',
    is_recurring_annual: false,
    notes: '',
  });

  const loadClosures = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (scopeFilter !== 'ALL') qs.set('scope', scopeFilter);
      if (stateFilter !== 'ALL') qs.set('state_code', stateFilter);
      const res = await fetch(`/api/calendar/closures?${qs.toString()}`);
      const json = await res.json();
      if (res.ok && json.success) setClosures(json.closures || []);
    } catch {
      toast.error('Failed to load holidays & dock closures');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClosures();
  }, [scopeFilter, stateFilter]);

  useEffect(() => {
    pb.collection('clients').getFullList({ sort: 'client_name', $autoCancel: false }).then(setClients).catch(() => {});
    fetch('/api/locations').then((r) => r.json()).then((j) => setLocations(Array.isArray(j?.data) ? j.data : [])).catch(() => {});
  }, []);

  const handleSeed = async (year) => {
    try {
      const res = await fetch('/api/calendar/closures/seed-state-holidays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Seed failed');
      toast.success(`Seeded ${json.inserted} holidays for ${year} (National + KA, MH, TN, TS)`);
      loadClosures();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/calendar/closures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          state_code: form.scope === 'STATE' ? form.state_code : null,
          client_id: form.client_id || null,
          location_id: form.location_id || null,
          open_time: form.closure_type === 'HALF_DAY' || form.closure_type === 'RESTRICTED_HOURS' ? form.open_time : null,
          close_time: form.closure_type === 'HALF_DAY' || form.closure_type === 'RESTRICTED_HOURS' ? form.close_time : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to save closure');
      toast.success('Holiday / dock closure saved');
      setIsAddOpen(false);
      loadClosures();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`/api/calendar/closures/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Closure removed');
      loadClosures();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Card className="mt-8 rounded-2xl border-rose-500/30 bg-card/80">
      <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3">
        <div>
          <CardTitle className="text-lg flex items-center gap-2">
            <CalendarOff className="w-5 h-5 text-rose-400" /> Client Holidays &amp; Dock-Closure Calendar
          </CardTitle>
          <CardDescription>
            Tracks National, State (Karnataka, Maharashtra, Tamil Nadu, Telangana), and Client/Warehouse shutdowns so trucks never arrive at a locked gate.
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => handleSeed(2026)} className="rounded-xl text-xs">
            <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-400" /> Seed 2026
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleSeed(2027)} className="rounded-xl text-xs">
            <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-400" /> Seed 2027
          </Button>
          <Button size="sm" onClick={() => setIsAddOpen(true)} className="rounded-xl text-xs">
            <Plus className="w-3.5 h-3.5 mr-1" /> Add Closure
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'NATIONAL', 'STATE', 'CLIENT', 'LOCATION'].map((sc) => (
            <Button
              key={sc}
              size="sm"
              variant={scopeFilter === sc ? 'default' : 'outline'}
              className="h-7 rounded-lg text-xs"
              onClick={() => setScopeFilter(sc)}
            >
              {sc === 'ALL' ? 'All Scopes' : sc}
            </Button>
          ))}
          <Select value={stateFilter} onValueChange={setStateFilter}>
            <SelectTrigger className="h-7 w-40 rounded-lg text-xs ml-auto">
              <SelectValue placeholder="Filter state" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All States</SelectItem>
              <SelectItem value="KA">Karnataka (KA)</SelectItem>
              <SelectItem value="MH">Maharashtra (MH)</SelectItem>
              <SelectItem value="TN">Tamil Nadu (TN)</SelectItem>
              <SelectItem value="TS">Telangana (TS)</SelectItem>
            </SelectContent>
          </Select>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={loadClosures} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {closures.map((c) => {
            const locName = c.location_id ? locations.find((l) => l.id === c.location_id)?.name : '';
            const cliName = c.client_id ? clients.find((cl) => cl.id === c.client_id)?.client_name : '';
            return (
              <div key={c.id} className="p-3 rounded-xl border border-border/70 bg-background/60 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-sm">{c.title}</div>
                    <Badge variant="outline" className={`text-[10px] shrink-0 ${SCOPE_BADGE[c.scope] || ''}`}>
                      {c.scope}{c.state_code ? ` · ${c.state_code}` : ''}
                    </Badge>
                  </div>
                  <div className="text-xs font-mono text-muted-foreground mt-1">
                    {c.start_date}{c.end_date !== c.start_date ? ` → ${c.end_date}` : ''}
                    {c.is_recurring_annual ? ' • Annual' : ''}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5 text-[11px]">
                    <Badge variant="outline" className="text-[10px]">{c.closure_type}</Badge>
                    {cliName && <span className="flex items-center gap-1 text-primary"><Building2 className="w-3 h-3" />{cliName}</span>}
                    {locName && <span className="flex items-center gap-1 text-amber-400"><MapPin className="w-3 h-3" />{locName}</span>}
                    {c.scope === 'NATIONAL' && <span className="flex items-center gap-1 text-blue-300"><Globe className="w-3 h-3" />All India</span>}
                  </div>
                  {c.notes && <div className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{c.notes}</div>}
                </div>
                <div className="flex justify-end pt-1 border-t border-border/40">
                  <Button size="icon" variant="ghost" className="h-6 w-6 text-rose-400" onClick={() => handleDelete(c.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
          {closures.length === 0 && (
            <div className="col-span-full text-center py-8 text-xs text-muted-foreground border border-dashed rounded-xl">
              No holidays or dock closures loaded yet. Click <strong>Seed 2026</strong> / <strong>Seed 2027</strong> or <strong>Add Closure</strong>.
            </div>
          )}
        </div>
      </CardContent>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="rounded-2xl max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Holiday / Dock Closure</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <Label>Title *</Label>
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Annual Stock Take / Ugadi" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Scope</Label>
                <Select value={form.scope} onValueChange={(v) => setForm({ ...form, scope: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NATIONAL">National (All India)</SelectItem>
                    <SelectItem value="STATE">State Holiday</SelectItem>
                    <SelectItem value="CLIENT">Client-Wide Shutdown</SelectItem>
                    <SelectItem value="LOCATION">Specific Warehouse / Dock</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.scope === 'STATE' && (
                <div>
                  <Label>State</Label>
                  <Select value={form.state_code} onValueChange={(v) => setForm({ ...form, state_code: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="KA">Karnataka (KA)</SelectItem>
                      <SelectItem value="MH">Maharashtra (MH)</SelectItem>
                      <SelectItem value="TN">Tamil Nadu (TN)</SelectItem>
                      <SelectItem value="TS">Telangana (TS)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              {(form.scope === 'CLIENT' || form.scope === 'LOCATION') && (
                <div>
                  <Label>Client Organization</Label>
                  <Select value={form.client_id || '__none__'} onValueChange={(v) => setForm({ ...form, client_id: v === '__none__' ? '' : v })}>
                    <SelectTrigger><SelectValue placeholder="Pick client" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Any Client</SelectItem>
                      {clients.map((cl) => <SelectItem key={cl.id} value={cl.id}>{cl.client_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            {form.scope === 'LOCATION' && (
              <div>
                <Label>Saved Location (Location Directory)</Label>
                <Select value={form.location_id || '__none__'} onValueChange={(v) => setForm({ ...form, location_id: v === '__none__' ? '' : v })}>
                  <SelectTrigger><SelectValue placeholder="Pick warehouse/dock" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Select location</SelectItem>
                    {locations.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}{l.city ? ` — ${l.city}` : ''}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start Date *</Label>
                <Input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div>
                <Label>End Date *</Label>
                <Input type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Closure Type</Label>
              <Select value={form.closure_type} onValueChange={(v) => setForm({ ...form, closure_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FULL_CLOSED">Full Closed (Gate Locked)</SelectItem>
                  <SelectItem value="HALF_DAY">Half Day</SelectItem>
                  <SelectItem value="NO_RECEIVING">No Unloading / Receiving</SelectItem>
                  <SelectItem value="DISPATCH_ONLY">Dispatch Only</SelectItem>
                  <SelectItem value="RESTRICTED_HOURS">Restricted Hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(form.closure_type === 'HALF_DAY' || form.closure_type === 'RESTRICTED_HOURS') && (
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Open Time</Label><Input type="time" value={form.open_time} onChange={(e) => setForm({ ...form, open_time: e.target.value })} /></div>
                <div><Label>Close Time</Label><Input type="time" value={form.close_time} onChange={(e) => setForm({ ...form, close_time: e.target.value })} /></div>
              </div>
            )}
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input type="checkbox" checked={form.is_recurring_annual} onChange={(e) => setForm({ ...form, is_recurring_annual: e.target.checked })} className="h-4 w-4 rounded" />
              Repeat every year on this date
            </label>
            <div>
              <Label>Gate Notes</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="e.g. Gate locked; emergency unload requires GM approval" />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setIsAddOpen(false)}>Cancel</Button>
              <Button type="submit">Save Closure</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
