import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import pb from '@/lib/pocketbaseClient.js';
import apiServerClient from '@/lib/apiServerClient.js';
import { logAuditEvent } from '@/lib/auditLogger.js';
import { deductFastagForTrip } from '@/lib/fastagUtils.js';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { Pencil, UploadCloud, AlertCircle, Truck, Loader2, CheckSquare, PlusCircle, Trash2, UserPlus, Search, Route as RouteIcon, Map, ExternalLink, MapPin, MessageSquare, Share2, Mail, ArrowRightLeft, FileCheck2, Users, Clock, MoreVertical, Radio } from 'lucide-react';
import { cn } from '@/lib/utils';
import TripEditModal from '@/components/TripEditModal.jsx';
import { TripPodQuickModal } from '@/components/TripProofUploadIcon.jsx';
import QuickDetentionModal from '@/components/QuickDetentionModal.jsx';
import BulkUploadTripsModal from '@/components/BulkUploadTripsModal.jsx';
import LoadingSpinner from '@/components/LoadingSpinner.jsx';
import AddTripModal from '@/components/AddTripModal.jsx';
import VendorSettlementModal from '@/components/VendorSettlementModal.jsx';
import { Receipt } from 'lucide-react';
import AddRecurringTripModal from '@/components/AddRecurringTripModal.jsx';
import PaymentRequestModal from '@/components/PaymentRequestModal.jsx';
import BulkAssignTripsModal from '@/components/BulkAssignTripsModal.jsx';
import TripReassignmentModal from '@/components/TripReassignmentModal.jsx';
import TripCompletionValidationDialog from '@/components/TripCompletionValidationDialog.jsx';
import DriverStandbyRegistryModal from '@/components/DriverStandbyRegistryModal.jsx';
import WhatsAppShareModal from '@/components/WhatsAppShareModal.jsx';
import SendMailDialog from '@/components/SendMailDialog.jsx';
import DispatchDocsViewerModal from '@/components/DispatchDocsViewerModal.jsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { formatCurrency } from '@/lib/analyticsUtils.js';
import { formatMapUrl } from '@/lib/locationUtils.js';
import { TRIP_STATUS_OPTIONS, getTripStatusLabel, getTripStatusColor, calculateTripDetention, isAtDeliveryDock } from '@/lib/tripStatusUtils.js';
import { filterActiveDrivers } from '@/lib/driverUtils.js';
import { motion } from 'framer-motion';

