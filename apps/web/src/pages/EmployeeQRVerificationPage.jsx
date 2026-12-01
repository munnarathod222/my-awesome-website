import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import {
  ShieldCheck, ShieldAlert, CheckCircle2, User, Phone, Truck,
  Building2, Calendar, AlertTriangle, Clock, IdCard, KeyRound,
  Navigation, FileCheck2, Lock, XCircle,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function EmployeeQRVerificationPage() {
  const { empId } = useParams();
  const [loading, setLoading] = useState(true);
  const [dossier, setDossier] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [scanTime] = useState(new Date().toLocaleString());

  useEffect(() => {
    let active = true;
    async function verify() {
      setLoading(true);
      setErrorMsg('');
      try {
        const qs = window.location.search || '';
        const res = await fetch(`/api/fleet-custody/public/verify-driver/${encodeURIComponent(empId || '')}${qs}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data?.error || 'Verification service returned an error.');
          setDossier(null);
        } else {
          setDossier(data);
        }
      } catch (err) {
        if (active) setErrorMsg('Unable to reach verification server.');
      } finally {
        if (active) setLoading(false);
      }
    }
    verify();
    return () => { active = false; };
  }, [empId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-bold text-slate-400">Verifying Cryptographic Driver Pass...</p>
      </div>
    );
  }

  const badgeState = dossier?.badge_state || 'INVALID';
  const emp = dossier?.employee || null;
  const dl = dossier?.driving_license || null;
  const vehicle = dossier?.assigned_vehicle || null;
  const activeTrip = dossier?.active_trip || null;
  const keys = Array.isArray(dossier?.held_vehicle_keys) ? dossier.held_vehicle_keys : [];

  const isRevokedOrBad = !emp || ['INVALID', 'REVOKED', 'REVOKED_EXITED', 'TAMPERED_OR_SUPERSEDED'].includes(badgeState);
  const isUnsignedWarning = badgeState === 'UNVERIFIED_UNSIGNED_LOOKUP';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100 p-4 sm:p-6 font-sans flex flex-col items-center justify-center">
      <Helmet>
        <title>Driver & Staff QR Verification | Jai Bhavani Cargo</title>
        <meta name="description" content="Cryptographically verified identity and live trip assignment check for Jai Bhavani Cargo personnel." />
      </Helmet>

      <div className="w-full max-w-lg space-y-4">
        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full font-black text-xs uppercase tracking-wider bg-blue-600/20 border border-blue-500/30 text-blue-300">
            <Building2 className="w-4 h-4" /> Jai Bhavani Cargo Security Pass
          </div>
          <h1 className="text-2xl font-black text-white">Live Driver & Fleet Verification</h1>
          <p className="text-xs text-slate-400">Real-time database & signature verification • No cached credentials</p>
        </div>

        <Card className={`rounded-3xl border-2 shadow-2xl overflow-hidden bg-slate-900/95 ${
          isRevokedOrBad ? 'border-rose-500/80' : isUnsignedWarning ? 'border-amber-500/80' : 'border-emerald-500/70'
        }`}>
          <div className={`h-2.5 w-full ${
            isRevokedOrBad ? 'bg-rose-600' : isUnsignedWarning ? 'bg-amber-500' : 'bg-emerald-500'
          }`} />

          <CardContent className="p-6 space-y-5">
            {errorMsg ? (
              <div className="rounded-2xl bg-rose-500/15 border border-rose-500/40 p-4 text-center space-y-2">
                <XCircle className="w-8 h-8 text-rose-400 mx-auto" />
                <p className="font-bold text-rose-200">{errorMsg}</p>
              </div>
            ) : (
              <>
                <div className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
                  isRevokedOrBad
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                    : isUnsignedWarning
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                      : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isRevokedOrBad ? 'bg-rose-600 text-white' : isUnsignedWarning ? 'bg-amber-500 text-slate-950' : 'bg-emerald-600 text-white'
                    }`}>
                      {isRevokedOrBad ? <ShieldAlert className="w-6 h-6" /> : isUnsignedWarning ? <AlertTriangle className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
                    </div>
                    <div>
                      <div className="text-sm font-black uppercase tracking-tight">
                        {badgeState === 'VERIFIED_ACTIVE' && 'VERIFIED ACTIVE DRIVER'}
                        {badgeState === 'VALID_WITH_DL_WARNING' && 'ACTIVE — LICENSE EXPIRED WARNING'}
                        {badgeState === 'UNVERIFIED_UNSIGNED_LOOKUP' && 'UNSIGNED QR — VERIFY PHYSICAL ID'}
                        {badgeState === 'REVOKED' && 'ID CARD REVOKED'}
                        {badgeState === 'REVOKED_EXITED' && 'EXITED / TERMINATED PERSONNEL'}
                        {badgeState === 'TAMPERED_OR_SUPERSEDED' && 'SIGNATURE INVALID / SUPERSEDED'}
                        {badgeState === 'INVALID' && 'UNREGISTERED ID'}
                      </div>
                      <div className="text-[11px] opacity-85">
                        {dossier?.reason || (dossier?.cryptographically_signed
                          ? 'HMAC-SHA256 Digital Signature Verified'
                          : 'Unsigned URL lookup — request freshly minted signed ID')}
                      </div>
                    </div>
                  </div>
                  <Badge className={`font-black text-[10px] uppercase shrink-0 ${
                    isRevokedOrBad ? 'bg-rose-600 text-white' : isUnsignedWarning ? 'bg-amber-500 text-slate-950' : 'bg-emerald-600 text-white'
                  }`}>
                    {dossier?.cryptographically_signed ? 'SIGNED' : badgeState}
                  </Badge>
                </div>

                {emp && (
                  <>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                        {emp.photo_url ? (
                          <img src={emp.photo_url} alt={emp.name} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-8 h-8 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-xl font-black text-white truncate">{emp.name}</h2>
                        <div className="text-xs text-slate-400 font-semibold">{emp.role} • {emp.department}</div>
                        <div className="flex flex-wrap gap-2 mt-1.5">
                          <Badge variant="outline" className="font-mono text-[10px] border-slate-700 text-blue-300">
                            <IdCard className="w-3 h-3 mr-1" /> {emp.employee_code}
                          </Badge>
                          {emp.blood_group && (
                            <Badge variant="outline" className="text-[10px] border-rose-500/40 text-rose-300">
                              Blood: {emp.blood_group}
                            </Badge>
                          )}
                          {emp.phone_masked && (
                            <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-300">
                              <Phone className="w-3 h-3 mr-1" /> {emp.phone_masked}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-emerald-400" /> Assigned Truck
                        </div>
                        <div className="text-sm font-black text-white font-mono">
                          {vehicle ? vehicle.truck_number : 'Unassigned'}
                        </div>
                        {vehicle?.vehicle_type && (
                          <div className="text-[11px] text-slate-400">{vehicle.vehicle_type}</div>
                        )}
                      </div>

                      <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                          <FileCheck2 className="w-3.5 h-3.5 text-blue-400" /> Driving License
                        </div>
                        <div className="text-sm font-black text-white font-mono">
                          {dl?.number || 'On File'}
                        </div>
                        <div className={`text-[11px] font-bold ${
                          dl?.status === 'EXPIRED' ? 'text-rose-400' : dl?.status === 'EXPIRING_SOON' ? 'text-amber-400' : 'text-emerald-400'
                        }`}>
                          {dl?.expiry_date ? `Exp: ${dl.expiry_date} (${dl.status})` : dl?.status || 'Checked'}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-1.5">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                        <Navigation className="w-3.5 h-3.5 text-cyan-400" /> Current Active Trip
                      </div>
                      {activeTrip ? (
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-white">{activeTrip.trip_id} — {activeTrip.route}</div>
                            <div className="text-xs text-slate-400">Vehicle: {activeTrip.truck_number || vehicle?.truck_number || 'Assigned'}</div>
                          </div>
                          <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30">{activeTrip.status}</Badge>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400">No trip currently in Dispatched / In-Transit state.</div>
                      )}
                    </div>

                    {keys.length > 0 && (
                      <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-1.5">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-amber-400" /> Active Vehicle Keys in Custody
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {keys.map((k) => (
                            <Badge key={k.key_code} variant="outline" className="text-[11px] border-amber-500/40 text-amber-300 font-mono">
                              {k.truck_number} ({k.key_type}) • {k.key_code}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Checked: {scanTime}</span>
                  <span className="flex items-center gap-1"><Lock className="w-3 h-3" /> Live Verify API</span>
                </div>
              </>
            )}

            <div className="flex justify-center pt-1">
              <Button asChild variant="outline" size="sm" className="border-slate-700 text-slate-300 hover:text-white">
                <Link to="/login">Open Operations Portal</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
