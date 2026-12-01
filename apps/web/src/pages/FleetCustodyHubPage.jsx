import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import {
  KeyRound, CreditCard, AlertTriangle, Sparkles, Plus, RefreshCw,
  ArrowRightLeft, RotateCcw, ShieldAlert, Droplets, CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';

export default function FleetCustodyHubPage({ defaultTab = 'keys' }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [loading, setLoading] = useState(true);
  const [schemaNotice, setSchemaNotice] = useState('');

  const [trucks, setTrucks] = useState([]);
  const [drivers, setDrivers] = useState([]);

  const [keysData, setKeysData] = useState({ keys: [], recentEvents: [] });
  const [fuelData, setFuelData] = useState({ cards: [], transactions: [] });
  const [accidents, setAccidents] = useState([]);
  const [cleaningData, setCleaningData] = useState({ schedules: [], logs: [] });

  // Modals
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [keyForm, setKeyForm] = useState({ truck_id: '', truck_number: '', key_type: 'ignition_main', storage_location: 'yard_cabinet', replacement_cost: '1500' });
  const [keyActionModal, setKeyActionModal] = useState(null);
  const [keyTransitionForm, setKeyTransitionForm] = useState({ action: 'issued', custodian_id: '', custodian_name: '', remarks: '' });

  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [cardForm, setCardForm] = useState({ card_number: '', issuer: 'IOCL XTRAPOWER', assigned_truck_id: '', assigned_truck_number: '', custodian_name: '', monthly_limit: '150000', current_balance: '0' });
  const [cardTxnTarget, setCardTxnTarget] = useState(null);
  const [cardTxnForm, setCardTxnForm] = useState({ txn_type: 'fuel_swipe', amount: '', liters: '', odometer_reading: '', station_name: '', utr_or_slip_no: '' });

  const [isAccModalOpen, setIsAccModalOpen] = useState(false);
  const [accForm, setAccForm] = useState({ truck_id: '', truck_number: '', driver_id: '', driver_name: '', accident_date: new Date().toISOString().slice(0, 10), severity: 'minor', location_text: '', description: '', police_fir_number: '', estimated_repair_cost: '0', insurer_name: '', claim_number: '', claim_status: 'not_claimed', driver_liability_mode: 'company_borne', driver_deduction_amount: '0' });

  const [isCleanModalOpen, setIsCleanModalOpen] = useState(false);
  const [cleanForm, setCleanForm] = useState({ truck_id: '', truck_number: '', cleaning_type: 'exterior_wash', vendor_or_staff_name: 'Yard Wash Bay', cost: '350', interval_days: '15', interval_trips: '3', notes: '' });

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    ...(pb.authStore?.token ? { Authorization: `Bearer ${pb.authStore.token}` } : {}),
  });

  const loadAll = async () => {
    setLoading(true);
    setSchemaNotice('');
    try {
      const [trList, empList, kRes, fRes, aRes, cRes] = await Promise.all([
        pb.collection('trucks').getFullList({ sort: 'truck_number', $autoCancel: false }).catch(() => []),
        pb.collection('employees').getFullList({ sort: 'name', $autoCancel: false }).catch(() => []),
        fetch('/api/fleet-custody/keys', { headers: authHeaders() }),
        fetch('/api/fleet-custody/fuel-cards', { headers: authHeaders() }),
        fetch('/api/fleet-custody/accidents', { headers: authHeaders() }),
        fetch('/api/fleet-custody/cleaning', { headers: authHeaders() }),
      ]);
      setTrucks(trList || []);
      setDrivers(empList || []);

      const [kJson, fJson, aJson, cJson] = await Promise.all([kRes.json(), fRes.json(), aRes.json(), cRes.json()]);
      if (!kRes.ok && kJson?.code === 'SCHEMA_NOT_MIGRATED') {
        setSchemaNotice(kJson.error);
      } else {
        if (kRes.ok) setKeysData({ keys: kJson.keys || [], recentEvents: kJson.recentEvents || [] });
        if (fRes.ok) setFuelData({ cards: fJson.cards || [], transactions: fJson.transactions || [] });
        if (aRes.ok) setAccidents(aJson.accidents || []);
        if (cRes.ok) setCleaningData({ schedules: cJson.schedules || [], logs: cJson.logs || [] });
      }
    } catch (err) {
      toast.error('Failed to load Fleet Custody Hub');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const selectTruckInto = (truckId, setter) => {
    const tr = trucks.find((t) => t.id === truckId);
    setter((prev) => ({
      ...prev,
      truck_id: truckId,
      truck_number: tr?.truck_number || tr?.registration_number || '',
      assigned_truck_id: truckId,
      assigned_truck_number: tr?.truck_number || tr?.registration_number || '',
    }));
  };

  const handleRegisterKey = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/fleet-custody/keys', { method: 'POST', headers: authHeaders(), body: JSON.stringify(keyForm) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed');
      toast.success(`Key ${json.key?.key_code} registered`);
      setIsKeyModalOpen(false);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleTransitionKey = async (e) => {
    e.preventDefault();
    if (!keyActionModal) return;
    try {
      const res = await fetch(`/api/fleet-custody/keys/${keyActionModal.id}/transition`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(keyTransitionForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed');
      toast.success(`Key ${keyActionModal.key_code} updated`);
      setKeyActionModal(null);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleCreateCard = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/fleet-custody/fuel-cards', { method: 'POST', headers: authHeaders(), body: JSON.stringify(cardForm) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed');
      toast.success(`Fuel card ${json.card?.card_number_masked} added`);
      setIsCardModalOpen(false);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleRecordCardTxn = async (e) => {
    e.preventDefault();
    if (!cardTxnTarget) return;
    try {
      const res = await fetch(`/api/fleet-custody/fuel-cards/${cardTxnTarget.id}/transactions`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(cardTxnForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed');
      toast.success(`Transaction saved. New balance: ₹${Number(json.new_balance || 0).toLocaleString('en-IN')}`);
      setCardTxnTarget(null);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleCreateAccident = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/fleet-custody/accidents', { method: 'POST', headers: authHeaders(), body: JSON.stringify(accForm) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed');
      toast.success(`Accident ${json.accident?.accident_code} logged`);
      setIsAccModalOpen(false);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleLogCleaning = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/fleet-custody/cleaning/logs', { method: 'POST', headers: authHeaders(), body: JSON.stringify(cleanForm) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed');
      toast.success(`Cleaning logged for ${cleanForm.truck_number}`);
      setIsCleanModalOpen(false);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <Helmet>
        <title>Fleet Custody, Keys, Fuel Cards & Safety | Jai Bhavani Cargo</title>
      </Helmet>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-extrabold tracking-tight flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/15 rounded-2xl border border-emerald-500/30">
              <KeyRound className="w-7 h-7 text-emerald-400" />
            </div>
            Fleet Custody, Fuel Cards & Safety Registers
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Unified custody tracking across Digital Key Register, Vehicle Fuel Cards, Accident & Insurance Claims, and Cleaning Hygiene Schedules.
          </p>
        </div>
        <Button variant="secondary" onClick={loadAll} disabled={loading} className="rounded-xl">
          <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      {schemaNotice && (
        <Card className="border-amber-500/50 bg-amber-500/10">
          <CardContent className="p-4 text-sm text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            Run <code className="px-1.5 py-0.5 bg-black/40 rounded font-mono">supabase/migrations/20261204_production_ops_finance_rules.sql</code> in Supabase SQL Editor.
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="rounded-xl flex-wrap h-auto">
          <TabsTrigger value="keys"><KeyRound className="w-4 h-4 mr-1.5" /> Digital Key Register ({keysData.keys.length})</TabsTrigger>
          <TabsTrigger value="fuel_cards"><CreditCard className="w-4 h-4 mr-1.5" /> Fuel Card Register ({fuelData.cards.length})</TabsTrigger>
          <TabsTrigger value="accidents"><ShieldAlert className="w-4 h-4 mr-1.5" /> Accident Register ({accidents.length})</TabsTrigger>
          <TabsTrigger value="cleaning"><Droplets className="w-4 h-4 mr-1.5" /> Cleaning Register ({cleaningData.logs.length})</TabsTrigger>
        </TabsList>

        {/* TAB 1: DIGITAL KEY REGISTER */}
        <TabsContent value="keys" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setIsKeyModalOpen(true)} className="rounded-xl"><Plus className="w-4 h-4 mr-1.5" /> Register Vehicle Key</Button>
          </div>
          <Card className="rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key Code</TableHead>
                  <TableHead>Truck</TableHead>
                  <TableHead>Key Type</TableHead>
                  <TableHead>Custodian / Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Handover Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {keysData.keys.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell className="font-mono font-bold text-xs">{k.key_code}</TableCell>
                    <TableCell className="font-mono font-bold">{k.truck_number}</TableCell>
                    <TableCell className="text-xs capitalize">{String(k.key_type).replace(/_/g, ' ')}</TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{k.custodian_name}</div>
                      <div className="text-[11px] text-muted-foreground">{k.storage_location}</div>
                    </TableCell>
                    <TableCell>
                      <Badge className={k.status === 'lost' ? 'bg-rose-500/20 text-rose-300' : k.status === 'issued' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}>
                        {k.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" className="rounded-lg h-8" onClick={() => { setKeyActionModal(k); setKeyTransitionForm({ action: 'issued', custodian_id: '', custodian_name: '', remarks: '' }); }}>
                          <ArrowRightLeft className="w-3.5 h-3.5 mr-1" /> Issue / Transfer
                        </Button>
                        {k.status === 'issued' && (
                          <Button size="sm" variant="secondary" className="rounded-lg h-8" onClick={() => { setKeyActionModal(k); setKeyTransitionForm({ action: 'returned', custodian_id: '', custodian_name: 'Yard Key Board', remarks: '' }); }}>
                            <RotateCcw className="w-3.5 h-3.5 mr-1" /> Return
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {keysData.keys.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No vehicle keys registered yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* TAB 2: FUEL CARD REGISTER */}
        <TabsContent value="fuel_cards" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setIsCardModalOpen(true)} className="rounded-xl"><Plus className="w-4 h-4 mr-1.5" /> Add Vehicle Fuel Card</Button>
          </div>
          <Card className="rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Masked Card</TableHead>
                  <TableHead>Issuer</TableHead>
                  <TableHead>Assigned Vehicle</TableHead>
                  <TableHead>Custodian</TableHead>
                  <TableHead className="text-right">Balance / Limit</TableHead>
                  <TableHead className="text-right">Transactions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fuelData.cards.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono font-bold">{c.card_number_masked}</TableCell>
                    <TableCell className="text-xs">{c.issuer}</TableCell>
                    <TableCell className="font-mono font-bold">{c.assigned_truck_number || 'Unassigned'}</TableCell>
                    <TableCell className="text-xs">{c.custodian_name || '-'} (PIN: {c.pin_custodian_name})</TableCell>
                    <TableCell className="text-right font-mono">
                      <div className="font-bold text-emerald-300">₹{Number(c.current_balance || 0).toLocaleString('en-IN')}</div>
                      <div className="text-[11px] text-muted-foreground">Limit ₹{Number(c.monthly_limit || 0).toLocaleString('en-IN')}</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" className="rounded-lg h-8" onClick={() => { setCardTxnTarget(c); setCardTxnForm({ txn_type: 'fuel_swipe', amount: '', liters: '', odometer_reading: '', station_name: '', utr_or_slip_no: '' }); }}>
                        + Swipe / Recharge
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {fuelData.cards.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No fuel cards registered yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* TAB 3: ACCIDENT & CLAIM REGISTER */}
        <TabsContent value="accidents" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setIsAccModalOpen(true)} className="rounded-xl bg-rose-600 hover:bg-rose-700"><Plus className="w-4 h-4 mr-1.5" /> Log Vehicle Accident / Claim</Button>
          </div>
          <Card className="rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code & Date</TableHead>
                  <TableHead>Truck & Driver</TableHead>
                  <TableHead>Severity & FIR</TableHead>
                  <TableHead>Insurance Claim</TableHead>
                  <TableHead className="text-right">Repair / Deduction</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accidents.map((ac) => (
                  <TableRow key={ac.id}>
                    <TableCell>
                      <div className="font-mono font-bold text-xs">{ac.accident_code}</div>
                      <div className="text-xs text-muted-foreground">{ac.accident_date}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-mono font-bold">{ac.truck_number}</div>
                      <div className="text-xs text-muted-foreground">{ac.driver_name || 'N/A'}</div>
                    </TableCell>
                    <TableCell>
                      <Badge className={ac.severity === 'minor' ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'}>{ac.severity}</Badge>
                      {ac.police_fir_number && <div className="text-[11px] font-mono mt-1">FIR: {ac.police_fir_number}</div>}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div>{ac.insurer_name || 'Not Intimated'} {ac.claim_number ? `(#${ac.claim_number})` : ''}</div>
                      <div className="text-blue-400 uppercase text-[10px] font-bold">{ac.claim_status}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      <div>Est: ₹{Number(ac.estimated_repair_cost || 0).toLocaleString('en-IN')}</div>
                      {Number(ac.driver_deduction_amount || 0) > 0 && (
                        <div className="text-rose-400">Driver Ded: ₹{Number(ac.driver_deduction_amount).toLocaleString('en-IN')}</div>
                      )}
                    </TableCell>
                    <TableCell><Badge variant="outline">{ac.status}</Badge></TableCell>
                  </TableRow>
                ))}
                {accidents.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Zero logged vehicle accidents.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* TAB 4: VEHICLE CLEANING REGISTER */}
        <TabsContent value="cleaning" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setIsCleanModalOpen(true)} className="rounded-xl"><Plus className="w-4 h-4 mr-1.5" /> Log Vehicle Wash / Sanitization</Button>
          </div>
          <Card className="rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cleaned At</TableHead>
                  <TableHead>Truck</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Vendor / Staff</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                  <TableHead>Verified By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cleaningData.logs.map((lg) => (
                  <TableRow key={lg.id}>
                    <TableCell className="text-xs">{new Date(lg.cleaned_at).toLocaleString()}</TableCell>
                    <TableCell className="font-mono font-bold">{lg.truck_number}</TableCell>
                    <TableCell className="text-xs capitalize">{String(lg.cleaning_type).replace(/_/g, ' ')}</TableCell>
                    <TableCell className="text-xs">{lg.vendor_or_staff_name}</TableCell>
                    <TableCell className="text-right font-mono text-xs">₹{Number(lg.cost || 0).toLocaleString('en-IN')}</TableCell>
                    <TableCell className="text-xs text-emerald-400"><CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />{lg.verified_by}</TableCell>
                  </TableRow>
                ))}
                {cleaningData.logs.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No cleaning logs recorded yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Register Key Dialog */}
      <Dialog open={isKeyModalOpen} onOpenChange={setIsKeyModalOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Register Vehicle Key (Synced to Asset Register)</DialogTitle></DialogHeader>
          <form onSubmit={handleRegisterKey} className="space-y-3">
            <div>
              <Label>Vehicle</Label>
              <Select value={keyForm.truck_id} onValueChange={(v) => selectTruckInto(v, setKeyForm)}>
                <SelectTrigger><SelectValue placeholder="Choose truck" /></SelectTrigger>
                <SelectContent>
                  {trucks.map((t) => <SelectItem key={t.id} value={t.id}>{t.truck_number || t.registration_number}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Key Type</Label>
              <Select value={keyForm.key_type} onValueChange={(v) => setKeyForm({ ...keyForm, key_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ignition_main">Ignition Main Key</SelectItem>
                  <SelectItem value="ignition_spare">Ignition Spare Key</SelectItem>
                  <SelectItem value="diesel_tank">Diesel Tank Key</SelectItem>
                  <SelectItem value="cabin_lock">Cabin Lock Key</SelectItem>
                  <SelectItem value="container_padlock">Container Padlock Key</SelectItem>
                  <SelectItem value="gps_immobilizer_fob">GPS Immobilizer Fob</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Replacement Lockset Cost (₹, F&F Exit Recovery)</Label><Input type="number" value={keyForm.replacement_cost} onChange={(e) => setKeyForm({ ...keyForm, replacement_cost: e.target.value })} /></div>
            <DialogFooter><Button type="submit" className="rounded-xl">Register Key</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Key Issue / Transfer / Return Dialog */}
      <Dialog open={Boolean(keyActionModal)} onOpenChange={(o) => !o && setKeyActionModal(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Handover Key {keyActionModal?.key_code} ({keyActionModal?.truck_number})</DialogTitle></DialogHeader>
          <form onSubmit={handleTransitionKey} className="space-y-3">
            <div>
              <Label>Action</Label>
              <Select value={keyTransitionForm.action} onValueChange={(v) => setKeyTransitionForm({ ...keyTransitionForm, action: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="issued">Issue to Driver / Staff</SelectItem>
                  <SelectItem value="transferred">Transfer Custody</SelectItem>
                  <SelectItem value="returned">Return to Yard / Office Vault</SelectItem>
                  <SelectItem value="workshop_hold">Workshop Hold</SelectItem>
                  <SelectItem value="reported_lost">Report Lost</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {['issued', 'transferred'].includes(keyTransitionForm.action) && (
              <div>
                <Label>Select Driver / Staff Custodian</Label>
                <Select value={keyTransitionForm.custodian_id} onValueChange={(v) => {
                  const emp = drivers.find((d) => d.id === v);
                  setKeyTransitionForm({ ...keyTransitionForm, custodian_id: v, custodian_name: emp?.name || emp?.full_name || '' });
                }}>
                  <SelectTrigger><SelectValue placeholder="Choose custodian" /></SelectTrigger>
                  <SelectContent>
                    {drivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name || d.full_name} ({d.role || d.employee_type || 'Staff'})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div><Label>Remarks</Label><Input value={keyTransitionForm.remarks} onChange={(e) => setKeyTransitionForm({ ...keyTransitionForm, remarks: e.target.value })} /></div>
            <DialogFooter><Button type="submit" className="rounded-xl">Confirm Key Movement</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Fuel Card Dialog */}
      <Dialog open={isCardModalOpen} onOpenChange={setIsCardModalOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Register Vehicle Fuel Card</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateCard} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Last 4 Digits</Label><Input required maxLength={4} value={cardForm.card_number} onChange={(e) => setCardForm({ ...cardForm, card_number: e.target.value })} placeholder="4821" /></div>
              <div>
                <Label>Issuer</Label>
                <Select value={cardForm.issuer} onValueChange={(v) => setCardForm({ ...cardForm, issuer: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IOCL XTRAPOWER">IOCL XTRAPOWER</SelectItem>
                    <SelectItem value="BPCL SmartFleet">BPCL SmartFleet</SelectItem>
                    <SelectItem value="HPCL DriveTrack">HPCL DriveTrack</SelectItem>
                    <SelectItem value="HDFC Fleet">HDFC Fleet</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Assign to Vehicle</Label>
              <Select value={cardForm.assigned_truck_id} onValueChange={(v) => selectTruckInto(v, setCardForm)}>
                <SelectTrigger><SelectValue placeholder="Select truck" /></SelectTrigger>
                <SelectContent>{trucks.map((t) => <SelectItem key={t.id} value={t.id}>{t.truck_number || t.registration_number}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Monthly Limit (₹)</Label><Input type="number" value={cardForm.monthly_limit} onChange={(e) => setCardForm({ ...cardForm, monthly_limit: e.target.value })} /></div>
              <div><Label>Opening Balance (₹)</Label><Input type="number" value={cardForm.current_balance} onChange={(e) => setCardForm({ ...cardForm, current_balance: e.target.value })} /></div>
            </div>
            <DialogFooter><Button type="submit" className="rounded-xl">Save Fuel Card</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Fuel Card Transaction */}
      <Dialog open={Boolean(cardTxnTarget)} onOpenChange={(o) => !o && setCardTxnTarget(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Fuel Card Txn ({cardTxnTarget?.card_number_masked})</DialogTitle></DialogHeader>
          <form onSubmit={handleRecordCardTxn} className="space-y-3">
            <div>
              <Label>Transaction Type</Label>
              <Select value={cardTxnForm.txn_type} onValueChange={(v) => setCardTxnForm({ ...cardTxnForm, txn_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="fuel_swipe">Diesel / Fuel Swipe (-)</SelectItem>
                  <SelectItem value="recharge">Card Recharge (+)</SelectItem>
                  <SelectItem value="cashback">Cashback (+)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Amount (₹)</Label><Input type="number" required value={cardTxnForm.amount} onChange={(e) => setCardTxnForm({ ...cardTxnForm, amount: e.target.value })} /></div>
              <div><Label>Liters (optional)</Label><Input type="number" step="0.01" value={cardTxnForm.liters} onChange={(e) => setCardTxnForm({ ...cardTxnForm, liters: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Odometer (km)</Label><Input type="number" value={cardTxnForm.odometer_reading} onChange={(e) => setCardTxnForm({ ...cardTxnForm, odometer_reading: e.target.value })} /></div>
              <div><Label>UTR / Slip No</Label><Input value={cardTxnForm.utr_or_slip_no} onChange={(e) => setCardTxnForm({ ...cardTxnForm, utr_or_slip_no: e.target.value })} /></div>
            </div>
            <DialogFooter><Button type="submit" className="rounded-xl">Record Transaction</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Log Accident Dialog */}
      <Dialog open={isAccModalOpen} onOpenChange={setIsAccModalOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader><DialogTitle>Log Vehicle Accident & Claim</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateAccident} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Truck</Label>
                <Select value={accForm.truck_id} onValueChange={(v) => selectTruckInto(v, setAccForm)}>
                  <SelectTrigger><SelectValue placeholder="Choose vehicle" /></SelectTrigger>
                  <SelectContent>{trucks.map((t) => <SelectItem key={t.id} value={t.id}>{t.truck_number || t.registration_number}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Driver</Label>
                <Select value={accForm.driver_id} onValueChange={(v) => {
                  const emp = drivers.find((d) => d.id === v);
                  setAccForm({ ...accForm, driver_id: v, driver_name: emp?.name || emp?.full_name || '' });
                }}>
                  <SelectTrigger><SelectValue placeholder="Driver" /></SelectTrigger>
                  <SelectContent>{drivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name || d.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Date</Label><Input type="date" required value={accForm.accident_date} onChange={(e) => setAccForm({ ...accForm, accident_date: e.target.value })} /></div>
              <div>
                <Label>Severity</Label>
                <Select value={accForm.severity} onValueChange={(v) => setAccForm({ ...accForm, severity: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="minor">Minor</SelectItem>
                    <SelectItem value="moderate">Moderate (Triggers Owner Alert)</SelectItem>
                    <SelectItem value="major">Major (Dispatch Block)</SelectItem>
                    <SelectItem value="total_loss">Total Loss</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Est. Repair Cost (₹)</Label><Input type="number" value={accForm.estimated_repair_cost} onChange={(e) => setAccForm({ ...accForm, estimated_repair_cost: e.target.value })} /></div>
              <div><Label>Police FIR #</Label><Input value={accForm.police_fir_number} onChange={(e) => setAccForm({ ...accForm, police_fir_number: e.target.value })} /></div>
            </div>
            <div><Label>Incident Description & Location</Label><Input required value={accForm.description} onChange={(e) => setAccForm({ ...accForm, description: e.target.value })} /></div>
            <DialogFooter><Button type="submit" className="rounded-xl bg-rose-600 hover:bg-rose-700">Save Accident Record</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Log Cleaning Dialog */}
      <Dialog open={isCleanModalOpen} onOpenChange={setIsCleanModalOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Log Vehicle Cleaning / Sanitization</DialogTitle></DialogHeader>
          <form onSubmit={handleLogCleaning} className="space-y-3">
            <div>
              <Label>Truck</Label>
              <Select value={cleanForm.truck_id} onValueChange={(v) => selectTruckInto(v, setCleanForm)}>
                <SelectTrigger><SelectValue placeholder="Choose truck" /></SelectTrigger>
                <SelectContent>{trucks.map((t) => <SelectItem key={t.id} value={t.id}>{t.truck_number || t.registration_number}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Cleaning Type</Label>
                <Select value={cleanForm.cleaning_type} onValueChange={(v) => setCleanForm({ ...cleanForm, cleaning_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="exterior_wash">Exterior Wash</SelectItem>
                    <SelectItem value="interior_cargo_bay">Interior Cargo Bay Wash</SelectItem>
                    <SelectItem value="sanitization">Sanitization</SelectItem>
                    <SelectItem value="deep_detailing">Deep Detailing</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Cost (₹)</Label><Input type="number" value={cleanForm.cost} onChange={(e) => setCleanForm({ ...cleanForm, cost: e.target.value })} /></div>
            </div>
            <div><Label>Wash Bay / Vendor</Label><Input value={cleanForm.vendor_or_staff_name} onChange={(e) => setCleanForm({ ...cleanForm, vendor_or_staff_name: e.target.value })} /></div>
            <DialogFooter><Button type="submit" className="rounded-xl">Log Cleaning</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
