import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import {
  Workflow, Play, Plus, RefreshCw, CheckCircle2, AlertTriangle,
  ShieldAlert, GitBranch, Flame, Lock, Unlock, Zap,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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

export default function AutomationRulesHubPage() {
  const [activeTab, setActiveTab] = useState('rules');
  const [loading, setLoading] = useState(true);
  const [schemaNotice, setSchemaNotice] = useState('');

  const [rules, setRules] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [gates, setGates] = useState([]);
  const [escalations, setEscalations] = useState([]);

  const [dryRunResult, setDryRunResult] = useState(null);
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    description: '',
    category: 'fleet_maintenance',
    trigger_event: 'truck.odometer_check',
    condition_logic: 'AND',
    field: 'kms_since_service',
    operator: 'gte',
    value: '10000',
    sla_hours: '24',
    block_dispatch_on_breach: true,
    escalate_to_owner_on_sla: true,
  });

  // Live Trip Gate Tester
  const [trips, setTrips] = useState([]);
  const [testTripId, setTestTripId] = useState('');
  const [gateEvalResult, setGateEvalResult] = useState(null);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    ...(pb.authStore?.token ? { Authorization: `Bearer ${pb.authStore.token}` } : {}),
  });

  const loadAll = async () => {
    setLoading(true);
    setSchemaNotice('');
    try {
      const [rRes, tRes, gRes, eRes, trList] = await Promise.all([
        fetch('/api/automation/rules', { headers: authHeaders() }),
        fetch('/api/automation/tasks?status=all', { headers: authHeaders() }),
        fetch('/api/automation/gates', { headers: authHeaders() }),
        fetch('/api/automation/escalations?status=all', { headers: authHeaders() }),
        pb.collection('trip_logs').getList(1, 30, { sort: '-date', $autoCancel: false }).catch(() => ({ items: [] })),
      ]);
      setTrips(trList?.items || []);

      const [rJson, tJson, gJson, eJson] = await Promise.all([rRes.json(), tRes.json(), gRes.json(), eRes.json()]);
      if (!rRes.ok && rJson?.code === 'SCHEMA_NOT_MIGRATED') {
        setSchemaNotice(rJson.error);
      } else {
        if (rRes.ok) setRules(rJson.rules || []);
        if (tRes.ok) setTasks(tJson.tasks || []);
        if (gRes.ok) setGates(gJson.gates || []);
        if (eRes.ok) setEscalations(eJson.escalations || []);
      }
    } catch (err) {
      toast.error('Failed to load Automation & Rules Hub');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleEvaluateAllNow = async () => {
    try {
      const res = await fetch('/api/automation/rules/evaluate-now', { method: 'POST', headers: authHeaders(), body: JSON.stringify({}) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Evaluation failed');
      toast.success(`Evaluated ${json.evalSummary?.evaluatedRules || 0} rules (${json.evalSummary?.totalMatches || 0} matches), ${json.slaSummary?.newlyEscalated || 0} newly escalated to Jai Bhavani Operations.`);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleDryRun = async (rule) => {
    try {
      const res = await fetch('/api/automation/rules/dry-run', { method: 'POST', headers: authHeaders(), body: JSON.stringify(rule) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Dry run failed');
      setDryRunResult({ ruleName: rule.name, ...json });
    } catch (err) { toast.error(err.message); }
  };

  const handleToggleRule = async (rule) => {
    try {
      const res = await fetch(`/api/automation/rules/${rule.id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ ...rule, is_active: !rule.is_active }),
      });
      if (!res.ok) throw new Error('Update failed');
      toast.success(`Rule ${rule.rule_code} ${rule.is_active ? 'paused' : 'activated'}`);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleSaveRule = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: ruleForm.name,
        description: ruleForm.description,
        category: ruleForm.category,
        trigger_mode: 'schedule',
        trigger_event: ruleForm.trigger_event,
        condition_logic: ruleForm.condition_logic,
        conditions_json: [{ field: ruleForm.field, operator: ruleForm.operator, value: isNaN(Number(ruleForm.value)) ? ruleForm.value : Number(ruleForm.value) }],
        actions_json: [
          { type: 'CREATE_TASK', category: 'Maintenance & Workshop', priority: 'High', assigned_role: 'fleet_manager' },
          { type: 'NOTIFY_BELL', priority: 'HIGH', target_role: 'manager' },
          ...(ruleForm.escalate_to_owner_on_sla ? [{ type: 'ESCALATE_OWNER', after_hours: Number(ruleForm.sla_hours || 24) }] : []),
        ],
        sla_hours: Number(ruleForm.sla_hours || 24),
        escalate_to_owner_on_sla: ruleForm.escalate_to_owner_on_sla,
        block_dispatch_on_breach: ruleForm.block_dispatch_on_breach,
      };
      const res = await fetch('/api/automation/rules', { method: 'POST', headers: authHeaders(), body: JSON.stringify(payload) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to save rule');
      toast.success(`Business rule "${json.rule?.name}" saved`);
      setIsRuleModalOpen(false);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleTaskStatus = async (taskId, status) => {
    try {
      const res = await fetch(`/api/automation/tasks/${taskId}`, { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ status }) });
      if (!res.ok) throw new Error('Failed to update task');
      toast.success(`Task marked ${status}`);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleToggleGate = async (gate, key) => {
    try {
      const res = await fetch(`/api/automation/gates/${gate.id}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ [key]: !gate[key] }),
      });
      if (!res.ok) throw new Error('Failed to update dependency gate');
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleTestTripGates = async () => {
    if (!testTripId) return toast.error('Select a trip first');
    try {
      const res = await fetch('/api/automation/gates/check', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ entity_type: 'trip_logs', entity_id: testTripId, target_stage: 'Dispatched' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Gate check failed');
      setGateEvalResult(json);
    } catch (err) { toast.error(err.message); }
  };

  const handleEscalationAction = async (escId, action) => {
    try {
      const res = await fetch(`/api/automation/escalations/${escId}/action`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error('Action failed');
      toast.success(`Escalation ${action}d`);
      await loadAll();
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <Helmet>
        <title>Business Rules, Dependencies & Escalation | Jai Bhavani Cargo</title>
      </Helmet>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-extrabold tracking-tight flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/15 rounded-2xl border border-indigo-500/30">
              <Workflow className="w-7 h-7 text-indigo-400" />
            </div>
            Business Rules, Stage Gates & Owner Escalation
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Configure IF/THEN automation rules (including Rule 01 Maintenance Overdue), deduplicated auto-tasks, backend stage gates, and SLA escalations to Jai Bhavani Operations.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleEvaluateAllNow} variant="secondary" className="rounded-xl">
            <Play className="w-4 h-4 mr-1.5 text-emerald-400" /> Run Rules & SLA Scan
          </Button>
          <Button onClick={() => setIsRuleModalOpen(true)} className="rounded-xl">
            <Plus className="w-4 h-4 mr-1.5" /> New Rule
          </Button>
        </div>
      </div>

      {schemaNotice && (
        <Card className="border-amber-500/50 bg-amber-500/10">
          <CardContent className="p-4 text-sm text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            Run <code className="px-1.5 py-0.5 bg-black/40 rounded font-mono">supabase/migrations/20261204_production_ops_finance_rules.sql</code> in Supabase SQL Editor.
          </CardContent>
        </Card>
      )}

      {dryRunResult && (
        <Card className="border-indigo-500/50 bg-indigo-500/10 rounded-2xl">
          <CardContent className="p-4 space-y-2">
            <div className="flex justify-between items-center">
              <div className="font-bold text-indigo-300">Dry-Run Preview: {dryRunResult.ruleName}</div>
              <Button size="sm" variant="ghost" onClick={() => setDryRunResult(null)}>Dismiss</Button>
            </div>
            <div className="text-xs text-slate-300">
              Evaluated {dryRunResult.evaluated_count} live records — <strong>{dryRunResult.matched_count}</strong> would trigger right now.
            </div>
            {dryRunResult.matches?.slice(0, 5).map((m, idx) => (
              <div key={idx} className="text-xs font-mono bg-black/30 px-3 py-1.5 rounded-lg">
                {m.entity_label} — kms_since_service: {m.kms_since_service ?? '-'} / target: {m.service_target_km ?? '-'}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="rounded-xl flex-wrap h-auto">
          <TabsTrigger value="rules"><Zap className="w-4 h-4 mr-1.5" /> Rules Builder ({rules.length})</TabsTrigger>
          <TabsTrigger value="tasks"><CheckCircle2 className="w-4 h-4 mr-1.5" /> Auto-Created Tasks ({tasks.length})</TabsTrigger>
          <TabsTrigger value="gates"><GitBranch className="w-4 h-4 mr-1.5" /> Dependency Gates ({gates.length})</TabsTrigger>
          <TabsTrigger value="escalations"><Flame className="w-4 h-4 mr-1.5 text-rose-400" /> Owner Escalations ({escalations.filter((e) => e.status === 'open').length} open)</TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="mt-4 space-y-3">
          {rules.map((r) => (
            <Card key={r.id} className="rounded-2xl border-border/60">
              <CardContent className="p-5 flex flex-col md:flex-row justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="font-mono text-[10px]">{r.rule_code}</Badge>
                    <h3 className="font-bold text-base">{r.name}</h3>
                    <Badge className={r.is_active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-300'}>
                      {r.is_active ? 'Active' : 'Paused'}
                    </Badge>
                    {r.block_dispatch_on_breach && <Badge className="bg-rose-500/20 text-rose-300">Dispatch Hold on Breach</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  <div className="text-[11px] font-mono text-indigo-300 pt-1">
                    Trigger: {r.trigger_event} • SLA: {r.sla_hours}h • Last matches: {r.last_triggered_count || 0}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="outline" className="rounded-xl" onClick={() => handleDryRun(r)}>
                    <Play className="w-3.5 h-3.5 mr-1" /> Dry Run
                  </Button>
                  <Button size="sm" variant="secondary" className="rounded-xl" onClick={() => handleToggleRule(r)}>
                    {r.is_active ? 'Pause' : 'Enable'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="tasks" className="mt-4">
          <Card className="rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rule / Entity</TableHead>
                  <TableHead>Task Title & Description</TableHead>
                  <TableHead>Assignee / Owner</TableHead>
                  <TableHead>SLA Due</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[10px]">{t.rule_code || 'SYSTEM'}</Badge>
                      <div className="text-xs font-bold mt-1">{t.entity_label}</div>
                    </TableCell>
                    <TableCell className="max-w-sm">
                      <div className="font-semibold text-sm">{t.title}</div>
                      <div className="text-xs text-muted-foreground">{t.description}</div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div>{t.assigned_to_name}</div>
                      {t.escalated_to_owner && <Badge className="bg-rose-500/20 text-rose-300 mt-1">Escalated: {t.escalated_to_name}</Badge>}
                    </TableCell>
                    <TableCell className="text-xs font-mono">{new Date(t.due_at).toLocaleString()}</TableCell>
                    <TableCell><Badge variant="outline">{t.status}</Badge></TableCell>
                    <TableCell className="text-right">
                      {t.status !== 'Completed' && (
                        <Button size="sm" variant="secondary" className="rounded-lg h-8" onClick={() => handleTaskStatus(t.id, 'Completed')}>
                          Complete
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {tasks.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No auto-created tasks yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="gates" className="mt-4 space-y-4">
          <Card className="rounded-2xl">
            <CardHeader className="pb-3"><CardTitle className="text-base">Live Pre-Dispatch Gate Diagnostic</CardTitle></CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-3 items-center">
              <Select value={testTripId} onValueChange={setTestTripId}>
                <SelectTrigger className="w-full sm:w-96 rounded-xl"><SelectValue placeholder="Choose a trip to verify dispatch readiness" /></SelectTrigger>
                <SelectContent>
                  {trips.map((tr) => <SelectItem key={tr.id} value={tr.id}>{tr.trip_id} — {tr.truck_number} ({tr.trip_status || 'Scheduled'})</SelectItem>)}
                </SelectContent>
              </Select>
              <Button onClick={handleTestTripGates} className="rounded-xl">Verify Prerequisites</Button>
            </CardContent>
            {gateEvalResult && (
              <CardContent className="pt-0 space-y-2">
                {gateEvalResult.checks?.map((c) => (
                  <div key={c.gate_code} className={`p-2.5 rounded-xl border text-xs flex justify-between items-center ${c.passed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-rose-500/10 border-rose-500/30 text-rose-200'}`}>
                    <span><strong>{c.gate_name}:</strong> {c.detail}</span>
                    <Badge className={c.passed ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}>{c.passed ? 'PASS' : c.is_blocking ? 'BLOCKED' : 'WARN'}</Badge>
                  </div>
                ))}
              </CardContent>
            )}
          </Card>

          <Card className="rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Entity & Target Stage</TableHead>
                  <TableHead>Gate Check</TableHead>
                  <TableHead>Enforcement</TableHead>
                  <TableHead className="text-right">Controls</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gates.map((g) => (
                  <TableRow key={g.id}>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[10px]">{g.entity_type} -&gt; {g.target_stage}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-sm">{g.gate_name}</div>
                      <div className="text-xs text-muted-foreground">{g.description}</div>
                    </TableCell>
                    <TableCell>
                      <Badge className={g.is_blocking ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}>
                        {g.is_blocking ? 'Hard Block (409)' : 'Warning Only'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button size="sm" variant="outline" className="rounded-lg h-8" onClick={() => handleToggleGate(g, 'is_blocking')}>
                        {g.is_blocking ? <Lock className="w-3.5 h-3.5 mr-1" /> : <Unlock className="w-3.5 h-3.5 mr-1" />}
                        {g.is_blocking ? 'Make Warn' : 'Make Hard Block'}
                      </Button>
                      <Button size="sm" variant="secondary" className="rounded-lg h-8" onClick={() => handleToggleGate(g, 'is_active')}>
                        {g.is_active ? 'Enabled' : 'Disabled'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="escalations" className="mt-4">
          <Card className="rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Escalated At</TableHead>
                  <TableHead>Title & Summary</TableHead>
                  <TableHead>Owner Target</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Owner Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {escalations.map((es) => (
                  <TableRow key={es.id}>
                    <TableCell className="text-xs">{new Date(es.escalated_at).toLocaleString()}</TableCell>
                    <TableCell className="max-w-md">
                      <div className="font-bold text-sm text-rose-300">{es.title}</div>
                      <div className="text-xs text-muted-foreground">{es.summary}</div>
                    </TableCell>
                    <TableCell className="text-xs font-bold">{es.owner_name}</TableCell>
                    <TableCell><Badge variant="outline">{es.status}</Badge></TableCell>
                    <TableCell className="text-right space-x-1.5">
                      {es.status === 'open' && (
                        <Button size="sm" variant="outline" className="rounded-lg h-8" onClick={() => handleEscalationAction(es.id, 'acknowledge')}>Acknowledge</Button>
                      )}
                      {es.status !== 'resolved' && (
                        <Button size="sm" variant="secondary" className="rounded-lg h-8" onClick={() => handleEscalationAction(es.id, 'resolve')}>Resolve</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {escalations.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No active owner escalations.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* New Business Rule Composer Dialog */}
      <Dialog open={isRuleModalOpen} onOpenChange={setIsRuleModalOpen}>
        <DialogContent className="rounded-2xl max-w-lg">
          <DialogHeader><DialogTitle>Create Business Rule (IF -&gt; THEN)</DialogTitle></DialogHeader>
          <form onSubmit={handleSaveRule} className="space-y-3">
            <div><Label>Rule Name</Label><Input required value={ruleForm.name} onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })} placeholder="e.g., High Priority Oil Check > 8000 km" /></div>
            <div><Label>Description</Label><Input value={ruleForm.description} onChange={(e) => setRuleForm({ ...ruleForm, description: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>IF Trigger Source</Label>
                <Select value={ruleForm.trigger_event} onValueChange={(v) => setRuleForm({ ...ruleForm, trigger_event: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="truck.odometer_check">Truck Odometer Check</SelectItem>
                    <SelectItem value="vehicle.cleaning_check">Vehicle Cleaning Overdue Check</SelectItem>
                    <SelectItem value="bank.exception_check">Aged Bank Exception Check</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Field</Label>
                <Input value={ruleForm.field} onChange={(e) => setRuleForm({ ...ruleForm, field: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Operator</Label>
                <Select value={ruleForm.operator} onValueChange={(v) => setRuleForm({ ...ruleForm, operator: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gte">&gt;=</SelectItem>
                    <SelectItem value="gt">&gt;</SelectItem>
                    <SelectItem value="lte">&lt;=</SelectItem>
                    <SelectItem value="eq">==</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Threshold Value</Label><Input value={ruleForm.value} onChange={(e) => setRuleForm({ ...ruleForm, value: e.target.value })} /></div>
              <div><Label>SLA Hours</Label><Input type="number" value={ruleForm.sla_hours} onChange={(e) => setRuleForm({ ...ruleForm, sla_hours: e.target.value })} /></div>
            </div>
            <DialogFooter><Button type="submit" className="rounded-xl">Save & Activate Rule</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
