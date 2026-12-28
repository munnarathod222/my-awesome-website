import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import {
  Landmark, UploadCloud, CheckCircle2, AlertTriangle, Search, RefreshCw,
  ArrowUpRight, ArrowDownLeft, FileSpreadsheet, RotateCcw, Plus, ShieldCheck,
  GitMerge, Eye, EyeOff, Lock, CalendarCheck2, BellRing, Trash2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

const formatInr = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function BankReconciliationPage() {
  const { currentUser } = useAuth();
  const isSuperuser = ['superuser', 'super_admin', 'owner'].includes(String(currentUser?.role || '').toLowerCase());

  const [loading, setLoading] = useState(true);
  const [schemaNotice, setSchemaNotice] = useState('');
  const [dashboard, setDashboard] = useState({ accounts: [], imports: [], transactions: [], matches: [] });
  const [targets, setTargets] = useState([]);
  const [activeTab, setActiveTab] = useState('exceptions');
  const [searchQuery, setSearchQuery] = useState('');
  const [directionFilter, setDirectionFilter] = useState('all');

  // Import Statement State
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [statementFile, setStatementFile] = useState(null);
  const [pdfPassword, setPdfPassword] = useState('');
  const [showPdfPassword, setShowPdfPassword] = useState(false);
  const [pdfPasswordError, setPdfPasswordError] = useState('');
  const [autoConfirmExact, setAutoConfirmExact] = useState(true);
  const [importing, setImporting] = useState(false);

  // Monthly Tally & Alert State
  const [monthlyStatus, setMonthlyStatus] = useState(null);
  const [selectedMonthKey, setSelectedMonthKey] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const prevY = m === 0 ? y - 1 : y;
    const prevM = m === 0 ? 12 : m;
    return `${prevY}-${String(prevM).padStart(2, '0')}`;
  });
  const [confirmingMonth, setConfirmingMonth] = useState(false);
  const [monthNotes, setMonthNotes] = useState('');

  // Add Bank Account Modal
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountForm, setAccountForm] = useState({ account_name: '', bank_name: 'HDFC Bank', account_last4: '', ifsc_code: '', opening_balance: '0' });

  // Manual Allocation Modal (supports single & multi-bill / balance payment splits)
  const [matchModalTxn, setMatchModalTxn] = useState(null);
  const [allocRows, setAllocRows] = useState([{ targetKey: '', matched_amount: '', tds_amount: '0' }]);
  const [matchNotes, setMatchNotes] = useState('');
  const [submittingMatch, setSubmittingMatch] = useState(false);

  // Reversal Modal (Superuser only)
  const [reverseMatchTarget, setReverseMatchTarget] = useState(null);
  const [reverseReason, setReverseReason] = useState('');

  const authHeaders = () => ({
    ...(pb.authStore?.token ? { Authorization: `Bearer ${pb.authStore.token}` } : {}),
  });

  const loadData = async () => {
    setLoading(true);
    setSchemaNotice('');
    try {
      const [dashRes, tgtRes, monthRes] = await Promise.all([
        fetch(`/api/bank-reconciliation/dashboard?direction=${directionFilter}&search=${encodeURIComponent(searchQuery)}`, { headers: authHeaders() }),
        fetch('/api/bank-reconciliation/targets', { headers: authHeaders() }),
        fetch(`/api/bank-reconciliation/monthly-status?month_key=${encodeURIComponent(selectedMonthKey)}&bank_account_id=${encodeURIComponent(selectedAccountId || '')}`, { headers: authHeaders() }),
      ]);
      const dashJson = await dashRes.json();
      const tgtJson = await tgtRes.json();
      const monthJson = await monthRes.json().catch(() => ({}));

      if (!dashRes.ok) {
        if (dashJson?.code === 'SCHEMA_NOT_MIGRATED') setSchemaNotice(dashJson.error);
        else toast.error(dashJson?.error || 'Failed to load bank reconciliation dashboard');
      } else {
        setDashboard({
          accounts: dashJson.accounts || [],
          imports: dashJson.imports || [],
          transactions: dashJson.transactions || [],
          matches: dashJson.matches || [],
        });
        if (!selectedAccountId && dashJson.accounts?.length > 0) {
          setSelectedAccountId(dashJson.accounts[0].id);
        }
      }
      if (tgtRes.ok) setTargets(tgtJson.targets || []);
      if (monthRes.ok) setMonthlyStatus(monthJson);
    } catch (err) {
      toast.error('Network error loading bank reconciliation data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [directionFilter, selectedMonthKey]);

  const stats = useMemo(() => {
    const txns = dashboard.transactions || [];
    const matched = txns.filter((t) => t.status === 'matched');
    const exceptions = txns.filter((t) => ['unmatched', 'exact_candidate', 'exception', 'partially_matched'].includes(t.status));
    const matchedTotal = matched.reduce((acc, t) => acc + Number(t.matched_amount || 0), 0);
    const unmatchedTotal = exceptions.reduce((acc, t) => acc + Number(t.unmatched_amount || t.amount || 0), 0);
    const primaryAcc = dashboard.accounts?.find((a) => a.id === selectedAccountId) || dashboard.accounts?.[0];
    return {
      totalRows: txns.length,
      matchedCount: matched.length,
      matchedTotal,
      exceptionCount: exceptions.length,
      unmatchedTotal,
      accountBalance: Number(primaryAcc?.current_balance || 0),
    };
  }, [dashboard, selectedAccountId]);

  const exceptionTxns = useMemo(
    () => (dashboard.transactions || []).filter((t) => ['unmatched', 'exact_candidate', 'exception', 'partially_matched'].includes(t.status)),
    [dashboard.transactions]
  );

  const reconciledTxns = useMemo(
    () => (dashboard.transactions || []).filter((t) => ['matched', 'ignored_internal'].includes(t.status)),
    [dashboard.transactions]
  );

  const isPdfSelected = Boolean(statementFile && /\.pdf$/i.test(statementFile.name));

  const handleImportStatement = async (e) => {
    e.preventDefault();
    if (!selectedAccountId) return toast.error('Select a target bank account first.');
    if (!statementFile) return toast.error('Choose an HDFC PDF, CSV, or Excel (.xls/.xlsx) statement file.');

    setPdfPasswordError('');
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append('statement', statementFile);
      fd.append('bank_account_id', selectedAccountId);
      fd.append('auto_confirm_exact', autoConfirmExact ? 'true' : 'false');
      if (pdfPassword) fd.append('pdf_password', pdfPassword);

      const res = await fetch('/api/bank-reconciliation/import', {
        method: 'POST',
        headers: authHeaders(),
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        if (json?.code === 'PDF_PASSWORD_REQUIRED' || json?.code === 'INVALID_PDF_PASSWORD') {
          setPdfPasswordError(json.error);
        }
        throw new Error(json?.error || 'Import failed');
      }

      const b = json.importBatch;
      toast.success(
        `Imported ${b.imported_rows} txns (${b.exact_matched_rows} exact matched, ${b.exception_rows} exceptions, ${b.duplicate_rows_skipped} duplicates skipped)`
      );
      if (!json.continuityVerified) {
        toast.warning(`Balance continuity warning on ${json.continuityWarnings?.length || 1} row(s). Check Import Batches.`);
      }
      setStatementFile(null);
      setPdfPassword('');
      setPdfPasswordError('');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmMonth = async () => {
    setConfirmingMonth(true);
    try {
      const res = await fetch('/api/bank-reconciliation/monthly-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          bank_account_id: selectedAccountId,
          month_key: selectedMonthKey,
          notes: monthNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to confirm monthly reconciliation');
      toast.success(`Monthly reconciliation confirmed & locked for ${selectedMonthKey}`);
      setMonthNotes('');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirmingMonth(false);
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/bank-reconciliation/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(accountForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to add bank account');
      toast.success('Bank account added');
      setIsAccountModalOpen(false);
      setAccountForm({ account_name: '', bank_name: 'HDFC Bank', account_last4: '', ifsc_code: '', opening_balance: '0' });
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openMatchModal = (txn) => {
    setMatchModalTxn(txn);
    const firstCand = Array.isArray(txn.candidate_json) && txn.candidate_json[0];
    setAllocRows([{
      targetKey: firstCand ? `${firstCand.target_type}::${firstCand.target_id}` : '',
      matched_amount: String(txn.unmatched_amount || txn.amount || ''),
      tds_amount: '0',
    }]);
    setMatchNotes('');
  };

  const addAllocRow = () => {
    setAllocRows((prev) => [...prev, { targetKey: '', matched_amount: '', tds_amount: '0' }]);
  };

  const removeAllocRow = (idx) => {
    setAllocRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateAllocRow = (idx, field, val) => {
    setAllocRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const handleConfirmMatch = async (e) => {
    e.preventDefault();
    if (!matchModalTxn) return;
    const validRows = allocRows.filter((r) => r.targetKey && Number(r.matched_amount) > 0);
    if (validRows.length === 0) return toast.error('Select at least one matching invoice/expense/entry and amount.');

    const allocations = [];
    for (const row of validRows) {
      const [tType, tId] = row.targetKey.split('::');
      if (row.targetKey === 'internal_transfer::INTERNAL' || row.targetKey === 'bank_charge::CHARGE') {
        allocations.push({
          target_type: tType,
          target_id: tId,
          target_label: tType === 'internal_transfer' ? 'Internal Bank Transfer / Sweep' : 'Bank Service Charge',
          matched_amount: Number(row.matched_amount),
          tds_amount: 0,
        });
      } else {
        const found = targets.find((t) => t.target_type === tType && t.target_id === tId);
        if (!found) return toast.error('One of the selected target records is no longer available.');
        allocations.push({
          target_type: found.target_type,
          target_id: found.target_id,
          target_label: found.target_label,
          matched_amount: Number(row.matched_amount),
          tds_amount: Number(row.tds_amount || 0),
        });
      }
    }

    setSubmittingMatch(true);
    try {
      const res = await fetch(`/api/bank-reconciliation/transactions/${matchModalTxn.id}/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          allocations,
          match_method: allocations.length > 1
            ? 'split_allocation'
            : (matchModalTxn.status === 'exact_candidate' ? 'exact_utr_amount' : 'manual_exact'),
          notes: matchNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Reconciliation failed');
      toast.success('Bank transaction matched & ledger updated cleanly');
      setMatchModalTxn(null);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingMatch(false);
    }
  };

  const handleReverseMatch = async (e) => {
    e.preventDefault();
    if (!reverseMatchTarget) return;
    try {
      const res = await fetch(`/api/bank-reconciliation/matches/${reverseMatchTarget.id}/reverse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ reason: reverseReason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Reversal failed');
      toast.success('Match reversed and audit event recorded');
      setReverseMatchTarget(null);
      setReverseReason('');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filteredTargets = useMemo(() => {
    if (!matchModalTxn) return [];
    return targets.filter((t) => t.direction === matchModalTxn.direction || t.target_type === 'cashbook');
  }, [targets, matchModalTxn]);

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <Helmet>
        <title>HDFC Bank Reconciliation | Jai Bhavani Cargo</title>
      </Helmet>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-extrabold tracking-tight flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/15 rounded-2xl border border-amber-500/30">
              <Landmark className="w-7 h-7 text-amber-400" />
            </div>
            Bank Transaction Reconciliation
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Import HDFC CSV/Excel statements, match strict 100% exact UTR + Amount credits & debits, and clear unmatched exceptions safely.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsAccountModalOpen(true)} className="rounded-xl">
            <Plus className="w-4 h-4 mr-1.5" /> Bank Account
          </Button>
          <Button variant="secondary" onClick={loadData} className="rounded-xl" disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>
      </div>

      {schemaNotice && (
        <Card className="border-amber-500/50 bg-amber-500/10">
          <CardContent className="p-4 flex items-center gap-3 text-amber-200 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400" />
            <span>{schemaNotice} — Please execute <code className="px-1.5 py-0.5 rounded bg-black/40 font-mono">supabase/migrations/20261204_production_ops_finance_rules.sql</code> in Supabase SQL Editor.</span>
          </CardContent>
        </Card>
      )}

      {monthlyStatus?.alert_due && (
        <Card className="border-amber-500/60 bg-amber-500/15">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 text-amber-200 text-sm">
              <BellRing className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
              <div>
                <div className="font-bold text-amber-300">Monthly Reconciliation Due ({monthlyStatus.month_key})</div>
                <div className="text-xs text-amber-200/90">
                  Upload your password-protected HDFC Bank PDF statement for {monthlyStatus.month_key}, match any pending balance payments, and click Confirm Monthly Reconciliation below.
                </div>
              </div>
            </div>
            <Badge className="bg-amber-500/30 text-amber-200 border-amber-400/40 shrink-0">Action Required</Badge>
          </CardContent>
        </Card>
      )}

      {/* Statement Import Panel */}
      <Card className="rounded-2xl border-border/60 bg-card/80">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" /> Import HDFC Bank Statement (PDF / CSV / XLS / XLSX)
          </CardTitle>
          <CardDescription>
            Upload your password-protected HDFC PDF or Excel statement. Duplicate rows across overlapping date ranges are skipped via SHA-256 fingerprinting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleImportStatement} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-3 space-y-1.5">
              <Label>Target Bank Account</Label>
              <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select bank account" />
                </SelectTrigger>
                <SelectContent>
                  {dashboard.accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.bank_name} — {acc.account_number_masked} ({acc.account_name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-3 space-y-1.5">
              <Label>HDFC Statement (.pdf, .csv, .xls, .xlsx)</Label>
              <Input
                type="file"
                accept=".pdf,.csv,.xls,.xlsx"
                onChange={(e) => {
                  setStatementFile(e.target.files?.[0] || null);
                  setPdfPasswordError('');
                }}
                className="rounded-xl cursor-pointer"
              />
            </div>
            {isPdfSelected && (
              <div className="md:col-span-2 space-y-1.5">
                <Label className="flex items-center gap-1"><Lock className="w-3.5 h-3.5 text-amber-400" /> PDF Password</Label>
                <div className="relative">
                  <Input
                    type={showPdfPassword ? 'text' : 'password'}
                    value={pdfPassword}
                    onChange={(e) => { setPdfPassword(e.target.value); setPdfPasswordError(''); }}
                    placeholder="Enter PDF password"
                    className={`rounded-xl pr-9 ${pdfPasswordError ? 'border-rose-500' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPdfPassword((v) => !v)}
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPdfPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {pdfPasswordError && <div className="text-[11px] text-rose-400">{pdfPasswordError}</div>}
              </div>
            )}
            <div className={`${isPdfSelected ? 'md:col-span-2' : 'md:col-span-4'} flex items-center gap-2 pb-2`}>
              <input
                id="autoConfirmExact"
                type="checkbox"
                checked={autoConfirmExact}
                onChange={(e) => setAutoConfirmExact(e.target.checked)}
                className="h-4 w-4 rounded accent-emerald-500"
              />
              <Label htmlFor="autoConfirmExact" className="text-xs cursor-pointer">
                Auto-confirm 100% Exact UTR+Amt
              </Label>
            </div>
            <div className="md:col-span-2">
              <Button type="submit" disabled={importing} className="w-full rounded-xl">
                <UploadCloud className="w-4 h-4 mr-1.5" /> {importing ? 'Importing...' : 'Import & Tally'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Monthly Statement Tally & Confirmation Panel */}
      {monthlyStatus && (
        <Card className="rounded-2xl border-emerald-500/30 bg-card/80">
          <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarCheck2 className="w-5 h-5 text-emerald-400" /> Monthly Tally & Confirmation ({selectedMonthKey})
              </CardTitle>
              <CardDescription>
                Verify Opening + Credits − Debits = Closing Balance, then confirm & lock the month.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="month"
                value={selectedMonthKey}
                onChange={(e) => setSelectedMonthKey(e.target.value)}
                className="w-40 rounded-xl"
              />
              {monthlyStatus.confirmation?.status === 'confirmed' ? (
                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 px-3 py-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Confirmed by {monthlyStatus.confirmation.confirmed_by}
                </Badge>
              ) : (
                <Badge variant="outline" className="border-amber-500/40 text-amber-300 px-3 py-1.5">
                  Pending Confirmation
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-muted/40">
                <div className="text-muted-foreground">Opening Balance</div>
                <div className="font-mono font-bold text-sm mt-0.5">{formatInr(monthlyStatus.summary?.opening_balance)}</div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/10">
                <div className="text-emerald-400">Bank Credits</div>
                <div className="font-mono font-bold text-sm text-emerald-300 mt-0.5">{formatInr(monthlyStatus.summary?.total_credits)}</div>
              </div>
              <div className="p-3 rounded-xl bg-rose-500/10">
                <div className="text-rose-400">Bank Debits</div>
                <div className="font-mono font-bold text-sm text-rose-300 mt-0.5">{formatInr(monthlyStatus.summary?.total_debits)}</div>
              </div>
              <div className="p-3 rounded-xl bg-blue-500/10">
                <div className="text-blue-400">Closing Balance</div>
                <div className="font-mono font-bold text-sm text-blue-300 mt-0.5">{formatInr(monthlyStatus.summary?.closing_balance)}</div>
              </div>
              <div className="p-3 rounded-xl bg-muted/40">
                <div className="text-muted-foreground">Matched / Open</div>
                <div className="font-bold text-sm mt-0.5">
                  {monthlyStatus.summary?.matched_count || 0} / {monthlyStatus.summary?.exception_count || 0}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-muted/40">
                <div className="text-muted-foreground">Math Check</div>
                <div className={`font-bold text-sm mt-0.5 ${monthlyStatus.summary?.math_balanced ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {monthlyStatus.summary?.math_balanced ? 'Balanced ✓' : 'Check Rows'}
                </div>
              </div>
            </div>
            {monthlyStatus.confirmation?.status !== 'confirmed' && (
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-end">
                <Input
                  value={monthNotes}
                  onChange={(e) => setMonthNotes(e.target.value)}
                  placeholder="Optional monthly sign-off notes..."
                  className="sm:max-w-xs rounded-xl"
                />
                <Button
                  onClick={handleConfirmMonth}
                  disabled={confirmingMonth || (monthlyStatus.summary?.total_rows || 0) === 0}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-500"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                  {confirmingMonth ? 'Confirming...' : `Confirm ${selectedMonthKey} Tally`}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="rounded-2xl"><CardContent className="p-4"><div className="text-xs text-muted-foreground">Total Transactions</div><div className="text-2xl font-black mt-1">{stats.totalRows}</div></CardContent></Card>
        <Card className="rounded-2xl border-emerald-500/30"><CardContent className="p-4"><div className="text-xs text-emerald-400">Matched Exact ({stats.matchedCount})</div><div className="text-xl font-black mt-1 text-emerald-300">{formatInr(stats.matchedTotal)}</div></CardContent></Card>
        <Card className="rounded-2xl border-amber-500/30"><CardContent className="p-4"><div className="text-xs text-amber-400">Exceptions Queue</div><div className="text-2xl font-black mt-1 text-amber-300">{stats.exceptionCount}</div></CardContent></Card>
        <Card className="rounded-2xl border-rose-500/30"><CardContent className="p-4"><div className="text-xs text-rose-400">Unreconciled Volume</div><div className="text-xl font-black mt-1 text-rose-300">{formatInr(stats.unmatchedTotal)}</div></CardContent></Card>
        <Card className="rounded-2xl border-blue-500/30"><CardContent className="p-4"><div className="text-xs text-blue-400">Latest Closing Balance</div><div className="text-xl font-black mt-1 text-blue-300">{formatInr(stats.accountBalance)}</div></CardContent></Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
          <Input
            placeholder="Search narration, UTR, ref, amount..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadData()}
            className="pl-9 rounded-xl"
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Select value={directionFilter} onValueChange={setDirectionFilter}>
            <SelectTrigger className="w-40 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Credits & Debits</SelectItem>
              <SelectItem value="credit">Credits (Receipts)</SelectItem>
              <SelectItem value="debit">Debits (Payouts)</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={loadData} className="rounded-xl">Filter</Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="rounded-xl">
          <TabsTrigger value="exceptions">Exceptions & Review Queue ({exceptionTxns.length})</TabsTrigger>
          <TabsTrigger value="reconciled">Reconciled Ledger ({reconciledTxns.length})</TabsTrigger>
          <TabsTrigger value="imports">Import Batches ({dashboard.imports.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="exceptions" className="mt-4">
          <Card className="rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Mode / UTR</TableHead>
                  <TableHead>Narration & Exception Reason</TableHead>
                  <TableHead className="text-right">Unmatched</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exceptionTxns.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-xs whitespace-nowrap">{tx.txn_date}</TableCell>
                    <TableCell>
                      {tx.direction === 'credit' ? (
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30"><ArrowDownLeft className="w-3 h-3 mr-1" />CR</Badge>
                      ) : (
                        <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30"><ArrowUpRight className="w-3 h-3 mr-1" />DR</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-bold">{tx.payment_mode}</div>
                      <div className="font-mono text-[11px] text-blue-400">{tx.extracted_utr || tx.chq_ref_no || 'No UTR'}</div>
                    </TableCell>
                    <TableCell className="max-w-md">
                      <div className="text-xs font-medium line-clamp-2">{tx.narration}</div>
                      <div className="text-[11px] text-amber-400 mt-0.5">{tx.exception_reason}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold">
                      {formatInr(tx.unmatched_amount || tx.amount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" onClick={() => openMatchModal(tx)} className="rounded-xl">
                        <GitMerge className="w-3.5 h-3.5 mr-1" /> Match
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {exceptionTxns.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">Zero unmatched bank exceptions.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="reconciled" className="mt-4">
          <Card className="rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>UTR / Ref</TableHead>
                  <TableHead>Narration</TableHead>
                  <TableHead>Linked Ledger Records</TableHead>
                  <TableHead className="text-right">Matched Amt</TableHead>
                  <TableHead className="text-right">Audit / Reverse</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reconciledTxns.map((tx) => {
                  const txMatches = dashboard.matches.filter((m) => m.bank_transaction_id === tx.id);
                  return (
                    <TableRow key={tx.id}>
                      <TableCell className="font-mono text-xs whitespace-nowrap">{tx.txn_date}</TableCell>
                      <TableCell className="font-mono text-xs text-emerald-400">{tx.extracted_utr || tx.chq_ref_no || '-'}</TableCell>
                      <TableCell className="max-w-xs text-xs">{tx.narration}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {txMatches.map((m) => (
                            <div key={m.id} className="flex items-center gap-2 text-xs">
                              <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-300">{m.match_method}</Badge>
                              <span>{m.target_label || m.target_id}</span>
                              {isSuperuser && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  title="Superuser Reverse Match"
                                  className="h-6 w-6 text-rose-400 hover:bg-rose-500/15"
                                  onClick={() => { setReverseMatchTarget(m); setReverseReason(''); }}
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-emerald-300">{formatInr(tx.matched_amount)}</TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {tx.reconciled_by || 'System'}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {reconciledTxns.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No reconciled transactions yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="imports" className="mt-4">
          <Card className="rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Uploaded At</TableHead>
                  <TableHead>File</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Imported / Skipped</TableHead>
                  <TableHead>Exact / Exceptions</TableHead>
                  <TableHead>Continuity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboard.imports.map((imp) => (
                  <TableRow key={imp.id}>
                    <TableCell className="text-xs">{new Date(imp.created_at).toLocaleString()}</TableCell>
                    <TableCell className="font-mono text-xs">{imp.file_name}</TableCell>
                    <TableCell className="text-xs">{imp.statement_from} to {imp.statement_to}</TableCell>
                    <TableCell className="text-xs">{imp.imported_rows} new / {imp.duplicate_rows_skipped} dupes skipped</TableCell>
                    <TableCell className="text-xs">{imp.exact_matched_rows} exact / {imp.exception_rows} review</TableCell>
                    <TableCell>
                      {imp.continuity_verified ? (
                        <Badge className="bg-emerald-500/20 text-emerald-300">Verified</Badge>
                      ) : (
                        <Badge className="bg-amber-500/20 text-amber-300">Warning ({imp.continuity_warnings?.length || 1})</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Manual / Multi-Bill Balance Match Dialog */}
      <Dialog open={Boolean(matchModalTxn)} onOpenChange={(o) => !o && setMatchModalTxn(null)}>
        <DialogContent className="max-w-2xl rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reconcile Bank Transaction (Exact / Balance / Multi-Bill)</DialogTitle>
            <DialogDescription>
              {matchModalTxn?.direction?.toUpperCase()} {formatInr(matchModalTxn?.unmatched_amount || matchModalTxn?.amount)} • UTR: {matchModalTxn?.extracted_utr || 'None'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmMatch} className="space-y-4">
            <div className="p-3 rounded-xl bg-muted/50 text-xs">{matchModalTxn?.narration}</div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Allocate Against Ledger Entries</Label>
                <Button type="button" size="sm" variant="outline" onClick={addAllocRow} className="rounded-xl h-7 text-xs">
                  <Plus className="w-3.5 h-3.5 mr-1" /> Split / Add Bill
                </Button>
              </div>
              {allocRows.map((row, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-border/60 space-y-2.5 bg-muted/20">
                  <div className="flex items-center gap-2">
                    <Select value={row.targetKey} onValueChange={(v) => updateAllocRow(idx, 'targetKey', v)}>
                      <SelectTrigger className="rounded-xl flex-1">
                        <SelectValue placeholder="Choose invoice, balance payment, expense, or internal transfer" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="internal_transfer::INTERNAL">Internal Bank Transfer / Own Account Sweep</SelectItem>
                        <SelectItem value="bank_charge::CHARGE">Bank Charges / GST Fee</SelectItem>
                        {filteredTargets.map((t) => (
                          <SelectItem key={`${t.target_type}::${t.target_id}`} value={`${t.target_type}::${t.target_id}`}>
                            [{t.target_type}] {t.target_label} — {formatInr(t.amount)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {allocRows.length > 1 && (
                      <Button type="button" size="icon" variant="ghost" onClick={() => removeAllocRow(idx)} className="text-rose-400 h-9 w-9">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Allocate Amount (₹)</Label>
                      <Input type="number" step="0.01" required value={row.matched_amount} onChange={(e) => updateAllocRow(idx, 'matched_amount', e.target.value)} className="rounded-xl" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">TDS Deducted (₹, Sec 194C)</Label>
                      <Input type="number" step="0.01" value={row.tds_amount} onChange={(e) => updateAllocRow(idx, 'tds_amount', e.target.value)} className="rounded-xl" />
                    </div>
                  </div>
                </div>
              ))}
              <div className="text-xs text-right text-muted-foreground">
                Total Allocated:{' '}
                <span className="font-mono font-bold text-foreground">
                  {formatInr(allocRows.reduce((s, r) => s + Number(r.matched_amount || 0), 0))}
                </span>
                {' / '}
                {formatInr(matchModalTxn?.unmatched_amount || matchModalTxn?.amount)}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Audit Notes</Label>
              <Input value={matchNotes} onChange={(e) => setMatchNotes(e.target.value)} placeholder="Verified UTR / balance payment ref..." className="rounded-xl" />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setMatchModalTxn(null)}>Cancel</Button>
              <Button type="submit" disabled={submittingMatch} className="rounded-xl">
                <CheckCircle2 className="w-4 h-4 mr-1.5" /> {submittingMatch ? 'Posting...' : 'Confirm Atomic Match'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Bank Account Dialog */}
      <Dialog open={isAccountModalOpen} onOpenChange={setIsAccountModalOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Add Company Bank Account</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateAccount} className="space-y-3">
            <div><Label>Account Label</Label><Input required value={accountForm.account_name} onChange={(e) => setAccountForm({ ...accountForm, account_name: e.target.value })} placeholder="HDFC Current Operations A/C" /></div>
            <div><Label>Bank Name</Label><Input required value={accountForm.bank_name} onChange={(e) => setAccountForm({ ...accountForm, bank_name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Last 4 Digits</Label><Input required maxLength={4} value={accountForm.account_last4} onChange={(e) => setAccountForm({ ...accountForm, account_last4: e.target.value })} placeholder="4821" /></div>
              <div><Label>IFSC Code</Label><Input value={accountForm.ifsc_code} onChange={(e) => setAccountForm({ ...accountForm, ifsc_code: e.target.value })} placeholder="HDFC0000240" /></div>
            </div>
            <div><Label>Opening Balance (₹)</Label><Input type="number" step="0.01" value={accountForm.opening_balance} onChange={(e) => setAccountForm({ ...accountForm, opening_balance: e.target.value })} /></div>
            <DialogFooter>
              <Button type="submit" className="rounded-xl">Save Bank Account</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Superuser Reversal Dialog */}
      <Dialog open={Boolean(reverseMatchTarget)} onOpenChange={(o) => !o && setReverseMatchTarget(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-400">
              <ShieldCheck className="w-5 h-5" /> Superuser Match Reversal
            </DialogTitle>
            <DialogDescription>
              Reversing restores the bank transaction to Exceptions and marks {reverseMatchTarget?.target_label} unpaid.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReverseMatch} className="space-y-3">
            <div>
              <Label>Mandatory Audit Reason</Label>
              <Input required minLength={5} value={reverseReason} onChange={(e) => setReverseReason(e.target.value)} placeholder="e.g., Wrong invoice linked, re-allocating..." />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setReverseMatchTarget(null)}>Cancel</Button>
              <Button type="submit" variant="destructive" className="rounded-xl">Reverse Match</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