const InlineKmInput = ({ log, className, onUpdate }) => {
  const [val, setVal] = useState(log.kms || '');

  useEffect(() => {
    setVal(log.kms || '');
  }, [log.kms]);

  const handleBlur = async () => {
    const num = parseFloat(val);
    const original = parseFloat(log.kms) || 0;
    
    if ((isNaN(num) && !val && original === 0) || (num === original)) {
      return;
    }
    
    const updatedVal = isNaN(num) ? 0 : num;
    try {
      await pb.collection('trip_logs').update(log.id, { kms: updatedVal }, { $autoCancel: false });
      toast.success(`KMs updated for Trip ${log.trip_id}`);
      if (onUpdate) onUpdate(updatedVal);
    } catch (err) {
      console.error('Failed to update kms:', err);
      toast.error('Failed to update KMs');
      setVal(log.kms || '');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.target.blur();
    }
  };

  return (
    <Input
      type="number"
      value={val}
      onChange={(e) => setVal(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={cn(
        "w-20 h-8 text-center bg-background border-border focus-visible:ring-primary/40 rounded-lg text-sm font-semibold mx-auto",
        className
      )}
      placeholder="—"
    />
  );
};

const formatTripDate = (dateVal) => {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return '—';
  return format(d, 'dd MMM yyyy');
};

const formatTripDateShort = (dateVal) => {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return '—';
  return format(d, 'dd MMM');
};

const TripLogsPage = () => {
  const { currentUser } = useAuth();
  const isDispatcher = (currentUser?.role?.toLowerCase() === 'dispatcher') && currentUser?.email?.toLowerCase() !== 'munnarathod222@gmail.com';
  
  const [employees, setEmployees] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [tripLogs, setTripLogs] = useState([]);
  const [routeMap, setRouteMap] = useState({});
  
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [selectedTripId, setSelectedTripId] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [quickDetentionTrip, setQuickDetentionTrip] = useState(null);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);

  // Status Change Modals
  const [statusChangeTrip, setStatusChangeTrip] = useState(null);
  const [newTripStatus, setNewTripStatus] = useState('');
  const [isStatusUpdating, setIsStatusUpdating] = useState(false);
  const [paymentRequestTrip, setPaymentRequestTrip] = useState(null);
  const [settlementTrip, setSettlementTrip] = useState(null);
  const [whatsappConfig, setWhatsappConfig] = useState({ isOpen: false, trip: null, defaultTemplate: 'payment_confirmation' });
  const [selectedDocsTrip, setSelectedDocsTrip] = useState(null);
  const [mailOpen, setMailOpen] = useState(false);
  const [mailData, setMailData] = useState({ recipient: '', subject: '', body: '', html: '', label: '', attachment: null });

  // Emergency Reassignment, Completion Validation & Standby Pool Modals
  const [reassignTrip, setReassignTrip] = useState(null);
  const [podModalTrip, setPodModalTrip] = useState(null);
  const [validationDialogTrip, setValidationDialogTrip] = useState(null);
  const [standbyRegistryOpen, setStandbyRegistryOpen] = useState(false);
  const [preselectedStandbyDriver, setPreselectedStandbyDriver] = useState(null);

  const generateTripPDFBlob = (log) => {
    try {
      const doc = new jsPDF();
      const fmtVal = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`;
      
      // Header
      doc.setFontSize(22);
      doc.setTextColor(15, 23, 42);
      doc.setFont(undefined, 'bold');
      doc.text('JAI BHAVANI CARGO', 14, 25);
      
      doc.setFontSize(13);
      doc.setTextColor(100, 116, 139);
      doc.setFont(undefined, 'normal');
      doc.text('Official Trip Sheet Statement', 14, 33);
      
      // Info Block Box
      doc.setFillColor(248, 250, 252);
      doc.rect(14, 42, 182, 86, 'F');
      doc.rect(14, 42, 182, 86, 'S'); // border
      
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      
      let yPos = 56;
      const addRow = (label, val, highlight = false) => {
        doc.setFont(undefined, 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text(label, 20, yPos);
        
        doc.setFont(undefined, highlight ? 'bold' : 'normal');
        doc.setTextColor(highlight ? 99 : 15, highlight ? 102 : 23, highlight ? 241 : 42);
        doc.text(String(val || '—'), 75, yPos);
        yPos += 11;
      };
      
      addRow('Trip ID / LR Number:', log.lr_number || log.trip_id || '—', true);
      addRow('Truck Number:', log.truck_number || '—');
      addRow('Driver Name:', log.driver_name || '—');
      addRow('Route (Origin → Dest):', `${log.origin || '—'} to ${log.destination || '—'}`);
      addRow('Date of Dispatch:', log.start_date || '—');
      addRow('Freight Amount:', fmtVal(log.freight_amount), true);
      addRow('Trip Status:', log.trip_status || '—');
      
      // Footer watermark
      doc.setFontSize(9);
      doc.setTextColor(156, 163, 175);
      doc.setFont(undefined, 'italic');
      doc.text('System generated statement via JBC Cargo Portal.', 14, 145);
      
      return doc.output('blob');
    } catch (e) {
      console.error('Failed to generate Trip PDF:', e);
      return null;
    }
  };

  const triggerEmailTrip = (log) => {
    const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
    const html = `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden"><div style="background:linear-gradient(135deg,#1e293b,#0f172a);padding:20px 24px"><p style="color:#94a3b8;font-size:11px;font-weight:700;letter-spacing:2px;margin:0 0 6px">JAI BHAVANI CARGO</p><h2 style="color:#f8fafc;font-size:20px;font-weight:800;margin:0">Trip Sheet</h2><p style="color:#64748b;font-size:12px;margin:6px 0 0">LR No: ${log.lr_number || '—'}</p></div><div style="padding:20px 24px;background:#f8fafc"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td style="padding:7px 0;color:#64748b;font-weight:600;width:140px">Truck</td><td style="padding:7px 0;font-weight:700;color:#1e293b">${log.truck_number || '—'}</td></tr><tr><td style="padding:7px 0;color:#64748b;font-weight:600">Driver</td><td style="padding:7px 0;color:#1e293b">${log.driver_name || '—'}</td></tr><tr><td style="padding:7px 0;color:#64748b;font-weight:600">Route</td><td style="padding:7px 0;color:#1e293b">${log.origin || '—'} → ${log.destination || '—'}</td></tr><tr><td style="padding:7px 0;color:#64748b;font-weight:600">Date</td><td style="padding:7px 0;color:#1e293b">${log.start_date || '—'}</td></tr><tr><td style="padding:7px 0;color:#64748b;font-weight:600">Status</td><td style="padding:7px 0;font-weight:700;color:#6366f1">${log.trip_status || '—'}</td></tr><tr><td style="padding:7px 0;color:#64748b;font-weight:600">Freight</td><td style="padding:7px 0;font-weight:700;color:#059669">${fmt(log.freight_amount)}</td></tr><tr><td style="padding:7px 0;color:#64748b;font-weight:600">Payment</td><td style="padding:7px 0;color:#1e293b">${log.payment_status || '—'}</td></tr></table></div></div>`;
    
    const pdfBlob = generateTripPDFBlob(log);
    const fileName = `trip_sheet_${log.lr_number || log.trip_id || 'export'}.pdf`;

    setMailData({ 
      recipient: '', 
      subject: `Trip Sheet – ${log.truck_number || ''} | ${log.origin || ''} → ${log.destination || ''}`, 
      body: `Hi, please find the attached trip sheet document for LR# ${log.lr_number || 'N/A'}.`, 
      html, 
      label: `Trip – ${log.lr_number || ''}`,
      attachment: pdfBlob ? { blob: pdfBlob, name: fileName } : null
    });
    setMailOpen(true);
  };

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [tripStatusFilter, setTripStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 25;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, paymentFilter, tripStatusFilter]);

  // Bulk Selection & Action State
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkPaymentStatus, setBulkPaymentStatus] = useState('');
  const [bulkTripStatus, setBulkTripStatus] = useState('');
  const [isUpdatingBulk, setIsUpdatingBulk] = useState(false);
  
  const [deleteDialogData, setDeleteDialogData] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [assignDialogData, setAssignDialogData] = useState(null);
  const [bulkPaymentConfirmData, setBulkPaymentConfirmData] = useState(null);

  const fetchData = async () => {
    setDataLoading(true);
    setError(null);
    try {
      const [employeesData, trucksData, logsData, routesData] = await Promise.all([
        pb.collection('employees').getFullList({ filter: 'employee_type = "driver"', $autoCancel: false }),
        pb.collection('trucks').getFullList({ $autoCancel: false }),
        pb.collection('trip_logs').getFullList({ sort: '-date', expand: 'client_id', $autoCancel: false }),
        pb.collection('routes').getFullList({ $autoCancel: false }).catch(() => [])
      ]);
      
      // Build a lookup map keyed by route_id, route_name, route_code, and normalized variants for fast enrichment
      const rMap = {};
      routesData.forEach(r => {
        if (r.id) rMap[r.id] = r;
        if (r.route_name) {
          rMap[r.route_name] = r;
          rMap[r.route_name.trim()] = r;
          rMap[r.route_name.toUpperCase().trim()] = r;
          rMap[r.route_name.replace(/\s+/g, '')] = r;
        }
        if (r.route_code) {
          rMap[r.route_code] = r;
          rMap[r.route_code.trim()] = r;
          rMap[r.route_code.toUpperCase().trim()] = r;
          rMap[r.route_code.replace(/\s+/g, '')] = r;
        }
      });

      setEmployees(filterActiveDrivers(employeesData));
      setTrucks(trucksData);
      setTripLogs(logsData);
      setRouteMap(rMap);
    } catch (err) {
      console.error('[TripLogsPage] Error fetching data:', err);
      setError('Failed to load trip logs data. Please check your connection and try again.');
      toast.error('Failed to load data.');
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleEditClick = (tripId) => {
    setSelectedTripId(tripId);
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setSelectedTripId(null);
  };

  const handleBadgeClick = (trip) => {
    setStatusChangeTrip(trip);
    setNewTripStatus(trip.trip_status || 'Upcoming');
  };

  const safelyUpdateTripLog = async (tripId, updatePayload) => {
    try {
      return await pb.collection('trip_logs').update(tripId, updatePayload, { $autoCancel: false });
    } catch (err) {
      console.warn(`PocketBase direct update threw for trip ${tripId}, falling back to /api/trips:`, err);
      const res = await fetch(`/api/trips/${tripId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload)
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || errJson.message || err.message || 'Failed to update status');
      }
      return await res.json();
    }
  };

  const saveStatusChange = async () => {
    if (!statusChangeTrip) return;
    
    if (statusChangeTrip.trip_status === newTripStatus) {
      setStatusChangeTrip(null);
      return;
    }

    // Intercept Completed status to trigger strict 3-Gate Completion Validation
    if (newTripStatus === 'Completed') {
      const tripToValidate = statusChangeTrip;
      setStatusChangeTrip(null);
      setValidationDialogTrip(tripToValidate);
      return;
    }

    setIsStatusUpdating(true);
    try {
      const updatePayload = {
        trip_status: newTripStatus
      };
      if (newTripStatus === 'Arrived at Dock' && !statusChangeTrip.loading_dock_arrival_time) {
        updatePayload.loading_dock_arrival_time = new Date().toISOString();
      }
      if (newTripStatus === 'Dispatched' && !statusChangeTrip.dispatched_time) {
        updatePayload.dispatched_time = new Date().toISOString();
      }
      if ((newTripStatus === 'Arrived at Delivery Location' || newTripStatus === 'Reached Delivery Docket' || newTripStatus === 'Unloading in Progress') && !statusChangeTrip.delivery_dock_arrival_time) {
        updatePayload.delivery_dock_arrival_time = new Date().toISOString();
        updatePayload.detention_status = 'grace_period';
      }
      if (newTripStatus === 'Delivered' && !statusChangeTrip.delivered_time) {
        updatePayload.delivered_time = new Date().toISOString();
      }
      if (newTripStatus === 'Delivered' || newTripStatus === 'Completed') {
        if (statusChangeTrip.delivery_dock_arrival_time) {
          const det = calculateTripDetention({
            ...statusChangeTrip,
            delivered_time: updatePayload.delivered_time || statusChangeTrip.delivered_time || new Date().toISOString()
          });
          if (det) {
            updatePayload.detention_hours = det.billableHours;
            updatePayload.detention_amount = det.billableAmount;
            updatePayload.detention_status = det.isOverdue ? 'billable' : 'grace_period';
          }
        }
      }
      await safelyUpdateTripLog(statusChangeTrip.id, updatePayload);

      // Immediate FASTag Deduction sync for Delivered or Completed trips using normalized matching
      if ((newTripStatus === 'Delivered' || newTripStatus === 'Completed') && statusChangeTrip.trip_status !== newTripStatus) {
        deductFastagForTrip(statusChangeTrip);
      }
      
      // Update linked cashbook entries description with the new status
      try {
        const relatedTx = await pb.collection('cashbook').getFullList({
          filter: `reference_id = "${statusChangeTrip.id}"`,
          $autoCancel: false
        });
        for (const tx of relatedTx) {
          const cleanDesc = (tx.description || '').replace(/ \(Trip Status: .*?\)/, '');
          await pb.collection('cashbook').update(tx.id, {
            description: `${cleanDesc} (Trip Status: ${newTripStatus})`
          }, { $autoCancel: false });
        }
      } catch (txErr) {
        console.warn('Failed to sync cashbook description (non-critical):', txErr);
      }

      toast.success('Trip status updated & FASTag balance adjusted');

      logAuditEvent({
        action: 'STATUS_CHANGE',
        module: 'Trip Logs',
        recordId: statusChangeTrip.trip_id || statusChangeTrip.id,
        details: `Updated Trip Status from "${statusChangeTrip.trip_status || 'Draft'}" to "${newTripStatus}"`
      });

      // If marked Delivered, open the payment request modal (status already saved)
      if (newTripStatus === 'Delivered') {
        setPaymentRequestTrip(statusChangeTrip);
      }

      fetchData();
    } catch (err) {
      console.error('Update err:', err);
      toast.error('Failed to update status');
    } finally {
      setIsStatusUpdating(false);
      setStatusChangeTrip(null);
    }
  };

  const filteredLogs = tripLogs.filter(log => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = !query || 
      (log.trip_id && log.trip_id.toLowerCase().includes(query)) ||
      (log.driver_name && log.driver_name.toLowerCase().includes(query)) ||
      (log.route && log.route.toLowerCase().includes(query)) ||
      (log.truck_number && log.truck_number.toLowerCase().includes(query)) ||
      (log.lr_number && log.lr_number.toLowerCase().includes(query)) ||
      (log.eway_bill_number && log.eway_bill_number.toLowerCase().includes(query)) ||
      (log.eway_bill_no && log.eway_bill_no.toLowerCase().includes(query));

    const matchesPayment = paymentFilter === 'all' || 
      (paymentFilter === 'blank' ? !log.client_payment_status : log.client_payment_status === paymentFilter);
    const matchesStatus = tripStatusFilter === 'all' || log.trip_status === tripStatusFilter;
    return matchesSearch && matchesPayment && matchesStatus;
  });

  // Precomputed booked trucks lookup for O(1) conflict checks
  const bookedTrucksPerDate = useMemo(() => {
    const map = {};
    tripLogs.forEach(log => {
      if (log.trip_status === 'Cancelled' || !log.date || !log.truck_number) return;
      const dateStr = (log?.date || '').split(' ')[0];
      if (!map[dateStr]) {
        map[dateStr] = new Set();
      }
      map[dateStr].add(log.truck_number);
    });
    return map;
  }, [tripLogs]);

  // Paginated sublist of filtered logs
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredLogs.slice(start, start + itemsPerPage);
  }, [filteredLogs, currentPage, itemsPerPage]);

  const toggleSelectPage = (checked) => {
    if (checked) {
      const pageIds = paginatedLogs.map(log => log.id);
      setSelectedIds(prev => [...new Set([...prev, ...pageIds])]);
    } else {
      const pageIds = paginatedLogs.map(log => log.id);
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(rowId => rowId !== id) : [...prev, id]
    );
  };

  const handleBulkUpdate = async () => {
    if ((!bulkPaymentStatus && !bulkTripStatus) || selectedIds.length === 0) return;
    
    // Intercept bulk payment status received to aggregate totals and show confirmation modal
    if (bulkPaymentStatus === 'received' && selectedIds.length > 1) {
      const selectedTrips = tripLogs.filter(l => selectedIds.includes(l.id));
      let totalRev = 0;
      let totalAdv = 0;
      let totalTdsAmt = 0;
      let codes = [];
      
      selectedTrips.forEach(trip => {
        totalRev += Number(trip.revenue) || 0;
        totalAdv += Number(trip.advance_received_from_client) || 0;
        
        const client = trip.expand?.client_id;
        const isTds = client?.isTdsApplicable || false;
        const rate = isTds ? (Number(client?.tdsRate) || 2.0) : 0;
        const tdsAmt = Number(trip.revenue || 0) * (rate / 100);
        totalTdsAmt += Number(tdsAmt.toFixed(2));
        
        codes.push(trip.trip_id || 'N/A');
      });
      
      setBulkPaymentConfirmData({
        trips: selectedTrips,
        totalRevenue: totalRev,
        totalAdvances: totalAdv,
        totalTds: totalTdsAmt,
        netAmount: totalRev - totalAdv - totalTdsAmt,
        tripCodes: codes,
        tripIds: selectedIds
      });
      return;
    }
    
    setIsUpdatingBulk(true);
    try {
      const updates = {};
      if (bulkPaymentStatus) updates.client_payment_status = bulkPaymentStatus === 'blank' ? '' : bulkPaymentStatus;
      if (bulkTripStatus) updates.trip_status = bulkTripStatus;

      for (const id of selectedIds) {
        await pb.collection('trip_logs').update(id, updates, { $autoCancel: false });
        if (bulkTripStatus === 'Delivered' || bulkTripStatus === 'Completed') {
          const log = tripLogs.find(l => l.id === id);
          if (log) await deductFastagForTrip(log);
        }
      }
      
      toast.success(`${selectedIds.length} trip(s) updated successfully`);
      setSelectedIds([]);
      setBulkPaymentStatus('');
      setBulkTripStatus('');
      fetchData();
    } catch (err) {
      console.error('Bulk update error:', err);
      toast.error('Failed to update some trip logs. Please try again.');
    } finally {
      setIsUpdatingBulk(false);
    }
  };

  const handleConfirmBulkPayment = async () => {
    if (!bulkPaymentConfirmData) return;
    
    setIsUpdatingBulk(true);
    try {
      // 1. Create the single aggregate cashbook transaction (net of TDS and advances)
      const cashbookPayload = {
        date: format(new Date(), 'yyyy-MM-dd') + ' 12:00:00.000Z',
        description: `Bulk Final Payment - Trips: ${bulkPaymentConfirmData.tripCodes.join(', ')} (Net after TDS)`,
        amount: parseFloat(bulkPaymentConfirmData.netAmount.toFixed(2)),
        transaction_type: 'Income',
        category: 'Trip Revenue',
        added_by: currentUser?.id || pb.authStore.model?.id || '',
        reference_id: bulkPaymentConfirmData.tripIds.join(','),
        reference_type: 'bulk_trip_payment',
        status: 'Completed'
      };
      
      await pb.collection('cashbook').create(cashbookPayload, { $autoCancel: false });
      
      // 2. Update each of the selected trip logs and calculate respective TDS values sequentially to avoid SQLite locking
      for (const trip of bulkPaymentConfirmData.trips) {
        const client = trip.expand?.client_id;
        const isTds = client?.isTdsApplicable || false;
        const rate = isTds ? (Number(client?.tdsRate) || 2.0) : 0;
        const tdsAmt = Number(trip.revenue || 0) * (rate / 100);
        
        await pb.collection('trip_logs').update(trip.id, {
          client_payment_status: 'received',
          tds_deducted_receivable: Number(tdsAmt.toFixed(2))
        }, { $autoCancel: false });
      }
      
      toast.success(`Bulk payment registered successfully and ${bulkPaymentConfirmData.trips.length} trips updated.`);
      setSelectedIds([]);
      setBulkPaymentStatus('');
      setBulkTripStatus('');
      setBulkPaymentConfirmData(null);
      fetchData();
    } catch (err) {
      console.error('Bulk payment confirmation error:', err);
      const detail = err?.data ? JSON.stringify(err.data) : '';
      toast.error('Failed to confirm bulk payment: ' + (err.message || 'Unknown error') + (detail ? ' | ' + detail : ''));
    } finally {
      setIsUpdatingBulk(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteDialogData || deleteDialogData.length === 0) return;
    
    setIsDeleting(true);
    try {
      const targets = deleteDialogData.map(t => ({ id: t.id, trip_id: t.trip_id }));
      const deleteIds = targets.flatMap(t => [t.id, t.trip_id].filter(Boolean));

      // 1. Invoke direct Express API backend delete
      try {
        await apiServerClient.fetch('/trips/delete-bulk', {
          method: 'POST',
          body: JSON.stringify({ ids: deleteIds, trips: targets })
        });
      } catch (apiErr) {
        console.warn('apiServerClient bulk delete warning:', apiErr);
      }

      // 2. Invoke PocketBase collection SDK delete for each selected trip
      for (const trip of deleteDialogData) {
        try {
          let targetId = trip.id;
          // PocketBase record IDs are exactly 15 characters
          if (!targetId || String(targetId).startsWith('TRIP-') || String(targetId).length !== 15) {
            const queryVal = trip.trip_id || trip.id;
            const found = await pb.collection('trip_logs').getList(1, 1, {
              filter: `trip_id = "${queryVal}" || id = "${queryVal}"`,
              $autoCancel: false
            }).catch(() => ({ items: [] }));
            if (found.items && found.items.length > 0) {
              targetId = found.items[0].id;
            }
          }

          if (targetId && String(targetId).length === 15) {
            await pb.collection('trip_logs').delete(targetId, { $autoCancel: false });
          } else if (trip.id) {
            await pb.collection('trip_logs').delete(trip.id, { $autoCancel: false }).catch(() => {});
          }
        } catch (singleErr) {
          console.error('Single trip delete error:', singleErr);
        }
      }

      // 3. Update local state immediately so deleted trips disappear from table instantly
      const removedIds = deleteDialogData.flatMap(d => [d.id, d.trip_id].filter(Boolean));
      setTripLogs(prev => prev.filter(item => !removedIds.includes(item.id) && !removedIds.includes(item.trip_id)));
      setSelectedIds(prev => prev.filter(id => !removedIds.includes(id)));
      setDeleteDialogData(null);
      toast.success(`Successfully deleted ${deleteDialogData.length} trip record(s)`);

      // 4. Background refresh
      setTimeout(() => { fetchData(); }, 600);
    } catch (err) {
      console.error('Delete error:', err);
      toast.error(`Failed to delete trips: ${err.message || 'Database error'}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const updateTripField = async (tripId, fieldName, value) => {
    try {
      await pb.collection('trip_logs').update(tripId, { [fieldName]: value }, { $autoCancel: false });
      toast.success(`Updated ${fieldName === 'truck_number' ? 'truck' : 'driver'} successfully`);
      fetchData();
    } catch (err) {
      console.error(`Failed to update ${fieldName}:`, err);
      toast.error(`Failed to update ${fieldName}`);
    }
  };

  if (dataLoading) {


    return (
      <div className="h-full w-full flex items-center justify-center">
        <LoadingSpinner text="Loading trip logs and fleet data..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-12 text-center flex flex-col items-center justify-center min-h-[60vh]">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-destructive/10 mb-4 shadow-sm">
          <AlertCircle className="w-8 h-8 text-destructive" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Data Load Error</h2>
        <p className="text-muted-foreground mb-6 max-w-md">{error}</p>
        <Button onClick={fetchData} className="rounded-xl">Try Again</Button>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Trip Logs - Jai Bhavani Cargo</title>
      </Helmet>
      <div className="h-full w-full bg-background flex flex-col">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 md:py-4 flex-1 flex flex-col"
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3 shrink-0">
            <div>
              <h1 className="text-2xl font-heading font-extrabold tracking-tight text-foreground">Trip Logs</h1>
              <p className="text-xs text-muted-foreground mt-0.5">Manage fleet shipments, driver assignments, and monitor payment progress.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => setStandbyRegistryOpen(true)} variant="outline" size="sm" className="bg-card h-8 rounded-lg text-xs hover:border-emerald-500/50 text-emerald-400 border-emerald-500/30">
                <Users className="w-3.5 h-3.5 mr-1.5" /> Standby Drivers
              </Button>
              <Button onClick={() => setIsBulkModalOpen(true)} variant="outline" size="sm" className="bg-card h-8 rounded-lg text-xs hover:border-primary/50">
                <UploadCloud className="w-3.5 h-3.5 mr-1.5" /> Bulk Upload
              </Button>
              <Button onClick={() => setIsRecurringModalOpen(true)} variant="outline" size="sm" className="bg-card h-8 rounded-lg text-xs hover:border-primary/50">
                <RouteIcon className="w-3.5 h-3.5 mr-1.5" /> Add Recurring
              </Button>
              <Button onClick={() => setIsAddModalOpen(true)} size="sm" className="h-8 rounded-lg text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5 mr-1.5" /> Add New Trip
              </Button>
            </div>
          </div>

          <Card className="shadow-soft border-border/50 bg-card rounded-2xl flex-1 flex flex-col overflow-hidden">
            <CardHeader className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 py-3 px-4 border-b border-border/40 bg-secondary/5 shrink-0">
              <div className="flex items-center gap-2">
                <CardTitle className="font-heading text-sm font-extrabold uppercase tracking-wider text-slate-300">
                  Recent Shipments
                </CardTitle>
                <span className="text-[10px] text-muted-foreground bg-white/[0.03] border border-white/[0.05] px-2 py-0.5 rounded-md font-mono">
                  {filteredLogs.length} total
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <div className="relative flex-1 min-w-[160px] md:max-w-xs">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input 
                    placeholder="Search by Trip ID, route..." 
                    className="pl-8 h-8 text-xs bg-background rounded-lg"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={tripStatusFilter} onValueChange={setTripStatusFilter}>
                  <SelectTrigger className="w-[120px] h-8 text-xs bg-background rounded-lg">
                    <SelectValue placeholder="Trip Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-xs">
                    <SelectItem value="all">All Statuses</SelectItem>
                    {TRIP_STATUS_OPTIONS.map(status => (
                      <SelectItem key={status} value={status}>{status}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                  <SelectTrigger className="w-[120px] h-8 text-xs bg-background rounded-lg">
                    <SelectValue placeholder="Payment Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-xs">
                    <SelectItem value="all">All Payments</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="received">Paid</SelectItem>
                    <SelectItem value="delayed">Delayed</SelectItem>
                    <SelectItem value="blank">Unset</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-hidden flex flex-col">
              
              {selectedIds.length > 0 && (
                <div className="bg-primary/5 border-b border-primary/10 px-6 py-4 flex flex-wrap items-center gap-4 shrink-0">
                  <Badge variant="secondary" className="bg-background border-border text-foreground font-semibold px-3 py-1 text-sm shadow-sm rounded-lg">
                    <CheckSquare className="w-4 h-4 mr-2 text-primary" />
                    {selectedIds.length} selected
                  </Badge>
                  <div className="h-6 w-px bg-border hidden sm:block"></div>
                  
                  <Select value={bulkTripStatus} onValueChange={setBulkTripStatus}>
                    <SelectTrigger className="w-[160px] h-9 bg-background focus:ring-primary text-sm rounded-lg">
                      <SelectValue placeholder="Set Status..." />
                    </SelectTrigger>
                    <SelectContent>
                      {TRIP_STATUS_OPTIONS.map(status => (
                        <SelectItem key={status} value={status}>{status}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={bulkPaymentStatus} onValueChange={setBulkPaymentStatus}>
                    <SelectTrigger className="w-[160px] h-9 bg-background focus:ring-primary text-sm rounded-lg">
                      <SelectValue placeholder="Set Payment..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Mark Pending</SelectItem>
                      <SelectItem value="received">Mark Paid</SelectItem>
                      <SelectItem value="delayed">Mark Delayed</SelectItem>
                      <SelectItem value="blank">Clear Status</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button 
                    size="sm" 
                    className="rounded-lg shadow-sm"
                    onClick={handleBulkUpdate} 
                    disabled={(!bulkPaymentStatus && !bulkTripStatus) || isUpdatingBulk}
                  >
                    {isUpdatingBulk ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : 'Apply Updates'}
                  </Button>
                  
                  <div className="ml-auto flex items-center gap-3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="bg-background rounded-lg hover:border-primary/50"
                      onClick={() => setAssignDialogData(filteredLogs.filter(l => selectedIds.includes(l.id)))}
                      disabled={isUpdatingBulk || isDeleting}
                    >
                      <UserPlus className="w-4 h-4 mr-2" /> Assign Client
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      className="rounded-lg shadow-sm"
                      onClick={() => setDeleteDialogData(filteredLogs.filter(l => selectedIds.includes(l.id)))}
                      disabled={isUpdatingBulk || isDeleting}
                    >
                      <Trash2 className="w-4 h-4 mr-2 hidden sm:inline" /> Delete Selected
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={() => setSelectedIds([])}
                      className="text-muted-foreground hover:bg-secondary rounded-lg"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              {/* Desktop View Table (Hidden on mobile) */}
              <div className="hidden md:block overflow-x-auto flex-1 h-full">
                <Table>
                  <TableHeader className="bg-muted/30 sticky top-0 z-10 shadow-sm">
                    <TableRow className="hover:bg-transparent border-b-border/50">
                      <TableHead className="w-[50px] pl-6">
                        <Checkbox 
                          checked={paginatedLogs.length > 0 && paginatedLogs.every(log => selectedIds.includes(log.id))}
                          onCheckedChange={toggleSelectPage}
                          aria-label="Select page rows"
                        />
                      </TableHead>
                      <TableHead className="font-semibold text-muted-foreground">Trip ID</TableHead>
                      <TableHead className="font-semibold text-muted-foreground">Date</TableHead>
                      <TableHead className="font-semibold text-muted-foreground">Client Details</TableHead>
                      <TableHead className="font-semibold text-muted-foreground">Driver & Asset</TableHead>
                      <TableHead className="font-semibold text-muted-foreground">Route Info</TableHead>
                      <TableHead className="text-center font-semibold text-muted-foreground">Trip KMs</TableHead>
                      {!isDispatcher && <TableHead className="text-right font-semibold text-muted-foreground">Revenue</TableHead>}
                      {!isDispatcher && <TableHead className="text-right font-semibold text-muted-foreground">Advances</TableHead>}
                      <TableHead className="text-center font-semibold text-muted-foreground">Compliance & SLA</TableHead>
                      <TableHead className="text-center font-semibold text-muted-foreground">Trip State</TableHead>
                      {!isDispatcher && <TableHead className="text-center font-semibold text-muted-foreground">Payment</TableHead>}
                      <TableHead className="text-right pr-6 font-semibold text-muted-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={13} className="text-center py-20 text-muted-foreground">
                          <div className="w-16 h-16 rounded-2xl bg-secondary/50 flex items-center justify-center mx-auto mb-4">
                            <Truck className="w-8 h-8 opacity-40" />
                          </div>
                          <p className="text-lg font-medium text-foreground">No shipments found</p>
                          <p className="text-sm mt-1 mb-4">Try adjusting your filters or add a new log.</p>
                          {tripLogs.length === 0 && (
                            <Button onClick={() => setIsAddModalOpen(true)} className="rounded-xl shadow-sm">
                              Create First Trip
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedLogs.map(log => {
                        const isSelected = selectedIds.includes(log.id);
                        return (
                          <TableRow 
                            key={log.id} 
                            className={cn(
                              "transition-all duration-200 border-b-border/40 group",
                              isSelected ? "bg-primary/5" : "hover:bg-muted/30"
                            )}
                          >
                            <TableCell className="pl-6">
                              <Checkbox 
                                checked={isSelected}
                                onCheckedChange={() => toggleSelectRow(log.id)}
                                aria-label={`Select row ${log.id}`}
                              />
                            </TableCell>
                            <TableCell className="whitespace-nowrap font-mono text-sm text-primary">
                              <div className="font-bold">{log.trip_id || '-'}</div>
                              {log.lr_number && (
                                <div className="text-[11px] text-muted-foreground font-normal">LR: <span className="text-slate-200 font-semibold">{log.lr_number}</span></div>
                              )}
                              {(log.eway_bill_number || log.eway_bill_no) && (
                                <div className="text-[11px] text-sky-400 font-mono font-normal">E-Way: <span className="font-semibold">{log.eway_bill_number || log.eway_bill_no}</span></div>
                              )}
                            </TableCell>
                            <TableCell className="whitespace-nowrap font-medium text-sm text-foreground">
                              {formatTripDate(log.date)}
                            </TableCell>
                            <TableCell>
                              {log.expand?.client_id ? (
                                <span className="font-semibold text-sm text-foreground">{log.expand.client_id.client_name}</span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">Unassigned</span>
                              )}
                            </TableCell>
                            <TableCell className="py-2">
                              <div className="flex flex-col gap-1 min-w-[140px]">
                                <Select
                                  value={log.truck_number || ''}
                                  onValueChange={async (newTruck) => {
                                    if (!newTruck || newTruck === log.truck_number) return;
                                    const conflicting = tripLogs.find(otherLog => 
                                      otherLog.id !== log.id &&
                                      otherLog.truck_number === newTruck &&
                                      otherLog.trip_status !== 'Cancelled' &&
                                      (otherLog?.date || '').split(' ')[0] === (log?.date || '').split(' ')[0]
                                    );
                                    if (conflicting) {
                                      const proceed = window.confirm(`Warning: Truck ${newTruck} is already assigned to ${conflicting.trip_id || 'another trip'} on this date. Assign anyway?`);
                                      if (!proceed) return;
                                    }
                                    await updateTripField(log.id, 'truck_number', newTruck);
                                  }}
                                >
                                  <SelectTrigger className="h-7 border-none bg-transparent hover:bg-muted/80 px-2 py-0.5 font-bold text-sm text-foreground focus:ring-0 focus:ring-offset-0 [&>span]:line-clamp-1 w-full justify-start gap-1 rounded-md transition-colors">
                                    <SelectValue placeholder="Select Truck" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {trucks.map(t => {
                                      const dateStr = log.date ? (log?.date || '').split(' ')[0] : '';
                                      const isConflicted = bookedTrucksPerDate[dateStr]?.has(t.truck_number) && t.truck_number !== log.truck_number;
                                      return (
                                        <SelectItem key={t.id} value={t.truck_number}>
                                          <span>{t.truck_number} {isConflicted ? '(Booked today)' : ''}</span>
                                        </SelectItem>
                                      );
                                    })}
                                  </SelectContent>
                                </Select>

                                <Select
                                  value={log.driver_name || log.driver || ''}
                                  onValueChange={async (newDriver) => {
                                    if (!newDriver || newDriver === (log.driver_name || log.driver)) return;
                                    await updateTripField(log.id, 'driver_name', newDriver);
                                  }}
                                >
                                  <SelectTrigger className="h-6 border-none bg-transparent hover:bg-muted/80 px-2 py-0.5 text-xs text-muted-foreground font-medium focus:ring-0 focus:ring-offset-0 [&>span]:line-clamp-1 w-full justify-start gap-1 rounded-md transition-colors -mt-1">
                                    <SelectValue placeholder="Select Driver">
                                      {log.driver_name || log.driver || 'Select Driver'}
                                    </SelectValue>
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Temporary Driver" className="font-semibold text-amber-600 dark:text-amber-400">
                                      ⚡ Temporary Driver
                                    </SelectItem>
                                    {(log.driver_name || log.driver) && 
                                     (log.driver_name || log.driver) !== 'Temporary Driver' &&
                                     !employees.some(e => e.name === (log.driver_name || log.driver)) && (
                                      <SelectItem value={log.driver_name || log.driver}>
                                        {log.driver_name || log.driver}
                                      </SelectItem>
                                    )}
                                    {filterActiveDrivers(employees, log.driver_name || log.driver).map(e => (
                                      <SelectItem key={e.id} value={e.name}>
                                        {e.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </TableCell>
                            <TableCell className="py-2">
                               {(() => {
                                 const cleanRouteStr = (log.route || '').trim().toUpperCase();
                                 const routeRec = routeMap[log.route_id] || 
                                                  routeMap[cleanRouteStr] || 
                                                  routeMap[cleanRouteStr.replace(/\s+/g, '')];
                                 const stops = Array.isArray(routeRec?.stops) ? routeRec.stops : [];
                                 
                                 // Build structured list of locations/stops, prioritizing Route Master origin/destination
                                 let locations = [];
                                 if (routeRec) {
                                   const startLocName = routeRec.origin || routeRec.start_location || log.origin || 'Start';
                                   locations.push({
                                     name: startLocName,
                                     mapLink: routeRec.start_location_map_link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(startLocName)}`,
                                     type: 'origin'
                                   });
                                   
                                   const sortedStops = [...stops].sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
                                   sortedStops.forEach(s => {
                                     locations.push({
                                       name: s.stop_name,
                                       mapLink: s.map_link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.stop_name)}`,
                                       type: 'stop'
                                     });
                                   });
                                   
                                   let endLocName = routeRec.destination || routeRec.end_location || log.destination || 'End';
                                   if (endLocName === 'HUZURABAD' || cleanRouteStr.includes('WARK') || cleanRouteStr.includes('MHYD')) {
                                     endLocName = 'TUKKUGUDA';
                                   }
                                   locations.push({
                                     name: endLocName,
                                     mapLink: routeRec.end_location_map_link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endLocName)}`,
                                     type: 'destination'
                                   });
                                 } else if (cleanRouteStr.includes('WARK') || cleanRouteStr.includes('MHYD') || cleanRouteStr.includes('HUZURABAD')) {
                                   locations = [
                                     { name: 'WARANGAL', mapLink: 'https://www.google.com/maps/search/?api=1&query=WARANGAL', type: 'origin' },
                                     { name: 'TUKKUGUDA', mapLink: 'https://www.google.com/maps/search/?api=1&query=TUKKUGUDA', type: 'destination' }
                                   ];
                                 } else if (log.route && log.route.includes('->')) {
                                   const parts = (log?.route || '').split('->').map(p => p.trim());
                                   parts.forEach((part, idx) => {
                                     let type = 'stop';
                                     if (idx === 0) type = 'origin';
                                     else if (idx === parts.length - 1) type = 'destination';
                                     
                                     let name = part;
                                     if (name === 'HUZURABAD' || (idx === parts.length - 1 && (part === 'MHYD' || part === 'HUZURABAD'))) {
                                       name = 'TUKKUGUDA';
                                     }

                                     locations.push({
                                       name,
                                       mapLink: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`,
                                       type
                                     });
                                   });
                                 } else if (log.route) {
                                   locations.push({
                                     name: log.route,
                                     mapLink: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(log.route)}`,
                                     type: 'origin'
                                   });
                                 }

                                if (locations.length === 0) return <span className="text-muted-foreground">—</span>;

                                return (
                                  <div className="flex flex-col gap-1.5 min-w-[200px] max-w-[280px]">
                                    {/* Route Title & Combined Link */}
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-bold text-xs text-foreground font-heading tracking-wide uppercase leading-tight truncate max-w-[190px]" title={log.route}>
                                        {log.route || 'Unknown'}
                                      </span>
                                      {routeRec?.google_map_link && (
                                        <a
                                          href={formatMapUrl(routeRec.google_map_link, log.route || 'Trip Route')}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={e => e.stopPropagation()}
                                          title="Open full trip map"
                                          className="text-emerald-500 hover:text-emerald-400 p-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all shrink-0"
                                        >
                                          <Map className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>

                                    {/* Sequential Stepper Flow */}
                                    <div className="flex items-center flex-wrap gap-x-1 gap-y-1.5 text-[9px] font-bold tracking-tight">
                                      {locations.map((loc, idx) => {
                                        let badgeColor = "border-sky-500/20 bg-sky-500/5 text-sky-400 hover:bg-sky-500/15";
                                        if (loc.type === 'stop') {
                                          badgeColor = "border-amber-500/20 bg-amber-500/5 text-amber-400 hover:bg-amber-500/15";
                                        } else if (loc.type === 'destination') {
                                          badgeColor = "border-emerald-500/20 bg-emerald-500/5 text-emerald-400 hover:bg-emerald-500/15";
                                        }

                                        return (
                                          <React.Fragment key={idx}>
                                            {idx > 0 && (
                                              <span className="text-muted-foreground/30 px-0.5 select-none font-medium text-[11px]">→</span>
                                            )}
                                            {loc.mapLink ? (
                                              <a
                                                href={formatMapUrl(loc.mapLink, loc.name)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={e => e.stopPropagation()}
                                                title={`Navigate to ${loc.name}`}
                                                className={cn(
                                                  "inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border transition-all duration-200 shadow-sm leading-tight shrink-0",
                                                  badgeColor
                                                )}
                                              >
                                                <MapPin className="w-2.5 h-2.5 opacity-80" />
                                                <span className="truncate max-w-[68px]">{loc.name}</span>
                                              </a>
                                            ) : (
                                              <span className={cn("inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border shadow-sm leading-tight shrink-0", badgeColor.replace('hover:bg-', ''))}>
                                                <span className="truncate max-w-[68px]">{loc.name}</span>
                                              </span>
                                            )}
                                          </React.Fragment>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })()}
                            </TableCell>
                            <TableCell className="text-center">
                              <InlineKmInput 
                                log={log} 
                                onUpdate={(newVal) => {
                                  setTripLogs(prev => prev.map(t => t.id === log.id ? { ...t, kms: newVal } : t));
                                }} 
                              />
                            </TableCell>
                            {!isDispatcher && (
                              <TableCell className="text-right">
                                <div className="text-sm font-bold text-foreground">
                                  {formatCurrency(log.revenue)}
                                </div>
                                {(Number(log.detention_amount) > 0 || Number(log.loading_charges) > 0 || Number(log.unloading_charges) > 0 || Number(log.broker_commission) > 0 || Number(log.munsiyana) > 0) && (
                                  <div className="flex flex-col items-end gap-0.5 mt-1 text-[9px] font-mono">
                                    {Number(log.detention_amount) > 0 && (
                                      <span 
                                        onClick={() => setQuickDetentionTrip(log)}
                                        className="text-amber-400 font-bold cursor-pointer hover:underline flex items-center gap-0.5"
                                        title={"Detention: " + (log.detention_days || 0) + "d @ ₹" + (log.detention_rate_per_day || 1500) + "/day"}
                                      >
                                        <span>⏳ Det:</span>
                                        <span>+₹{Number(log.detention_amount).toLocaleString('en-IN')} ({log.detention_days || 0}d)</span>
                                      </span>
                                    )}
                                    {Number(log.loading_charges) > 0 && (
                                      <span className={log.loading_paid_by === 'company' ? "text-amber-500 font-semibold" : "text-blue-400 font-semibold"}>
                                        Load: +₹{Number(log.loading_charges).toLocaleString('en-IN')} {log.loading_paid_by === 'company' ? '(Co)' : '(Cl)'}
                                      </span>
                                    )}
                                    {Number(log.unloading_charges) > 0 && (
                                      <span className={log.unloading_paid_by === 'company' ? "text-amber-500 font-semibold" : "text-blue-400 font-semibold"}>
                                        Unload: +₹{Number(log.unloading_charges).toLocaleString('en-IN')} {log.unloading_paid_by === 'company' ? '(Co)' : '(Cl)'}
                                      </span>
                                    )}
                                    {Number(log.broker_commission) > 0 && (
                                      <span className="text-purple-400 font-semibold">
                                        Broker: -₹{Number(log.broker_commission).toLocaleString('en-IN')}
                                      </span>
                                    )}
                                    {Number(log.munsiyana) > 0 && (
                                      <span className="text-rose-400 font-semibold">
                                        Mun: -₹{Number(log.munsiyana).toLocaleString('en-IN')}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </TableCell>
                            )}
                            {!isDispatcher && (
                              <TableCell className="text-right">
                                {(() => {
                                  const rev = Number(log.revenue || log.freight_amount) || 0;
                                  const det = Number(log.detention_amount) || 0;
                                  const load = log.loading_paid_by !== 'company' ? (Number(log.loading_charges) || 0) : 0;
                                  const unload = log.unloading_paid_by !== 'company' ? (Number(log.unloading_charges) || 0) : 0;
                                  const adv = Number(log.advance_received_from_client) || 0;
                                  const toll = Number(log.toll_deduction) || 0;
                                  const netBal = Math.max(0, rev + det + load + unload - adv - toll);

                                  return (
                                    <div className="flex flex-col items-end gap-0.5">
                                      <span className="text-xs font-medium text-success bg-success/10 px-1.5 py-0.5 rounded" title="Received from Client">
                                        Adv: +{adv > 0 ? formatCurrency(adv) : '₹0'}
                                      </span>
                                      <span className="text-xs font-bold text-emerald-400 font-mono" title={"Net Balance Due: ₹" + netBal.toLocaleString('en-IN') + " (Gross ₹" + (rev + det + load + unload).toLocaleString('en-IN') + " - Adv ₹" + adv.toLocaleString('en-IN') + ")"}>
                                        Bal: ₹{netBal.toLocaleString('en-IN')}
                                      </span>
                                    </div>
                                  );
                                })()}
                              </TableCell>
                            )}

                            {/* Compliance Documents & SLA Tracker Cell */}
                            <TableCell className="text-center whitespace-nowrap">
                              <div className="flex flex-col items-center gap-1">
                                {(() => {
                                  const docCount = (log.lr_file_url || log.lr_file || log.lr_number ? 1 : 0) + 
                                                   (log.invoice_file_url || log.invoice_file || log.invoice_number ? 1 : 0) + 
                                                   (log.eway_bill_file_url || log.eway_bill_file || log.eway_bill_number || log.eway_bill_no ? 1 : 0);
                                  return (
                                    <button
                                      type="button"
                                      onClick={() => setSelectedDocsTrip(log)}
                                      className={cn(
                                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all border",
                                        docCount === 3 ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25" :
                                        docCount > 0 ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/25" :
                                        "bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700/60"
                                      )}
                                      title="View LR, Invoice & E-Way Bill"
                                    >
                                      <span>📎</span>
                                      <span>{docCount}/3 Docs</span>
                                    </button>
                                  );
                                })()}

                                {(log.is_sealed || log.seal_number) && (
                                  <span
                                    onClick={() => setSelectedDocsTrip(log)}
                                    className="cursor-pointer inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-cyan-950/70 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-900/60 transition-all shadow-xs"
                                    title={`Security Seal: ${log.seal_number || 'Applied'}`}
                                  >
                                    <span>🔒</span>
                                    <span className="truncate max-w-[85px]">{log.seal_number || 'Sealed'}</span>
                                  </span>
                                )}

                                {log.delivery_deadline ? (() => {
                                  const dl = new Date(log.delivery_deadline);
                                  const isPast = dl < new Date() && log.trip_status !== 'Delivered';
                                  return (
                                    <span 
                                      onClick={() => setSelectedDocsTrip(log)}
                                      className={cn(
                                        "cursor-pointer px-1.5 py-0.5 rounded text-[9px] font-medium border flex items-center gap-1",
                                        isPast ? "bg-rose-500/20 text-rose-400 border-rose-500/30" : "bg-slate-900 text-slate-300 border-slate-700"
                                      )}
                                      title={isPast ? "Delivery is overdue!" : `Target SLA: ${dl.toLocaleString('en-IN')}`}
                                    >
                                      <span>⏱️</span>
                                      <span>{isPast ? "Overdue" : dl.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                                    </span>
                                  );
                                })() : null}

                                {(log.delivery_dock_arrival_time || isAtDeliveryDock(log.trip_status)) ? (() => {
                                  const det = calculateTripDetention(log);
                                  if (!det) return null;
                                  return (
                                    <span
                                      className={cn(
                                        "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border transition-all shadow-xs",
                                        det.isOverdue
                                          ? "bg-rose-950/70 text-rose-300 border-rose-500/50 animate-pulse"
                                          : det.isFrozen
                                            ? "bg-slate-900/80 text-emerald-300 border-emerald-500/40"
                                            : "bg-purple-950/70 text-purple-300 border-purple-500/40"
                                      )}
                                      title={det.isOverdue 
                                        ? `Detention Overdue: +${det.billableHours}h (${det.totalDurationFormatted} at dock) - Demurrage: ₹${det.billableAmount.toLocaleString('en-IN')}` 
                                        : `At Delivery Dock: ${det.totalDurationFormatted} elapsed (${det.remainingGraceFormatted} free SLA remaining)`}
                                    >
                                      <span>⏳</span>
                                      <span>{det.isOverdue ? `+${det.billableHours}h (₹${det.billableAmount})` : `Dock: ${det.totalDurationFormatted}`}</span>
                                    </span>
                                  );
                                })() : null}
                              </div>
                            </TableCell>

                            <TableCell className="text-center">
                              <Select
                                value={log.trip_status || 'Upcoming'}
                                onValueChange={async (newStatus) => {
                                  if (!newStatus || newStatus === log.trip_status) return;
                                  try {
                                    const updatePayload = { trip_status: newStatus };
                                    if (newStatus === 'Arrived at Dock' && !log.loading_dock_arrival_time) {
                                      updatePayload.loading_dock_arrival_time = new Date().toISOString();
                                    }
                                    if (newStatus === 'Dispatched' && !log.dispatched_time) {
                                      updatePayload.dispatched_time = new Date().toISOString();
                                    }
                                    if ((newStatus === 'Arrived at Delivery Location' || newStatus === 'Reached Delivery Docket' || newStatus === 'Unloading in Progress') && !log.delivery_dock_arrival_time) {
                                      updatePayload.delivery_dock_arrival_time = new Date().toISOString();
                                      updatePayload.detention_status = 'grace_period';
                                    }
                                    if (newStatus === 'Delivered' && !log.delivered_time) {
                                      updatePayload.delivered_time = new Date().toISOString();
                                    }
                                    if (newStatus === 'Delivered' || newStatus === 'Completed') {
                                      if (log.delivery_dock_arrival_time) {
                                        const det = calculateTripDetention({
                                          ...log,
                                          delivered_time: updatePayload.delivered_time || log.delivered_time || new Date().toISOString()
                                        });
                                        if (det) {
                                          updatePayload.detention_hours = det.billableHours;
                                          updatePayload.detention_amount = det.billableAmount;
                                          updatePayload.detention_status = det.isOverdue ? 'billable' : 'grace_period';
                                        }
                                      }
                                    }
                                    await safelyUpdateTripLog(log.id, updatePayload);
                                    if (newStatus === 'Delivered' || newStatus === 'Completed') {
                                      await deductFastagForTrip(log);
                                    }
                                    toast.success(`Trip status updated to ${newStatus} & FASTag balance adjusted`);
                                    if (newStatus === 'Delivered' && !isDispatcher) {
                                      setPaymentRequestTrip(log);
                                    }
                                    fetchData();
                                  } catch (err) {
                                    console.error('Status update failed:', err);
                                    toast.error('Failed to update status');
                                  }
                                }}
                              >
                                <SelectTrigger className={cn(
                                  "h-8 border px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider shadow-sm transition-all focus:ring-0 focus:ring-offset-0 [&>svg]:ml-1.5 [&>svg]:h-3.5 [&>svg]:w-3.5 mx-auto w-auto justify-center",
                                  getTripStatusColor(log.trip_status)
                                )}>
                                  <SelectValue>{getTripStatusLabel(log.trip_status)}</SelectValue>
                                </SelectTrigger>
                                <SelectContent align="center" className="bg-card border-border shadow-xl z-50">
                                  {TRIP_STATUS_OPTIONS.map(status => (
                                    <SelectItem key={status} value={status} className="font-semibold text-xs py-2 cursor-pointer">
                                      {status}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </TableCell>
                            {!isDispatcher && (
                              <TableCell className="text-center">
                                <span className={cn(
                                  "inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider border shadow-sm",
                                  log.client_payment_status === 'received' ? 'bg-success/15 text-success border-success/30' :
                                  log.client_payment_status === 'delayed' ? 'bg-destructive/15 text-destructive border-destructive/30' :
                                  log.client_payment_status === 'pending' ? 'bg-warning/15 text-warning border-warning/30' :
                                  'bg-muted text-muted-foreground border-border/50'
                                )}>
                                  {log.client_payment_status === 'received' ? 'Paid' : (log.client_payment_status || 'UNSET')}
                                </span>
                              </TableCell>
                            )}
                            <TableCell className="text-right pr-6">
                              <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                {(log.ownership_type === 'Attached' || log.ownership_type === 'AttachedFamily') && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setSettlementTrip(log)}
                                    className="h-8 rounded-lg text-xs font-bold text-amber-500 border-amber-500/30 hover:bg-amber-500/10 flex items-center gap-1 bg-background px-2 shrink-0"
                                    title="Vendor Settlement Voucher & Payout Breakdown"
                                  >
                                    <Receipt className="w-3.5 h-3.5 text-amber-500" />
                                    {log.settlement_status === 'Settled' ? 'Settled' : 'Settlement'}
                                  </Button>
                                )}
                                <Button
                                  variant="outline"
                                  size="icon"
                                  onClick={() => setPodModalTrip(log)}
                                  className={cn(
                                    "h-8 w-8 rounded-lg border bg-background transition-colors",
                                    log.pod_file
                                      ? "text-emerald-400 border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20"
                                      : "text-amber-400 border-dashed border-amber-500/40 hover:bg-amber-500/10"
                                  )}
                                  title={log.pod_file ? "View POD (Proof of Delivery)" : "Upload POD (Proof of Delivery)"}
                                >
                                  {log.pod_file ? <FileCheck2 className="w-4 h-4" /> : <UploadCloud className="w-4 h-4" />}
                                </Button>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 rounded-lg text-xs font-bold text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/10 flex items-center gap-1 bg-background px-2"
                                      title="Share on WhatsApp"
                                    >
                                      <MessageSquare className="w-3.5 h-3.5 text-emerald-500" /> Share ▾
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-64 bg-card border-border shadow-xl z-50">
                                    <DropdownMenuItem
                                      className="font-bold text-xs py-2 text-sky-400 cursor-pointer flex items-center gap-2"
                                      onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'driver_dispatch' })}
                              >
                                <Truck className="w-4 h-4" />
                                Driver Dispatch Info
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="font-bold text-xs py-2 text-emerald-400 cursor-pointer flex items-center gap-2"
                                onClick={() => window.dispatchEvent(new CustomEvent('jbc-open-broadcast-modal', {
                                  detail: {
                                    origin: log.route ? log.route.split('->')[0]?.trim() : '',
                                    destination: log.route ? log.route.split('->')[1]?.trim() : '',
                                    pickup: log.route,
                                    client_name: log.client_name,
                                    truck_type: log.truck_type || '32FT MXL',
                                    date: log.date
                                  }
                                }))}
                              >
                                <Radio className="w-4 h-4 text-emerald-400" />
                                📢 Broadcast Load to Sub-Transporters
                              </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="font-bold text-xs py-2 text-rose-400 cursor-pointer flex items-center gap-2"
                                      onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'driver_location' })}
                                    >
                                      📍 Send Location to Driver (GPS Navigation)
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="font-bold text-xs py-2 text-emerald-400 cursor-pointer flex items-center gap-2"
                                      onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'booking_confirmation' })}
                                    >
                                      🚛 Booking Confirmation (Driver & Vehicle)
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="font-bold text-xs py-2 text-blue-400 cursor-pointer flex items-center gap-2"
                                      onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'trip_status' })}
                                    >
                                      🚚 Live Trip Status & ETA Tracking
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="font-bold text-xs py-2 text-purple-400 cursor-pointer flex items-center gap-2"
                                      onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'pod_proof' })}
                                    >
                                      📑 POD (Proof of Delivery) Copy
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="font-bold text-xs py-2 text-emerald-500 cursor-pointer flex items-center gap-2"
                                      onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'payment_confirmation' })}
                                    >
                                      ✅ Payment Received Confirmation
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="font-bold text-xs py-2 text-amber-500 cursor-pointer flex items-center gap-2"
                                      onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'quote' })}
                                    >
                                      🏷️ Share Freight Rate Quote
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>

                                <Button
                                  variant="outline"
                                  size="icon"
                                  onClick={() => setReassignTrip(log)}
                                  className="h-8 w-8 rounded-lg text-amber-400 border-amber-500/30 hover:bg-amber-500/10 bg-background"
                                  title="Emergency Trip Reassignment (Swap Driver/Truck)"
                                >
                                  <ArrowRightLeft className="w-4 h-4" />
                                </Button>

                                {log.trip_status !== 'Completed' && (
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setValidationDialogTrip(log)}
                                    className="h-8 w-8 rounded-lg text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 bg-background"
                                    title="Trip Completion Validation & Settlement Gate"
                                  >
                                    <FileCheck2 className="w-4 h-4" />
                                  </Button>
                                )}

                                <Button
                                  variant="outline"
                                  size="icon"
                                  onClick={() => triggerEmailTrip(log)}
                                  className="h-8 w-8 rounded-lg text-blue-400 border-blue-500/30 hover:bg-blue-500/10 bg-background"
                                  title="Email Trip Sheet"
                                >
                                  <Mail className="w-4 h-4" />
                                </Button>

                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  onClick={() => setQuickDetentionTrip(log)}
                                  className={cn(
                                    "h-8 px-2 rounded-lg text-xs font-bold border transition-all flex items-center gap-1 bg-background shrink-0",
                                    Number(log.detention_amount) > 0 
                                      ? "text-amber-400 border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 shadow-xs" 
                                      : "text-muted-foreground hover:text-amber-400 hover:border-amber-500/40"
                                  )}
                                  title="Quick Add / Edit Detention Charges"
                                >
                                  <span className="text-xs">⏳</span>
                                  <span className="hidden xl:inline">Detention</span>
                                  {Number(log.detention_amount) > 0 && (
                                    <span className="text-[10px] font-mono font-bold text-amber-300">₹{Number(log.detention_amount).toLocaleString('en-IN')}</span>
                                  )}
                                </Button>

                                <Button 
                                  variant="outline" 
                                  size="icon" 
                                  onClick={() => handleEditClick(log.id)}
                                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-primary hover:border-primary/50 bg-background"
                                  title="Edit trip"
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="icon" 
                                  onClick={() => setDeleteDialogData([log])}
                                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:border-destructive/50 bg-background"
                                  title="Delete trip"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile View List (Shown on screens < md) */}
              <div className="md:hidden space-y-4 px-1 pb-32">
                {filteredLogs.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground bg-secondary/10 rounded-2xl p-6 border border-white/5">
                    <Truck className="w-10 h-10 opacity-30 mx-auto mb-3" />
                    <p className="text-base font-semibold text-white">No shipments found</p>
                    <p className="text-xs mt-1">Try adjusting your filters or search query.</p>
                  </div>
                ) : (
                  paginatedLogs.map(log => (
                    <div 
                      key={log.id} 
                      className="p-4 rounded-2xl bg-card border border-border/50 space-y-3 relative shadow-md hover:border-primary/20 transition-colors"
                    >
                      {/* Row 1: Trip ID, Date & Payment Status */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-primary bg-primary/10 border border-primary/25 px-2 py-0.5 rounded-lg shadow-sm whitespace-nowrap shrink-0">
                            {log.trip_id || 'N/A'}
                          </span>
                          <span className="text-[11px] font-medium text-muted-foreground whitespace-nowrap shrink-0">
                            • {formatTripDate(log.date)}
                          </span>
                        </div>
                        <div className="flex gap-1.5 items-center">
                          <Select
                            value={log.client_payment_status || 'pending'}
                            onValueChange={async (newPaymentStatus) => {
                              const statusVal = newPaymentStatus === 'blank' ? '' : newPaymentStatus;
                              if (statusVal === log.client_payment_status) return;
                              try {
                                await pb.collection('trip_logs').update(log.id, { client_payment_status: statusVal }, { $autoCancel: false });
                                toast.success(`Payment status updated to ${statusVal || 'Unset'}`);
                                fetchData();
                              } catch (err) {
                                toast.error('Failed to update payment status');
                              }
                            }}
                          >
                            <SelectTrigger className={cn(
                              "select-trigger-badge h-7 border px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider shadow-sm transition-all focus:ring-0 focus:ring-offset-0 [&>svg]:ml-1 [&>svg]:h-3 [&>svg]:w-3 shrink-0 w-auto whitespace-nowrap",
                              log.client_payment_status === 'received' ? 'bg-success/15 text-success border-success/30' :
                              log.client_payment_status === 'delayed' ? 'bg-destructive/15 text-destructive border-destructive/30' :
                              log.client_payment_status === 'pending' ? 'bg-warning/15 text-warning border-warning/30' :
                              'bg-muted text-muted-foreground border-border/50'
                            )}>
                              <SelectValue>{log.client_payment_status === 'received' ? 'Paid' : (log.client_payment_status || 'Pending')}</SelectValue>
                            </SelectTrigger>
                            <SelectContent align="end" className="bg-card border-border shadow-xl z-50">
                              <SelectItem value="pending" className="font-semibold text-xs py-2">Pending</SelectItem>
                              <SelectItem value="received" className="font-semibold text-xs py-2">Paid</SelectItem>
                              <SelectItem value="delayed" className="font-semibold text-xs py-2">Delayed</SelectItem>
                            </SelectContent>
                          </Select>

                          <Select
                            value={log.trip_status || 'Upcoming'}
                            onValueChange={async (newStatus) => {
                              if (!newStatus || newStatus === log.trip_status) return;
                              try {
                                const updatePayload = { trip_status: newStatus };
                                if (newStatus === 'Arrived at Dock' && !log.loading_dock_arrival_time) {
                                  updatePayload.loading_dock_arrival_time = new Date().toISOString();
                                }
                                if (newStatus === 'Dispatched' && !log.dispatched_time) {
                                  updatePayload.dispatched_time = new Date().toISOString();
                                }
                                if ((newStatus === 'Arrived at Delivery Location' || newStatus === 'Reached Delivery Docket' || newStatus === 'Unloading in Progress') && !log.delivery_dock_arrival_time) {
                                  updatePayload.delivery_dock_arrival_time = new Date().toISOString();
                                  updatePayload.detention_status = 'grace_period';
                                }
                                if (newStatus === 'Delivered' && !log.delivered_time) {
                                  updatePayload.delivered_time = new Date().toISOString();
                                }
                                await safelyUpdateTripLog(log.id, updatePayload);
                                if (newStatus === 'Delivered' || newStatus === 'Completed') {
                                  await deductFastagForTrip(log);
                                }
                                toast.success(`Trip status updated to ${newStatus} & FASTag balance adjusted`);
                                if (newStatus === 'Delivered') {
                                  setPaymentRequestTrip(log);
                                }
                                fetchData();
                              } catch (err) {
                                console.error('Status update failed:', err);
                                toast.error('Failed to update status');
                              }
                            }}
                          >
                            <SelectTrigger className={cn(
                              "select-trigger-badge h-7 border px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider shadow-sm transition-all focus:ring-0 focus:ring-offset-0 [&>svg]:ml-1 [&>svg]:h-3 [&>svg]:w-3 shrink-0 w-auto whitespace-nowrap",
                              getTripStatusColor(log.trip_status)
                            )}>
                              <SelectValue>{getTripStatusLabel(log.trip_status)}</SelectValue>
                            </SelectTrigger>
                            <SelectContent align="end" className="bg-card border-border shadow-xl z-50">
                              {TRIP_STATUS_OPTIONS.map(status => (
                                <SelectItem key={status} value={status} className="font-semibold text-xs py-2 cursor-pointer">
                                  {status}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Row 2: Client & Route */}
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-white">
                          {log.expand?.client_id?.client_name || 'Unassigned Client'}
                        </div>
                        <div className="text-xs text-slate-400">
                          Route: <span className="font-medium text-white">{log.route || 'No Route'}</span>
                        </div>
                      </div>

                      {/* Row 3: Driver, Asset & Trip KMs Info */}
                      <div className="grid grid-cols-3 gap-2 py-2 border-t border-b border-white/5 text-[11px] items-center">
                        <div>
                          <span className="text-slate-400 block mb-0.5">Truck: </span>
                          <strong className="text-white">{log.truck_number || 'Unassigned'}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block mb-0.5">Driver: </span>
                          <strong className="text-white truncate block">{log.driver_name || log.driver || 'Unassigned'}</strong>
                        </div>
                        <div className="flex flex-col items-center">
                          <span className="text-slate-400 block mb-0.5">KMs: </span>
                          <InlineKmInput 
                            log={log} 
                            className="w-16 h-7 text-xs bg-background border-border/80 focus-visible:ring-primary/40 rounded-lg text-center" 
                            onUpdate={(newVal) => {
                              setTripLogs(prev => prev.map(t => t.id === log.id ? { ...t, kms: newVal } : t));
                            }}
                          />
                        </div>
                      </div>

                      {/* Charges & Deductions Pill Bar */}
                      {(Number(log.loading_charges) > 0 || Number(log.unloading_charges) > 0 || Number(log.broker_commission) > 0 || Number(log.munsiyana) > 0) && (
                        <div className="flex flex-wrap gap-1.5 py-1 text-[10px] font-mono">
                          {Number(log.loading_charges) > 0 && (
                            <span className={cn(
                              "px-2 py-0.5 rounded border text-[10px]",
                              log.loading_paid_by === 'company' 
                                ? "bg-amber-500/10 text-amber-400 border-amber-500/20" 
                                : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                            )}>
                              Load: ₹{Number(log.loading_charges).toLocaleString('en-IN')} {log.loading_paid_by === 'company' ? '(Co)' : '(Cl)'}
                            </span>
                          )}
                          {Number(log.unloading_charges) > 0 && (
                            <span className={cn(
                              "px-2 py-0.5 rounded border text-[10px]",
                              log.unloading_paid_by === 'company' 
                                ? "bg-amber-500/10 text-amber-400 border-amber-500/20" 
                                : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                            )}>
                              Unload: ₹{Number(log.unloading_charges).toLocaleString('en-IN')} {log.unloading_paid_by === 'company' ? '(Co)' : '(Cl)'}
                            </span>
                          )}
                          {Number(log.broker_commission) > 0 && (
                            <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20">
                              Broker: ₹{Number(log.broker_commission).toLocaleString('en-IN')}
                            </span>
                          )}
                          {Number(log.munsiyana) > 0 && (
                            <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
                              Mun: -₹{Number(log.munsiyana).toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Mobile Docs & SLA Compliance Bar */}
                      <div className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-slate-900/60 border border-indigo-500/20 text-xs">
                        {(() => {
                          const docCount = (log.lr_file_url || log.lr_file || log.lr_number ? 1 : 0) + 
                                           (log.invoice_file_url || log.invoice_file || log.invoice_number ? 1 : 0) + 
                                           (log.eway_bill_file_url || log.eway_bill_file || log.eway_bill_number || log.eway_bill_no ? 1 : 0);
                          return (
                            <button
                              type="button"
                              onClick={() => setSelectedDocsTrip(log)}
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-300 hover:text-indigo-200"
                            >
                              <span>📎</span>
                              <span>{docCount}/3 Docs Attached</span>
                              <span className="text-[10px] text-slate-400">→</span>
                            </button>
                          );
                        })()}

                        {(log.is_sealed || log.seal_number) && (
                          <span 
                            onClick={() => setSelectedDocsTrip(log)}
                            className="cursor-pointer px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950/70 text-cyan-300 border border-cyan-500/40 flex items-center gap-1"
                          >
                            <span>🔒</span>
                            <span>Seal: {log.seal_number}</span>
                          </span>
                        )}

                        {log.delivery_deadline && (() => {
                          const dl = new Date(log.delivery_deadline);
                          const isPast = dl < new Date() && log.trip_status !== 'Delivered';
                          return (
                            <span 
                              onClick={() => setSelectedDocsTrip(log)}
                              className={cn(
                                "px-2 py-0.5 rounded text-[10px] font-medium border flex items-center gap-1",
                                isPast ? "bg-rose-500/20 text-rose-400 border-rose-500/30" : "bg-slate-800 text-slate-300 border-slate-700"
                              )}
                            >
                              <span>⏱️</span>
                              <span>{isPast ? "Overdue SLA" : dl.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                            </span>
                          );
                        })()}
                      </div>

                      {/* Row 4: Full-Width Financials & Payment Status Bar */}
                      <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-muted/30 border border-border/60">
                        <div className="flex items-baseline gap-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Revenue:</span>
                          <span className="text-sm font-black text-emerald-400 tabular-nums font-mono">
                            {formatCurrency(log.revenue)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Payment:</span>
                          <Select
                            value={log.client_payment_status || 'pending'}
                            onValueChange={async (newPaymentStatus) => {
                              const statusVal = newPaymentStatus === 'blank' ? '' : newPaymentStatus;
                              if (statusVal === log.client_payment_status) return;
                              try {
                                await pb.collection('trip_logs').update(log.id, { client_payment_status: statusVal }, { $autoCancel: false });
                                toast.success(`Payment updated: ${statusVal || 'Unset'}`);
                                fetchData();
                              } catch (err) {
                                toast.error('Failed to update payment status');
                              }
                            }}
                          >
                            <SelectTrigger className={cn(
                              "select-trigger-badge h-6 border px-2 py-0 rounded-md text-[10px] font-extrabold uppercase tracking-wider shadow-sm transition-all focus:ring-0 focus:ring-offset-0 [&>svg]:ml-1 [&>svg]:h-2.5 [&>svg]:w-2.5 shrink-0 w-auto whitespace-nowrap",
                              log.client_payment_status === 'received' 
                                ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" 
                                : log.client_payment_status === 'delayed' 
                                ? "bg-rose-500/15 text-rose-400 border-rose-500/30" 
                                : log.client_payment_status === 'pending' 
                                ? "bg-amber-500/15 text-amber-400 border-amber-500/30" 
                                : "bg-muted text-muted-foreground border-border/50"
                            )}>
                              <SelectValue>{log.client_payment_status === 'received' ? 'Paid' : (log.client_payment_status || 'Pending')}</SelectValue>
                            </SelectTrigger>
                            <SelectContent align="end" className="bg-card border-border shadow-2xl z-50 text-foreground">
                              <SelectItem value="pending" className="font-semibold text-xs py-1.5">Pending</SelectItem>
                              <SelectItem value="received" className="font-semibold text-xs py-1.5">Paid</SelectItem>
                              <SelectItem value="delayed" className="font-semibold text-xs py-1.5">Delayed</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Row 5: Action Buttons Footer (2 Clean Rows) */}
                      <div className="pt-1.5 border-t border-border/40 flex flex-col gap-2">
                        {/* Primary Operations Row */}
                        <div className="grid grid-cols-4 gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPodModalTrip(log)}
                            className={cn(
                              "h-8 rounded-lg text-xs font-bold border bg-background flex items-center justify-center gap-1",
                              log.pod_file
                                ? "text-emerald-400 border-emerald-500/40 bg-emerald-500/10"
                                : "text-amber-400 border-dashed border-amber-500/40"
                            )}
                          >
                            {log.pod_file ? <FileCheck2 className="w-3.5 h-3.5" /> : <UploadCloud className="w-3.5 h-3.5" />}
                            <span>POD</span>
                          </Button>
                          {/* WhatsApp Share Desk */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8.5 rounded-xl text-xs font-bold text-emerald-400 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-all w-full"
                                title="Share on WhatsApp"
                              >
                                <MessageSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Share ▾
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-64 bg-card border-border shadow-2xl z-50 rounded-xl">
                              <DropdownMenuItem
                                className="font-bold text-xs py-2 text-sky-400 cursor-pointer flex items-center gap-2"
                                onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'driver_dispatch' })}
                              >
                                📍 Send Location to Driver (GPS Navigation)
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="font-bold text-xs py-2 text-emerald-400 cursor-pointer flex items-center gap-2"
                                onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'booking_confirmation' })}
                              >
                                🚛 Booking Confirmation (Driver & Vehicle)
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="font-bold text-xs py-2 text-blue-400 cursor-pointer flex items-center gap-2"
                                onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'trip_status' })}
                              >
                                🚚 Live Trip Status & ETA Tracking
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="font-bold text-xs py-2 text-purple-400 cursor-pointer flex items-center gap-2"
                                onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'pod_proof' })}
                              >
                                📑 POD (Proof of Delivery) Copy
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="font-bold text-xs py-2 text-emerald-500 cursor-pointer flex items-center gap-2"
                                onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'payment_confirmation' })}
                              >
                                ✅ Payment Received Confirmation
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="font-bold text-xs py-2 text-amber-500 cursor-pointer flex items-center gap-2"
                                onClick={() => setWhatsappConfig({ isOpen: true, trip: log, defaultTemplate: 'quote' })}
                              >
                                🏷️ Share Freight Rate Quote
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>

                          {/* Emergency Reassign (Swap) */}
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => setReassignTrip(log)}
                            className="h-8.5 rounded-xl text-xs font-bold text-amber-400 border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-all w-full"
                            title="Emergency Driver / Vehicle Reassignment"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" /> Swap
                          </Button>

                          {/* 3-Gate Completion & Settle */}
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => setValidationDialogTrip(log)}
                            className="h-8.5 rounded-xl text-xs font-bold text-sky-400 border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-all w-full"
                            title="3-Gate Completion & Settlement Audit"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" /> Settle
                          </Button>
                        </div>

                        {/* Secondary Actions (Edit, Timeline, More Options) */}
                        <div className="flex items-center gap-1.5 w-full">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => setQuickDetentionTrip(log)}
                            className={cn(
                              "flex-1 h-8 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1",
                              Number(log.detention_amount) > 0 
                                ? "border-amber-500/40 bg-amber-500/10 text-amber-400" 
                                : "border-border bg-muted/30 hover:bg-muted text-foreground"
                            )}
                            title="Add Detention Charges"
                          >
                            <span className="text-xs">⏳</span>
                            <span>{Number(log.detention_amount) > 0 ? "₹" + Number(log.detention_amount).toLocaleString('en-IN') : 'Detention'}</span>
                          </Button>

                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleEditClick(log.id)}
                            className="flex-1 h-8 rounded-xl text-xs font-bold border-border bg-muted/30 hover:bg-muted text-foreground flex items-center justify-center gap-1"
                          >
                            <Pencil className="w-3 h-3 text-muted-foreground" /> Edit
                          </Button>

                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => setSelectedTimelineTrip(log)}
                            className="flex-1 h-8 rounded-xl text-xs font-bold text-sky-400 border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 flex items-center justify-center gap-1"
                          >
                            <Clock className="w-3 h-3 text-sky-400" /> Timeline
                          </Button>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 w-9 p-0 rounded-xl text-muted-foreground hover:text-foreground border-border bg-muted/30 flex items-center justify-center shrink-0"
                                title="More Options"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-card border-border shadow-2xl text-foreground z-50">
                              <DropdownMenuItem
                                onClick={() => window.open(`/invoice-matching?tripId=${log.trip_id || log.id}`, '_blank')}
                                className="text-xs font-semibold text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                              >
                                Invoice Matching
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setDeleteDialogData([log])}
                                className="text-xs font-semibold text-rose-400 hover:bg-rose-500/10 cursor-pointer text-rose-400 focus:text-rose-400 focus:bg-rose-500/10"
                              >
                                Delete Trip
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Pagination Footer */}
              {filteredLogs.length > itemsPerPage && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-border/40 bg-secondary/5 shrink-0 select-none">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Showing {Math.min(filteredLogs.length, (currentPage - 1) * itemsPerPage + 1)}-{Math.min(filteredLogs.length, currentPage * itemsPerPage)} of {filteredLogs.length} trips
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg h-8 text-xs font-semibold"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(prev => prev - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg h-8 text-xs font-semibold"
                      disabled={currentPage * itemsPerPage >= filteredLogs.length}
                      onClick={() => setCurrentPage(prev => prev + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <BulkAssignTripsModal 
        isOpen={!!assignDialogData}
        onClose={() => setAssignDialogData(null)}
        selectedTrips={assignDialogData}
        onSuccess={() => {
          setAssignDialogData(null);
          setSelectedIds([]);
          fetchData();
        }}
      />

      <Dialog 
        open={!!deleteDialogData} 
        onOpenChange={(open) => !open && !isDeleting && setDeleteDialogData(null)}
      >
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive font-heading text-xl">
              <div className="p-2 bg-destructive/10 rounded-xl">
                <AlertCircle className="w-5 h-5" />
              </div>
              Confirm Deletion
            </DialogTitle>
            <DialogDescription className="pt-3 text-base text-foreground font-medium">
              {deleteDialogData?.length === 1 
                ? "Are you sure you want to delete this trip record? This action cannot be undone."
                : `Are you sure you want to delete ${deleteDialogData?.length} trip records? This action cannot be undone.`
              }
            </DialogDescription>
          </DialogHeader>
          
          {deleteDialogData?.length === 1 && (
            <div className="bg-secondary/30 p-5 rounded-xl text-sm space-y-3 border border-border/50 mt-2 shadow-inner">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Date:</span> 
                <span className="font-bold text-foreground bg-background px-2 py-1 rounded-md border border-border/50">{formatTripDate(deleteDialogData[0].date)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Driver:</span> 
                <span className="font-medium text-foreground">{deleteDialogData[0].driver_name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Truck:</span> 
                <span className="font-bold text-foreground">{deleteDialogData[0].truck_number}</span>
              </div>
            </div>
          )}
          
          <DialogFooter className="mt-6 gap-3">
            <Button 
              variant="outline" 
              onClick={() => setDeleteDialogData(null)} 
              disabled={isDeleting}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={executeDelete} 
              disabled={isDeleting}
              className="rounded-xl shadow-sm"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
              {isDeleting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!statusChangeTrip} onOpenChange={(open) => !open && setStatusChangeTrip(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Update Trip Status</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-5">
            <p className="text-sm text-muted-foreground">
              Select a new status for trip <span className="font-bold text-foreground">{statusChangeTrip?.route}</span> 
               ({formatTripDateShort(statusChangeTrip?.date || new Date())})
            </p>
            <Select value={newTripStatus} onValueChange={setNewTripStatus}>
              <SelectTrigger className="h-12 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRIP_STATUS_OPTIONS.map(status => (
                  <SelectItem key={status} value={status} className="font-medium">{status}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {newTripStatus === 'Delivered' && statusChangeTrip?.trip_status !== 'Delivered' && (
              <p className="text-xs font-medium text-primary bg-primary/10 p-3 rounded-xl border border-primary/20 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                You'll be prompted to generate a payment request next.
              </p>
            )}
            {(newTripStatus === 'Reached Delivery Docket' || newTripStatus === 'Unloading in Progress') && (
              <div className="text-xs font-medium text-purple-400 bg-purple-950/40 p-3 rounded-xl border border-purple-500/30 flex items-start gap-2">
                <Clock className="w-4 h-4 shrink-0 text-purple-400 mt-0.5" />
                <div>
                  <span className="font-bold text-purple-200">Delivery Docket Arrival:</span> The detention timer will start automatically with contractual free SLA hours. Overdue waiting time will be calculated as billable demurrage.
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="gap-3">
            <Button variant="ghost" onClick={() => setStatusChangeTrip(null)} disabled={isStatusUpdating} className="rounded-xl">Cancel</Button>
            <Button onClick={saveStatusChange} disabled={isStatusUpdating} className="rounded-xl shadow-sm">
              {isStatusUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Status
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AddTripModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={fetchData}
      />

      <AddRecurringTripModal
        isOpen={isRecurringModalOpen}
        onClose={() => setIsRecurringModalOpen(false)}
        onSuccess={fetchData}
      />

      <TripPodQuickModal
        trip={podModalTrip}
        isOpen={Boolean(podModalTrip)}
        onClose={() => setPodModalTrip(null)}
        onUpdated={fetchData}
      />

      {isEditModalOpen && (


      <TripEditModal 
          isOpen={isEditModalOpen}
          onClose={handleCloseEditModal}
          tripId={selectedTripId}
          onSuccess={fetchData}
          employees={employees}
          trucks={trucks}
        />
      )}

      {quickDetentionTrip && (
        <QuickDetentionModal
          isOpen={!!quickDetentionTrip}
          trip={quickDetentionTrip}
          onClose={() => setQuickDetentionTrip(null)}
          onSuccess={(updatedTrip) => {
            setTripLogs(prev => prev.map(t => t.id === updatedTrip.id ? { ...t, ...updatedTrip } : t));
            setQuickDetentionTrip(null);
            fetchData();
          }}
        />
      )}
      
      <BulkUploadTripsModal 
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        onSuccess={fetchData}
      />

      <PaymentRequestModal 
        isOpen={!!paymentRequestTrip}
        onClose={() => setPaymentRequestTrip(null)}
        trip={paymentRequestTrip}
        onSuccess={fetchData}
      />

      <Dialog 
        open={!!bulkPaymentConfirmData} 
        onOpenChange={(open) => !open && !isUpdatingBulk && setBulkPaymentConfirmData(null)}
      >
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary font-heading text-xl">
              <div className="p-2 bg-primary/10 rounded-xl">
                <CheckSquare className="w-5 h-5 text-primary" />
              </div>
              Bulk Payment Settlement (Net after TDS)
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm text-muted-foreground">
              Confirm receiving settlement for {bulkPaymentConfirmData?.trips.length} selected trips. A single aggregated transaction will be logged in the Cashbook.
            </DialogDescription>
          </DialogHeader>

          {bulkPaymentConfirmData && (
            <div className="space-y-4 my-2">
              <div className="bg-secondary/20 border border-border/50 rounded-xl p-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Trips:</span>
                  <span className="font-semibold text-foreground max-w-[280px] text-right truncate">
                    {bulkPaymentConfirmData.tripCodes.join(', ')}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border/40 pt-2">
                  <span className="text-muted-foreground">Total Gross Revenue:</span>
                  <span className="font-medium text-foreground">{formatCurrency(bulkPaymentConfirmData.totalRevenue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Advances Already Received:</span>
                  <span className="font-medium text-destructive">-{formatCurrency(bulkPaymentConfirmData.totalAdvances)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">TDS Deducted (Receivable):</span>
                  <span className="font-medium text-destructive">-{formatCurrency(bulkPaymentConfirmData.totalTds)}</span>
                </div>
                <div className="flex justify-between border-t border-border/40 pt-2 text-base font-bold text-foreground">
                  <span className="text-primary">Net Amount Received:</span>
                  <span className="text-emerald-500 font-extrabold">{formatCurrency(bulkPaymentConfirmData.netAmount)}</span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground italic leading-normal px-1">
                * Note: The cashbook transaction is registered net of TDS. The TDS receivable credit is logged in the reports ledger.
              </p>
            </div>
          )}

          <DialogFooter className="mt-4 gap-3">
            <Button 
              variant="outline" 
              onClick={() => setBulkPaymentConfirmData(null)} 
              disabled={isUpdatingBulk}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleConfirmBulkPayment} 
              disabled={isUpdatingBulk}
              className="rounded-xl shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {isUpdatingBulk ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : 'Confirm & Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {whatsappConfig.isOpen && (
        <WhatsAppShareModal
          isOpen={whatsappConfig.isOpen}
          onClose={() => setWhatsappConfig({ isOpen: false, trip: null, defaultTemplate: 'payment_confirmation' })}
          trip={whatsappConfig.trip}
          defaultTemplate={whatsappConfig.defaultTemplate}
        />
      )}
      <SendMailDialog
        isOpen={mailOpen}
        onOpenChange={setMailOpen}
        defaultRecipient={mailData.recipient}
        defaultSubject={mailData.subject}
        defaultBody={mailData.body}
        richHtmlContent={mailData.html}
        contextLabel={mailData.label}
        defaultAttachment={mailData.attachment}
      />
      <DispatchDocsViewerModal
        isOpen={!!selectedDocsTrip}
        onClose={() => setSelectedDocsTrip(null)}
        trip={selectedDocsTrip}
      />

      {reassignTrip && (
        <TripReassignmentModal
          isOpen={!!reassignTrip}
          onClose={() => {
            setReassignTrip(null);
            setPreselectedStandbyDriver(null);
          }}
          trip={reassignTrip}
          trucks={trucks}
          employees={employees}
          preselectedDriverId={preselectedStandbyDriver?.id}
          onSuccess={() => {
            setReassignTrip(null);
            setPreselectedStandbyDriver(null);
            fetchData();
          }}
        />
      )}

      {validationDialogTrip && (
        <TripCompletionValidationDialog
          isOpen={!!validationDialogTrip}
          onClose={() => setValidationDialogTrip(null)}
          trip={validationDialogTrip}
          onSuccess={() => {
            setValidationDialogTrip(null);
            fetchData();
          }}
        />
      )}

      <DriverStandbyRegistryModal
        isOpen={standbyRegistryOpen}
        onClose={() => setStandbyRegistryOpen(false)}
        employees={employees}
        activeTrips={tripLogs}
        onSelectDriverForEmergency={(driver) => {
          setPreselectedStandbyDriver(driver);
          const candidateTrip = tripLogs.find(t => t.trip_status === 'In Transit' || t.trip_status === 'Upcoming') || tripLogs[0];
          if (candidateTrip) {
            setReassignTrip(candidateTrip);
            toast.info(`Assigning standby driver ${driver.name} to Trip ${candidateTrip.trip_id || candidateTrip.id}`);
          }
        }}
      />
    </>
  );
};

export default TripLogsPage;