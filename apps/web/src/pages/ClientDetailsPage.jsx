import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import pb from '@/lib/pocketbaseClient.js';
import { format } from 'date-fns';
import { toast } from 'sonner';

import Header from '@/components/Header.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import LoadingSpinner from '@/components/LoadingSpinner.jsx';
import ContactFormModal from '@/components/ContactFormModal.jsx';
import { ArrowLeft, Mail, Phone, MapPin, Building2, Save, FileText, TrendingUp, AlertCircle, Truck, Plus, Users, Landmark, Edit2, Trash2, Star } from 'lucide-react';
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

import { calculateClientMetrics } from '@/lib/clientPaymentUtils.js';
import { formatCurrency } from '@/lib/analyticsUtils.js';
import { formatMapUrl } from '@/lib/locationUtils.js';
import { cn } from '@/lib/utils.js';

const ClientDetailsPage = () => {
  const { clientId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [client, setClient] = useState(null);
  const [trips, setTrips] = useState([]);
  const [orgContacts, setOrgContacts] = useState([]);
  const [orgLocations, setOrgLocations] = useState([]);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [prefillLocationId, setPrefillLocationId] = useState('');
  
  const [billingType, setBillingType] = useState('');

  const loadOrgContactsAndLocations = async (cId, cName) => {
    try {
      const safeName = String(cName || '').replace(/"/g, '\\"');
      const filterStr = safeName
        ? `client_id = "${cId}" || client_name = "${safeName}"`
        : `client_id = "${cId}"`;
      const [contactsRes, locRes] = await Promise.all([
        pb.collection('contacts').getFullList({ filter: filterStr, sort: '-is_primary_for_location,warehouse_name,company_name', $autoCancel: false }).catch(() => []),
        fetch(`/api/locations?client_id=${encodeURIComponent(cId)}`).then(r => r.json()).catch(() => ({ data: [] })),
      ]);
      setOrgContacts(contactsRes || []);
      setOrgLocations(Array.isArray(locRes?.data) ? locRes.data : []);
    } catch (_) {}
  };

  useEffect(() => {
    const fetchClientData = async () => {
      try {
        setLoading(true);
        const [clientRes, tripsRes] = await Promise.all([
          pb.collection('clients').getOne(clientId, { $autoCancel: false }),
          pb.collection('trip_logs').getFullList({ filter: `client_id = "${clientId}"`, sort: '-date', $autoCancel: false })
        ]);
        
        setClient(clientRes);
        setBillingType(clientRes.billing_type || 'Spot');
        setTrips(tripsRes);
        await loadOrgContactsAndLocations(clientId, clientRes.client_name);
      } catch (err) {
        console.error('Failed to load client details:', err);
        toast.error('Could not load client profile');
        navigate('/client-analysis');
      } finally {
        setLoading(false);
      }
    };
    
    if (clientId) {
      fetchClientData();
    }
  }, [clientId, navigate]);

  const groupedLocationContacts = useMemo(() => {
    const groups = new Map();
    for (const loc of orgLocations) {
      groups.set(`loc:${loc.id}`, {
        key: `loc:${loc.id}`,
        locationId: loc.id,
        title: loc.name,
        subtitle: [loc.city, loc.state].filter(Boolean).join(', '),
        category: loc.category,
        mapUrl: loc.lat && loc.lng ? `https://www.google.com/maps?q=${loc.lat},${loc.lng}` : '',
        contacts: [],
      });
    }
    for (const c of orgContacts) {
      const k = c.location_id
        ? `loc:${c.location_id}`
        : (c.warehouse_name ? `wh:${c.warehouse_name.trim().toLowerCase()}` : 'unassigned');
      if (!groups.has(k)) {
        groups.set(k, {
          key: k,
          locationId: c.location_id || '',
          title: c.warehouse_name || 'Head Office / General Contacts',
          subtitle: c.city || '',
          category: c.warehouse_name ? 'WAREHOUSE' : 'CORPORATE',
          mapUrl: c.google_maps_url || '',
          contacts: [],
        });
      }
      groups.get(k).contacts.push(c);
    }
    return Array.from(groups.values());
  }, [orgLocations, orgContacts]);

  const handleDeleteContact = async (c) => {
    try {
      await pb.collection('contacts').delete(c.id, { $autoCancel: false });
      toast.success('Contact removed');
      await loadOrgContactsAndLocations(clientId, client?.client_name);
    } catch (err) {
      toast.error(err.message || 'Failed to delete contact');
    }
  };

  const handleUpdateBillingType = async () => {
    if (!billingType) return;
    setIsSaving(true);
    try {
      await pb.collection('clients').update(clientId, { billing_type: billingType }, { $autoCancel: false });
      setClient({ ...client, billing_type: billingType });
      toast.success('Billing type updated successfully');
    } catch (err) {
      console.error('Failed to update billing type', err);
      toast.error('Failed to update billing type');
    } finally {
      setIsSaving(false);
    }
  };

  const metrics = useMemo(() => calculateClientMetrics(clientId, trips, client?.billing_type || 'Spot'), [clientId, trips, client]);

  const formatTripDate = (dateVal) => {
    if (!dateVal) return '—';
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '—';
    return format(d, 'dd MMM yyyy');
  };

  const chartData = useMemo(() => {
    // Reverse trips so oldest is first for cumulative chart
    const chronologicalTrips = [...trips].sort((a,b) => new Date(a.date || 0) - new Date(b.date || 0));
    
    let cumulativeInvoiced = 0;
    let cumulativeReceived = 0;
    
    const timeSeries = chronologicalTrips.map(t => {
      const amt = t.revenue || 0;
      cumulativeInvoiced += amt;
      if (t.client_payment_status === 'received') {
        cumulativeReceived += amt;
      }
      
      let dateLabel = '—';
      if (t.date) {
        const d = new Date(t.date);
        if (!isNaN(d.getTime())) {
          dateLabel = format(d, 'dd MMM');
        }
      }
      
      return {
        date: dateLabel,
        invoiced: cumulativeInvoiced,
        received: cumulativeReceived,
        tripAmount: amt
      };
    });

    const statusData = [
      { name: 'Received', value: metrics.totalReceived, color: 'hsl(var(--success))' },
      { name: 'Pending', value: metrics.totalPending, color: 'hsl(var(--destructive))' }
    ].filter(d => d.value > 0);

    return { timeSeries, statusData };
  }, [trips, metrics]);

  if (loading) return <LoadingSpinner text="Loading client profile..." />;
  if (!client) return null;

  return (
    <>
      <Helmet><title>{client.client_name} - Details</title></Helmet>
      <Header />
      <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8 animate-in fade-in">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/clients')} className="rounded-full border shadow-sm">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{client.client_name}</h1>
              <p className="text-muted-foreground text-sm flex items-center gap-2 mt-1">
                <Building2 className="w-4 h-4" /> {client.company_name || 'Independent Client'}
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={() => navigate(`/clients/${client.id}/edit`)}>Edit Full Profile</Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="shadow-sm border-client-secondary bg-client-secondary/30 h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 mt-1 text-muted-foreground" />
                <div className="text-sm">
                  <p className="font-medium">Email</p>
                  <p className="text-muted-foreground break-all">{client.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 mt-1 text-muted-foreground" />
                <div className="text-sm">
                  <p className="font-medium">Phone</p>
                  <p className="text-muted-foreground">{client.phone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 mt-1 text-rose-500 shrink-0" />
                <div className="text-sm w-full">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">Address & Location</p>
                    {(client.google_maps_url || client.google_map_link || client.location_url || client.address) && (
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-rose-500 hover:text-rose-600 font-semibold text-xs flex items-center gap-1"
                        onClick={() => {
                          const target = client.google_maps_url || client.google_map_link || client.location_url || [client.address, client.city, client.state].filter(Boolean).join(', ');
                          window.open(formatMapUrl(target), '_blank');
                        }}
                      >
                        <MapPin className="w-3.5 h-3.5" /> Open Google Maps
                      </Button>
                    )}
                  </div>
                  <p className="text-muted-foreground mt-0.5">
                    {[client.address, client.city, client.state, client.postal_code].filter(Boolean).join(', ') || 'Not provided'}
                  </p>
                </div>
              </div>
              
              <div className="pt-3 mt-3 border-t border-border">
                <p className="text-sm font-medium mb-2">Billing Configuration</p>
                <div className="flex items-center gap-2">
                  <Select value={billingType} onValueChange={setBillingType}>
                    <SelectTrigger className="w-[140px] h-8 bg-background">
                      <SelectValue placeholder="Billing Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Spot">Spot</SelectItem>
                      <SelectItem value="Contract">Contract</SelectItem>
                    </SelectContent>
                  </Select>
                  {billingType !== client.billing_type && (
                    <Button size="sm" onClick={handleUpdateBillingType} disabled={isSaving} className="h-8">
                      {isSaving ? '...' : <Save className="w-4 h-4" />}
                    </Button>
                  )}
                </div>
              </div>
              {(client.munsiyana_applicable || client.isTdsApplicable) && (
                <div className="pt-3 mt-3 border-t border-border space-y-2">
                  <p className="text-sm font-medium">Contract Terms & Deductions</p>
                  <div className="space-y-1.5 text-xs">
                    {client.munsiyana_applicable && (
                      <div className="flex items-center justify-between p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                        <span className="text-amber-500 font-medium">Munsiyana Deduction:</span>
                        <span className="font-bold text-foreground">
                          {client.munsiyana_type === 'flat'
                            ? `Flat ₹${client.munsiyana_flat_amount || 300}`
                            : client.munsiyana_type === 'percentage'
                              ? `${client.munsiyana_flat_amount || 0}%`
                              : `${client.munsiyana_category === 'Agri_Commodity' ? 'Agri' : 'Corporate'} Slabs`}
                        </span>
                      </div>
                    )}
                    {client.isTdsApplicable && (
                      <div className="flex items-center justify-between p-2 rounded-lg bg-primary/10 border border-primary/20">
                        <span className="text-primary font-medium">TDS Deduction:</span>
                        <span className="font-bold text-foreground">{client.tdsRate || '2.00'}%</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="shadow-sm border-border bg-card">
              <CardContent className="p-5 flex flex-col justify-between h-full min-h-[120px]">
                <div className="flex items-center justify-between w-full">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Invoiced</p>
                    <p className="text-2xl font-bold text-foreground">{formatCurrency(metrics.totalInvoiced)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-primary/10 text-primary border border-primary/20">
                    <FileText className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4 w-full">
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="text-muted-foreground">Avg. Per Trip Revenue</span>
                    <span className="font-semibold text-primary">
                      {formatCurrency(metrics.totalTrips > 0 ? Math.round(metrics.totalInvoiced / metrics.totalTrips) : 0)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-primary/15 rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: '100%' }} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-border bg-card">
              <CardContent className="p-5 flex flex-col justify-between h-full min-h-[120px]">
                <div className="flex items-center justify-between w-full">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-success uppercase tracking-wider">Received</p>
                    <p className="text-2xl font-bold text-success">{formatCurrency(metrics.totalReceived)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-success/10 text-success border border-success/20">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4 w-full">
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="text-muted-foreground">Percentage of Total</span>
                    <span className="font-semibold text-success">{metrics.receivedPct}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-success/15 rounded-full overflow-hidden">
                    <div className="h-full bg-success rounded-full" style={{ width: `${metrics.receivedPct}%` }} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-border bg-card">
              <CardContent className="p-5 flex flex-col justify-between h-full min-h-[120px]">
                <div className="flex items-center justify-between w-full">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-destructive uppercase tracking-wider">Outstanding</p>
                    <p className="text-2xl font-bold text-destructive">{formatCurrency(metrics.outstandingBalance)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-destructive/10 text-destructive border border-destructive/20">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4 w-full">
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="text-muted-foreground">Percentage of Total</span>
                    <span className="font-semibold text-destructive">{metrics.pendingPct}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-destructive/15 rounded-full overflow-hidden">
                    <div className="h-full bg-destructive rounded-full" style={{ width: `${metrics.pendingPct}%` }} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-border bg-card">
              <CardContent className="p-5 flex flex-col justify-between h-full min-h-[120px]">
                <div className="flex items-center justify-between w-full">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Trips Logged</p>
                    <p className="text-2xl font-bold text-foreground">{metrics.totalTrips}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                    <Truck className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4 w-full">
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="text-muted-foreground">Delivered Pending Payment</span>
                    <span className="font-semibold text-destructive">{metrics.pendingTrips} trips</span>
                  </div>
                  <div className="h-1.5 w-full bg-amber-500/15 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-500 rounded-full" 
                      style={{ 
                        width: `${metrics.totalTrips > 0 ? (metrics.pendingTrips / metrics.totalTrips * 100) : 0}%` 
                      }} 
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 shadow-sm">
            <CardHeader><CardTitle>Cumulative Balance Over Time</CardTitle></CardHeader>
            <CardContent className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData.timeSeries} margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{fontSize: 12}} />
                  <YAxis tickFormatter={v => `₹${v/1000}k`} />
                  <Tooltip formatter={v => formatCurrency(v)} />
                  <Legend />
                  <Line type="stepAfter" dataKey="invoiced" name="Total Invoiced" stroke="hsl(var(--foreground))" strokeWidth={2} dot={false} />
                  <Line type="stepAfter" dataKey="received" name="Total Received" stroke="hsl(var(--success))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          
          <Card className="shadow-sm">
            <CardHeader><CardTitle>Payment Status Breakdown</CardTitle></CardHeader>
            <CardContent className="chart-container flex items-center justify-center min-h-[300px]">
              {chartData.statusData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={chartData.statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                      {chartData.statusData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={v => formatCurrency(v)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">No data to display</div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Trip History</CardTitle>
            <CardDescription>Detailed breakdown of all trips for this client.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="pl-4">Date</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Vehicle & Driver</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">Advance Received</TableHead>
                    <TableHead className="text-right">Received Balance</TableHead>
                    <TableHead className="text-right">Outstanding Balance</TableHead>
                    <TableHead className="text-center pr-4">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trips.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">No trips found for this client.</TableCell>
                    </TableRow>
                  ) : (
                    trips.map(trip => {
                      const revenue = Number(trip.revenue) || 0;
                      const advance = Number(trip.advance_received_from_client) || 0;
                      const received = (trip.client_payment_status === 'received' ? revenue : advance);
                      const isDelivered = !trip.trip_status || trip.trip_status === 'Delivered';
                      const isContract = (client?.billing_type || 'Spot') === 'Contract';
                      // Contract: outstanding only for delivered trips (advance deducted)
                      // Spot: outstanding = revenue - advance for all pending trips
                      const outstanding = trip.client_payment_status === 'received'
                        ? 0
                        : isContract
                          ? (isDelivered ? Math.max(0, revenue - advance) : 0)
                          : Math.max(0, revenue - advance);

                      return (
                        <TableRow key={trip.id} className="hover:bg-muted/30">
                          <TableCell className="pl-4 whitespace-nowrap">{formatTripDate(trip.date)}</TableCell>
                          <TableCell>
                            <p className="font-medium text-sm">{trip.route}</p>
                            {trip.cycle && <p className="text-xs text-muted-foreground truncate max-w-[250px]">{trip.cycle}</p>}
                          </TableCell>
                          <TableCell>
                            <p className="text-sm">{trip.truck_number}</p>
                            <p className="text-xs text-muted-foreground">{trip.driver_name}</p>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(revenue)}
                          </TableCell>
                          <TableCell className="text-right font-medium text-blue-500/90">
                            {formatCurrency(advance)}
                          </TableCell>
                          <TableCell className="text-right font-medium text-emerald-500/90">
                            {formatCurrency(received)}
                          </TableCell>
                          <TableCell className="text-right font-medium text-rose-500/90">
                            {formatCurrency(outstanding)}
                          </TableCell>
                          <TableCell className="text-center pr-4">
                            <span className={cn(
                              "inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border uppercase tracking-wider",
                              trip.client_payment_status === 'received' ? 'bg-success/10 text-success border-success/20' :
                              trip.client_payment_status === 'pending' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                              'bg-muted text-muted-foreground border-border'
                            )}>
                              {trip.client_payment_status || 'Blank'}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Saved Locations & Assigned Contacts */}
        <Card className="shadow-sm border-border bg-card">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" /> Saved Locations &amp; Organization Contacts ({orgContacts.length})
              </CardTitle>
              <CardDescription>
                Contacts assigned to specific saved warehouses and branches for {client.client_name}.
              </CardDescription>
            </div>
            <Button
              size="sm"
              onClick={() => { setEditingContact(null); setPrefillLocationId(''); setIsContactModalOpen(true); }}
              className="rounded-xl"
            >
              <Plus className="w-4 h-4 mr-1.5" /> Add Warehouse / Branch Contact
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {groupedLocationContacts.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground border border-dashed rounded-xl">
                No branch or warehouse contacts added yet. Click &ldquo;Add Warehouse / Branch Contact&rdquo; to assign contacts to a saved location.
              </div>
            ) : (
              groupedLocationContacts.map((grp) => (
                <div key={grp.key} className="rounded-xl border border-border/70 p-4 space-y-3 bg-muted/15">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Landmark className="w-4 h-4 text-amber-400 shrink-0" />
                      <div>
                        <div className="font-semibold text-sm flex items-center gap-2">
                          {grp.title}
                          {grp.category && <Badge variant="outline" className="text-[10px]">{grp.category}</Badge>}
                        </div>
                        {grp.subtitle && <div className="text-xs text-muted-foreground">{grp.subtitle}</div>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {grp.mapUrl && (
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-rose-400" onClick={() => window.open(formatMapUrl(grp.mapUrl), '_blank')}>
                          <MapPin className="w-3.5 h-3.5 mr-1" /> Map
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs rounded-lg"
                        onClick={() => { setEditingContact(null); setPrefillLocationId(grp.locationId || ''); setIsContactModalOpen(true); }}
                      >
                        <Plus className="w-3 h-3 mr-1" /> Add Here
                      </Button>
                    </div>
                  </div>
                  {grp.contacts.length === 0 ? (
                    <div className="text-xs text-muted-foreground italic pl-6">No contacts assigned to this saved location yet.</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {grp.contacts.map((c) => (
                        <div key={c.id} className="p-3 rounded-xl bg-background border border-border/60 flex flex-col justify-between gap-2">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-sm truncate">{c.contact_person || c.company_name}</span>
                              {c.is_primary_for_location && (
                                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px] shrink-0">
                                  <Star className="w-2.5 h-2.5 mr-0.5" /> Primary
                                </Badge>
                              )}
                            </div>
                            {c.designation && <div className="text-xs text-muted-foreground">{c.designation}</div>}
                            <div className="text-xs font-mono mt-1.5 text-primary flex items-center gap-1.5">
                              <Phone className="w-3 h-3" />
                              <a href={`tel:${c.phone_number}`} className="hover:underline">{c.phone_number}</a>
                            </div>
                            {c.email && (
                              <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5 truncate">
                                <Mail className="w-3 h-3 shrink-0" /> {c.email}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center justify-end gap-1 pt-1 border-t border-border/40">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditingContact(c); setPrefillLocationId(c.location_id || ''); setIsContactModalOpen(true); }}>
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-400" onClick={() => handleDeleteContact(c)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

      </div>

      <ContactFormModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        contact={editingContact}
        defaultClientId={clientId}
        defaultClientName={client?.client_name || ''}
        defaultLocationId={prefillLocationId}
        defaultCategory="Warehouse"
        onSuccess={() => loadOrgContactsAndLocations(clientId, client?.client_name)}
      />
    </>
  );
};

export default ClientDetailsPage;