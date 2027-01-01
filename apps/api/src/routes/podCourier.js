import express from 'express';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { invalidateTtlPrefix } from '../utils/ttlCache.js';
import {
  getShiprocketConfig,
  getPickupLocations,
  checkServiceability,
  bookPodShipment,
  generateLabelByShipmentId,
  cancelShiprocketOrder,
  trackByAwb,
  getWalletBalance,
  getWalletStatement
} from '../services/shiprocketService.js';

const router = express.Router();

function parsePodExpenseMeta(exp) {
  const notes = String(exp?.notes || '');
  const desc = String(exp?.description || '');
  let meta = {};
  const mm = notes.match(/<!--\s*META_JSON:(\{[\s\S]*?\})\s*-->/i);
  if (mm) {
    try { meta = JSON.parse(mm[1]); } catch (_) {}
  }
  const awbMatch = `${desc} ${notes}`.match(/AWB[:\s#-]+([A-Za-z0-9_-]{6,})/i);
  const codeMatch = `${desc} ${notes}`.match(/\b(TRIP-\d+)\b/i);
  return {
    trip_id: String(exp?.trip_id || meta.trip_id || '').trim(),
    trip_code: String(meta.trip_code || (codeMatch ? codeMatch[1].toUpperCase() : '')).trim(),
    awb: String(meta.awb || (awbMatch ? awbMatch[1] : '')).trim(),
    source: String(meta.source || '').trim(),
  };
}

async function createPodCourierExpense({
  trip,
  tripCount = 1,
  courierName = 'Shiprocket',
  awbCode = '',
  chargeAmt = 0,
  paymentMode = 'Shiprocket Wallet',
  notes = '',
  dateStr = ''
}) {
  const amt = Math.round((Number(chargeAmt) || 0) * 100) / 100;
  if (!trip || amt <= 0) {
    return { expenseRecord: null, alreadyExists: false, error: 'Valid trip and positive amount are required.' };
  }
  const cleanDate = (dateStr || new Date().toISOString().split('T')[0]).split('T')[0].split(' ')[0];
  const cleanAwb = String(awbCode || '').trim();
  const cleanCourier = String(courierName || 'Shiprocket').trim();
  const tripCode = String(trip.trip_id || '').trim().toUpperCase();

  try {
    // Robust deduplication: check trip_id, AWB, and [TRIP-xxx] across both description and notes
    const recentPod = await pb.collection('expenses').getFullList({
      filter: 'subcategory = "Courier / POD" || description ~ "POD Courier" || description ~ "courier pod" || notes ~ "pod_courier_auto"',
      sort: '-created',
      $autoCancel: false
    }).catch(() => []);

    const dup = (recentPod || []).find((r) => {
      const m = parsePodExpenseMeta(r);
      if (cleanAwb && m.awb && m.awb.toLowerCase() === cleanAwb.toLowerCase()) return true;
      if (trip.id && m.trip_id && m.trip_id === trip.id) return true;
      if (tripCode && m.trip_code && m.trip_code === tripCode && (!cleanAwb || !m.awb || m.awb.toLowerCase() === cleanAwb.toLowerCase())) return true;
      return false;
    });

    if (dup) {
      return { expenseRecord: dup, alreadyExists: true, error: null };
    }

    const desc = [
      `POD Courier (${cleanCourier})`,
      cleanAwb ? `- AWB ${cleanAwb}` : '',
      tripCode ? `[${tripCode}]` : '',
      tripCount > 1 ? `(${tripCount} trips)` : ''
    ].filter(Boolean).join(' ');

    const metaObj = {
      time: new Date().toTimeString().slice(0, 5),
      payment_status: 'Approved',
      source: 'pod_courier_auto',
      trip_id: trip.id || '',
      trip_code: tripCode,
      awb: cleanAwb,
      courier: cleanCourier,
      payment_mode_label: paymentMode || 'Shiprocket Wallet',
    };
    const userNote = notes ? String(notes).trim() : `Auto-logged POD courier charge${cleanAwb ? ` (AWB ${cleanAwb})` : ''}`;
    const fullNotes = `${userNote}\n<!-- META_JSON:${JSON.stringify(metaObj)} -->`;

    // Use live valid PocketBase enums first, then safe fallback chain so booking NEVER silently drops expense!
    const safePm = ['Shiprocket Wallet', 'UPI', 'Cash', 'Bank Transfer', 'Credit Card', 'Cheque'].includes(paymentMode)
      ? paymentMode
      : (/wallet|upi|online/i.test(String(paymentMode || '')) ? 'UPI' : 'Cash');

    const attempts = [
      {
        date: `${cleanDate} 12:00:00.000Z`,
        category: 'Trip Operational',
        subcategory: 'Courier / POD',
        amount: amt,
        payment_method: safePm,
        description: desc,
        notes: fullNotes,
        trip_id: trip.id || '',
        truck_id: trip.truck_id || '',
        status: 'Approved'
      },
      {
        date: `${cleanDate} 12:00:00.000Z`,
        category: 'Trip Operational',
        subcategory: 'Miscellaneous',
        amount: amt,
        payment_method: safePm === 'Shiprocket Wallet' ? 'UPI' : safePm,
        description: desc,
        notes: fullNotes,
        truck_id: trip.truck_id || '',
        status: 'Approved'
      },
      {
        date: `${cleanDate} 12:00:00.000Z`,
        category: 'Regular',
        subcategory: 'Miscellaneous',
        amount: amt,
        payment_method: 'UPI',
        description: desc,
        notes: fullNotes,
        truck_id: trip.truck_id || '',
        status: 'Approved'
      },
    ];

    let expenseRecord = null;
    let lastErr = null;
    for (let i = 0; i < attempts.length; i++) {
      try {
        expenseRecord = await pb.collection('expenses').create(attempts[i], { $autoCancel: false });
        if (i > 0) logger.warn(`[POD Courier] Auto-expense saved via fallback #${i} for ${tripCode || trip.id} (AWB ${cleanAwb})`);
        break;
      } catch (aErr) {
        lastErr = aErr;
        logger.warn(`[POD Courier] Auto-expense attempt #${i} notice: ${aErr.message} ${aErr.data ? JSON.stringify(aErr.data) : ''}`);
      }
    }

    if (!expenseRecord) {
      return { expenseRecord: null, alreadyExists: false, error: lastErr?.message || 'Failed to create expense record.' };
    }

    try { invalidateTtlPrefix(''); } catch (_) {}
    if (typeof global.invalidatePbReadCache === 'function') {
      try { global.invalidatePbReadCache('expenses'); } catch (_) {}
    }

    return { expenseRecord, alreadyExists: false, error: null };
  } catch (expErr) {
    logger.warn(`[POD Courier] Auto-expense creation failed: ${expErr.message}`);
    return { expenseRecord: null, alreadyExists: false, error: expErr.message };
  }
}

function computeTripFallbackBalance(trip) {
  if (!trip) return 0;
  const st = String(trip.client_payment_status || '').trim().toLowerCase();
  if (st === 'paid' || st === 'received' || st === 'settled') return 0;
  const basic = Number(trip.revenue || trip.freight || 0);
  const hamali = Number(trip.hamali_charges || trip.loading_charges || 0);
  const detention = Number(trip.detention_charges || 0);
  const advance = Number(trip.advance_received_from_client || 0);
  const munshiyana = Number(trip.munshiyana || 0);
  return Math.max(0, Math.round((basic + hamali + detention - advance - munshiyana) * 100) / 100);
}

async function computePodPendingBalance(tripIds) {
  const ids = Array.from(new Set((Array.isArray(tripIds) ? tripIds : [tripIds]).filter(Boolean)));
  if (ids.length === 0) return 0;
  let total = 0;
  for (const tid of ids) {
    const trip = await pb.collection('trip_logs').getOne(tid, { $autoCancel: false }).catch(() => null);
    if (!trip) continue;
    const prList = await pb.collection('payment_requests').getList(1, 5, {
      filter: pb.filter('trip_id = {:tid}', { tid }),
      sort: '-created',
      $autoCancel: false
    }).catch(() => ({ items: [] }));

    if (prList.items && prList.items.length > 0) {
      let tripBal = 0;
      for (const pr of prList.items) {
        const prStatus = String(pr.status || '').trim().toLowerCase();
        if (prStatus === 'paid' || prStatus === 'settled' || prStatus === 'cancelled') continue;
        tripBal += Number(pr.balance_due ?? pr.amount ?? 0);
      }
      total += Math.max(0, tripBal);
    } else {
      total += computeTripFallbackBalance(trip);
    }
  }
  return Math.round(total * 100) / 100;
}

// GET /api/pod-courier/status
router.get('/status', (req, res) => {
  const cfg = getShiprocketConfig();
  return res.json({
    success: true,
    configured: cfg.configured,
    hasEmail: cfg.hasEmail,
    hasPassword: cfg.hasPassword,
    detectedEnvKeys: cfg.detectedEnvKeys,
    pickupLocation: cfg.pickupLocation,
    defaultPickupPincode: cfg.defaultPickupPincode,
    webhookConfigured: Boolean(cfg.webhookToken)
  });
});

// GET /api/pod-courier/pickup-locations
router.get('/pickup-locations', async (req, res) => {
  try {
    const locations = await getPickupLocations();
    return res.json({ success: true, locations });
  } catch (err) {
    logger.error('[POD Courier] Failed to fetch Shiprocket pickup locations:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// POST /api/pod-courier/rates
router.post('/rates', async (req, res) => {
  try {
    const { pickup_postcode, delivery_postcode, weight } = req.body || {};
    const result = await checkServiceability({
      pickupPostcode: pickup_postcode,
      deliveryPostcode: delivery_postcode,
      weight
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    logger.error('[POD Courier] Rate check error:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// POST /api/pod-courier/book
router.post('/book', async (req, res) => {
  try {
    const {
      tripId,
      bundledTripIds = [],
      pickupLocation,
      recipient = {},
      courierCompanyId = null,
      courierRate = 0,
      weight = 0.25,
      autoAddExpense = true,
      paymentMode = 'Shiprocket Wallet',
      notes = ''
    } = req.body || {};

    if (!tripId) {
      return res.status(400).json({ success: false, error: 'tripId is required.' });
    }

    const primaryTrip = await pb.collection('trip_logs').getOne(tripId, { $autoCancel: false }).catch(() => null);
    if (!primaryTrip) {
      return res.status(404).json({ success: false, error: 'Primary trip record not found.' });
    }

    const allTripIds = Array.from(new Set([tripId, ...(Array.isArray(bundledTripIds) ? bundledTripIds : [])].filter(Boolean)));
    const safeRef = String(primaryTrip.trip_id || primaryTrip.lr_number || primaryTrip.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 18);
    const truckSlug = String(primaryTrip.truck_number || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
    const orderId = `JBC-${truckSlug ? truckSlug + '-' : ''}${safeRef}-${Date.now().toString().slice(-4)}`.slice(0, 45);
    const tripDateStr = primaryTrip.date ? String(primaryTrip.date).split('T')[0].split(' ')[0] : '';
    const podPendingBalance = await computePodPendingBalance(allTripIds);
    const tripSummary = {
      tripRef: primaryTrip.trip_id || safeRef,
      truckNumber: primaryTrip.truck_number || '',
      tripDate: tripDateStr,
      lrNumber: primaryTrip.lr_number || primaryTrip.waybill_no || '',
      clientRef: primaryTrip.client_trip_id || '',
      route: [primaryTrip.origin, primaryTrip.destination].filter(Boolean).join(' -> '),
      clientName: recipient.company_name || primaryTrip.client_name || ''
    };

    let booked;
    try {
      booked = await bookPodShipment({
        orderId,
        existingOrderId: primaryTrip.shiprocket_order_id || null,
        existingShipmentId: (!primaryTrip.shiprocket_awb && primaryTrip.shiprocket_shipment_id) ? primaryTrip.shiprocket_shipment_id : null,
        pickupLocation,
        recipient,
        tripSummary,
        weight,
        courierCompanyId,
        podPendingBalance,
        notes
      });
    } catch (bookErr) {
      if (bookErr.shiprocketOrderId || bookErr.shiprocketShipmentId) {
        await pb.collection('trip_logs').update(primaryTrip.id, {
          shiprocket_order_id: String(bookErr.shiprocketOrderId || primaryTrip.shiprocket_order_id || ''),
          shiprocket_shipment_id: String(bookErr.shiprocketShipmentId || primaryTrip.shiprocket_shipment_id || ''),
          shiprocket_last_status: 'Order Created (AWB Pending)'
        }, { $autoCancel: false }).catch(() => {});
      }
      throw bookErr;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const recipientLabel = String(recipient.attention_to || recipient.company_name || 'Client Billing Desk').trim();

    const chargeAmt = Number(courierRate || 0) || Number(booked.freight_charge || booked.rate || 0);
    const noteBase = notes ? String(notes).trim() : '';
    const noteWithCharge = chargeAmt > 0 && !/Rs\.|₹|Charge:/i.test(noteBase)
      ? [noteBase, `Charge: Rs.${chargeAmt}`].filter(Boolean).join(' | ')
      : noteBase;

    const tripUpdate = {
      pod_courier_partner: booked.courier_name || 'Shiprocket',
      pod_courier_awb: booked.awb_code,
      pod_courier_date: todayStr,
      pod_courier_recipient: recipientLabel,
      pod_courier_notes: noteWithCharge,
      pod_hardcopy_status: 'Couriered',
      hpod_courier_name: booked.courier_name || 'Shiprocket',
      hpod_tracking_number: booked.awb_code,
      hpod_couriered_date: `${todayStr} 00:00:00.000Z`,
      hpod_status: 'Couriered',
      shiprocket_order_id: String(booked.order_id || ''),
      shiprocket_shipment_id: String(booked.shipment_id || ''),
      shiprocket_awb: String(booked.awb_code || ''),
      shiprocket_courier_name: String(booked.courier_name || ''),
      shiprocket_label_url: String(booked.label_url || ''),
      shiprocket_last_status: booked.pickup_scheduled ? 'Pickup Scheduled' : 'AWB Assigned'
    };

    const updatedTrips = [];
    for (const id of allTripIds) {
      try {
        await pb.collection('trip_logs').update(id, tripUpdate, { $autoCancel: false });
        updatedTrips.push(id);
      } catch (uErr) {
        logger.warn(`[POD Courier] Failed to update trip ${id} after Shiprocket booking: ${uErr.message}`);
      }
    }

    let expenseResult = { expenseRecord: null, alreadyExists: false, error: null };
    if (autoAddExpense && chargeAmt > 0) {
      expenseResult = await createPodCourierExpense({
        trip: primaryTrip,
        tripCount: allTripIds.length,
        courierName: booked.courier_name || 'Shiprocket',
        awbCode: booked.awb_code,
        chargeAmt,
        paymentMode: paymentMode || 'Shiprocket Wallet',
        notes: noteBase,
        dateStr: todayStr
      });
    } else if (autoAddExpense && chargeAmt <= 0) {
      logger.warn(`[POD Courier] Auto-expense skipped for ${primaryTrip.trip_id || primaryTrip.id} (AWB ${booked.awb_code}): courierRate & freight_charge are both 0.`);
    }

    return res.json({
      success: true,
      booking: booked,
      podPendingBalance,
      tripUpdate,
      updatedTripIds: updatedTrips,
      actualCharge: chargeAmt,
      expenseId: expenseResult.expenseRecord?.id || null,
      expenseAlreadyExists: expenseResult.alreadyExists || false,
      expenseError: expenseResult.error || null
    });
  } catch (err) {
    logger.error('[POD Courier] Booking error:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// GET /api/pod-courier/label-pdf/:tripId  (Official Shiprocket PDF + JBC Truck/Trip/LR stamp)
async function buildStampedLabelBytesForTrip(tripId) {
  const trip = await pb.collection('trip_logs').getOne(tripId, {
    expand: 'client_id',
    $autoCancel: false
  }).catch(() => null);
  if (!trip) return null;

  let labelUrl = trip.shiprocket_label_url || '';
  if (!labelUrl && trip.shiprocket_shipment_id) {
    labelUrl = await generateLabelByShipmentId(trip.shiprocket_shipment_id);
    await pb.collection('trip_logs').update(trip.id, { shiprocket_label_url: labelUrl }, { $autoCancel: false }).catch(() => {});
  }
  if (!labelUrl) return null;

  const pdfResp = await fetch(labelUrl);
  if (!pdfResp.ok) throw new Error(`Failed to fetch label PDF (HTTP ${pdfResp.status})`);
  const origBytes = new Uint8Array(await pdfResp.arrayBuffer());
  const pdfDoc = await PDFDocument.load(origBytes);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const clientObj = trip.expand?.client_id || {};
  const truckNo = String(trip.truck_number || '-').trim();
  const tripRef = String(trip.trip_id || trip.id || '-').trim();
  const lrNo = String(trip.lr_number || trip.waybill_no || '-').trim();
  const clientRefNo = String(trip.client_trip_id || '-').trim();
  const tripDate = trip.date ? String(trip.date).split('T')[0].split(' ')[0] : '-';
  const dispatchDate = trip.pod_courier_date ? String(trip.pod_courier_date).split('T')[0].split(' ')[0] : '-';
  const routeStr = [trip.origin, trip.destination].filter(Boolean).join(' -> ') || '-';
  const clientName = String(clientObj.company_name || clientObj.client_name || trip.client_name || '-').trim();
  const clientDisplay = clientName;
  const courierName = String(trip.shiprocket_courier_name || trip.pod_courier_partner || 'Shiprocket').trim();
  const awbNo = String(trip.shiprocket_awb || trip.pod_courier_awb || '-').trim();
  const pendingBal = await computePodPendingBalance([trip.id]);
  const pendingDisplay = pendingBal > 0 ? `Rs.${pendingBal}` : 'Settled (Rs.0)';

  const pages = pdfDoc.getPages();
  for (const page of pages) {
    const { width } = page.getSize();
    const isCompact = width < 380;
    const boxW = width - (isCompact ? 16 : 24);
    const boxH = isCompact ? 104 : 126;
    const boxX = isCompact ? 8 : 12;
    const boxY = isCompact ? 8 : 12;
    const hdrSize = isCompact ? 7.2 : 9.2;
    const lblSize = isCompact ? 5.6 : 6.8;
    const valSize = isCompact ? 7.0 : 8.6;

    page.drawRectangle({ x: boxX, y: boxY, width: boxW, height: boxH, color: rgb(1, 1, 1), borderColor: rgb(0.08, 0.08, 0.08), borderWidth: 1.4 });
    const hdrH = isCompact ? 15 : 19;
    page.drawRectangle({ x: boxX, y: boxY + boxH - hdrH, width: boxW, height: hdrH, color: rgb(0.07, 0.09, 0.15) });

    const leftHdr = 'JAI BHAVANI CARGO - POD DETAILS';
    const rightHdr = `${courierName} | AWB: ${awbNo}`;
    const maxRightW = boxW * 0.46;
    let rSize = hdrSize - 1.2;
    while (rSize > 4.8 && fontBold.widthOfTextAtSize(rightHdr, rSize) > maxRightW) rSize -= 0.25;
    const rightW = fontBold.widthOfTextAtSize(rightHdr, rSize);
    const rightX = boxX + boxW - rightW - 8;
    const maxLeftW = Math.max(70, rightX - (boxX + 8) - 10);
    let lSize = hdrSize - 0.5;
    while (lSize > 5.0 && fontBold.widthOfTextAtSize(leftHdr, lSize) > maxLeftW) lSize -= 0.25;
    const finalLeft = fontBold.widthOfTextAtSize(leftHdr, lSize) > maxLeftW ? 'JBC - POD DETAILS' : leftHdr;
    page.drawText(finalLeft, { x: boxX + 8, y: boxY + boxH - hdrH + (isCompact ? 4.8 : 5.8), size: lSize, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText(rightHdr, { x: rightX, y: boxY + boxH - hdrH + (isCompact ? 4.8 : 5.8), size: rSize, font: fontBold, color: rgb(0.85, 0.92, 1) });

    const col1 = boxX + 8;
    const col2 = boxX + Math.round(boxW * 0.35);
    const col3 = boxX + Math.round(boxW * 0.68);
    const stepY = isCompact ? 20 : 25;
    const row1Y = boxY + boxH - hdrH - (isCompact ? 14 : 17);
    const row2Y = row1Y - stepY;
    const row3Y = row2Y - stepY;
    const row4Y = row3Y - stepY;

    const drawField = (x, y, label, value, maxChars = 26, maxWidth = 0) => {
      page.drawText(label, { x, y: y + (isCompact ? 7.5 : 9.5), size: lblSize, font: fontReg, color: rgb(0.4, 0.45, 0.52) });
      const txt = String(value).slice(0, maxChars);
      let fSize = valSize;
      if (maxWidth > 0) {
        while (fSize > 5.2 && fontBold.widthOfTextAtSize(txt, fSize) > maxWidth) fSize -= 0.25;
      }
      page.drawText(txt, { x, y, size: fSize, font: fontBold, color: rgb(0.05, 0.07, 0.12) });
    };

    // Yellow Indian Commercial HSRP Number Plate (centered cleanly — no redundant label above)
    const plateText = String(truckNo || '-').toUpperCase().slice(0, 16);
    const pFontSize = isCompact ? 7.8 : 9.4;
    const textW = fontBold.widthOfTextAtSize(plateText, pFontSize);
    const plateW = Math.min(col2 - col1 - 8, Math.max(isCompact ? 72 : 92, textW + (isCompact ? 22 : 28)));
    const plateH = isCompact ? 14 : 16.5;
    const plateY = row1Y - (isCompact ? 3.5 : 4.2);
    page.drawRectangle({ x: col1, y: plateY, width: plateW, height: plateH, color: rgb(1.0, 0.78, 0.03), borderColor: rgb(0.07, 0.09, 0.13), borderWidth: 1.1 });
    const holoSize = isCompact ? 3.5 : 4.2;
    page.drawRectangle({ x: col1 + 2.8, y: plateY + plateH - holoSize - 2.3, width: holoSize, height: holoSize, color: rgb(0.84, 0.88, 0.93), borderColor: rgb(0.55, 0.62, 0.7), borderWidth: 0.4 });
    page.drawText('IND', { x: col1 + 1.8, y: plateY + 1.8, size: isCompact ? 3.2 : 3.8, font: fontBold, color: rgb(0.11, 0.22, 0.54) });
    page.drawText(plateText, { x: col1 + (isCompact ? 12 : 15), y: plateY + (plateH - pFontSize) / 2 + 0.8, size: pFontSize, font: fontBold, color: rgb(0.05, 0.07, 0.12) });

    drawField(col2, row1Y, 'TRIP ID', tripRef, 20);
    drawField(col3, row1Y, 'TRIP DATE', tripDate, 18);
    drawField(col1, row2Y, 'LR / BILTY #', lrNo, 20);
    drawField(col2, row2Y, 'CLIENT REF / #', clientRefNo, 20);
    drawField(col3, row2Y, 'DISPATCH DATE', dispatchDate, 18);
    drawField(col1, row3Y, 'CLIENT', clientDisplay, 56, col3 - col1 - 10);
    drawField(col3, row3Y, 'POD PENDING BAL', pendingDisplay, 18);
    drawField(col1, row4Y, 'ROUTE (ORIGIN -> DESTINATION)', routeStr, 64);
  }

  return await pdfDoc.save();
}

// POST /api/pod-courier/labels-bulk-pdf  (Merge multiple stamped labels into ONE printable PDF)
router.post('/labels-bulk-pdf', async (req, res) => {
  try {
    const tripIds = Array.from(new Set((Array.isArray(req.body?.tripIds) ? req.body.tripIds : []).filter(Boolean))).slice(0, 50);
    if (tripIds.length === 0) {
      return res.status(400).json({ success: false, error: 'Please select at least one order.' });
    }
    const mergedDoc = await PDFDocument.create();
    let count = 0;
    for (const tid of tripIds) {
      try {
        const bytes = await buildStampedLabelBytesForTrip(tid);
        if (!bytes) continue;
        const single = await PDFDocument.load(bytes);
        const copied = await mergedDoc.copyPages(single, single.getPageIndices());
        copied.forEach(p => mergedDoc.addPage(p));
        count++;
      } catch (itemErr) {
        logger.warn(`[POD Courier] Bulk label skipped ${tid}: ${itemErr.message}`);
      }
    }
    if (count === 0) {
      return res.status(404).json({ success: false, error: 'No printable Shiprocket labels found for the selected orders.' });
    }
    const outBytes = await mergedDoc.save();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="JBC-POD-Bulk-Labels-${count}.pdf"`);
    return res.send(Buffer.from(outBytes));
  } catch (err) {
    logger.error('[POD Courier] Bulk labels PDF error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/pod-courier/label-pdf/:tripId  (Official Shiprocket PDF + JBC Truck/Trip/LR stamp)
router.get('/label-pdf/:tripId', async (req, res) => {
  try {
    const { tripId } = req.params;
    const trip = await pb.collection('trip_logs').getOne(tripId, { expand: 'client_id', $autoCancel: false }).catch(() => null);
    if (!trip) {
      return res.status(404).json({ success: false, error: 'Trip record not found.' });
    }

    let labelUrl = trip.shiprocket_label_url || '';
    if (!labelUrl && trip.shiprocket_shipment_id) {
      labelUrl = await generateLabelByShipmentId(trip.shiprocket_shipment_id);
      await pb.collection('trip_logs').update(trip.id, { shiprocket_label_url: labelUrl }, { $autoCancel: false }).catch(() => {});
    }
    if (!labelUrl) {
      return res.status(400).json({ success: false, error: 'No Shiprocket label URL available for this trip.' });
    }

    const pdfResp = await fetch(labelUrl);
    if (!pdfResp.ok) {
      throw new Error(`Failed to fetch Shiprocket label PDF (HTTP ${pdfResp.status})`);
    }
    const rawPdfBytes = await pdfResp.arrayBuffer();
    const pdfDoc = await PDFDocument.load(rawPdfBytes);
    const pages = pdfDoc.getPages();
    if (pages.length > 0) {
      const page = pages[0];
      const cropBox = page.getCropBox() || page.getMediaBox();
      const originX = cropBox?.x || 0;
      const originY = cropBox?.y || 0;
      const width = cropBox?.width || page.getSize().width;
      const height = cropBox?.height || page.getSize().height;
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

      const safeText = (val, fallback = '-') => {
        const s = String(val || fallback).replace(/[^\x20-\x7E]/g, ' ').trim();
        return s || fallback;
      };

      const pendingBal = await computePodPendingBalance([trip.id]);
      const truckNo = safeText(trip.truck_number, 'FLEET');
      const tripRef = safeText(trip.trip_id || trip.id?.slice(0, 8));
      const tripDate = safeText(trip.date ? String(trip.date).split('T')[0].split(' ')[0] : '');
      const lrNo = safeText(trip.lr_number || trip.waybill_no);
      const clientRefNo = safeText(trip.client_trip_id);
      const clObj = trip.expand?.client_id || {};
      const clPhone = safeText(clObj.phone || trip.consignee_phone, '');
      const clientNameRaw = safeText(clObj.company_name || clObj.client_name || trip.client_name);
      const clientDisplay = clientNameRaw;
      const routeStr = safeText([trip.origin, trip.destination].filter(Boolean).join(' -> '));
      const dispatchDate = safeText(trip.pod_courier_date);
      const awbNo = safeText(trip.shiprocket_awb || trip.pod_courier_awb);
      const courierName = safeText(trip.shiprocket_courier_name || trip.pod_courier_partner, 'Shiprocket');
      const pendingDisplay = pendingBal > 0 ? `Rs.${pendingBal.toLocaleString('en-IN')}` : 'Settled (Rs.0)';

      const margin = Math.max(14, Math.round(width * 0.04));
      const boxW = width - margin * 2;
      const boxH = Math.min(144, Math.max(106, Math.round(height * 0.21)));
      const boxX = originX + margin;
      const boxY = originY + Math.max(16, Math.round(height * 0.03));

      const isCompact = width < 380;
      const hdrSize = isCompact ? 7.2 : 9.2;
      const lblSize = isCompact ? 5.6 : 6.8;
      const valSize = isCompact ? 7.0 : 8.6;

      // White card background + crisp black border
      page.drawRectangle({
        x: boxX,
        y: boxY,
        width: boxW,
        height: boxH,
        color: rgb(1, 1, 1),
        borderColor: rgb(0.08, 0.08, 0.08),
        borderWidth: 1.4
      });

      // Header strip
      const hdrH = isCompact ? 15 : 19;
      page.drawRectangle({
        x: boxX,
        y: boxY + boxH - hdrH,
        width: boxW,
        height: hdrH,
        color: rgb(0.07, 0.09, 0.15)
      });

      const leftHdr = 'JAI BHAVANI CARGO - POD DETAILS';
      const rightHdr = `${courierName} | AWB: ${awbNo}`;
      const maxRightW = boxW * 0.46;
      let rSize = hdrSize - 1.2;
      while (rSize > 4.8 && fontBold.widthOfTextAtSize(rightHdr, rSize) > maxRightW) {
        rSize -= 0.25;
      }
      const rightW = fontBold.widthOfTextAtSize(rightHdr, rSize);
      const rightX = boxX + boxW - rightW - 8;
      const maxLeftW = Math.max(70, rightX - (boxX + 8) - 10);
      let lSize = hdrSize - 0.5;
      while (lSize > 5.0 && fontBold.widthOfTextAtSize(leftHdr, lSize) > maxLeftW) {
        lSize -= 0.25;
      }
      const finalLeft = fontBold.widthOfTextAtSize(leftHdr, lSize) > maxLeftW ? 'JBC - POD DETAILS' : leftHdr;

      page.drawText(finalLeft, {
        x: boxX + 8,
        y: boxY + boxH - hdrH + (isCompact ? 4.8 : 5.8),
        size: lSize,
        font: fontBold,
        color: rgb(1, 1, 1)
      });

      page.drawText(rightHdr, {
        x: rightX,
        y: boxY + boxH - hdrH + (isCompact ? 4.8 : 5.8),
        size: rSize,
        font: fontBold,
        color: rgb(0.85, 0.92, 1)
      });

      const col1 = boxX + 8;
      const col2 = boxX + Math.round(boxW * 0.35);
      const col3 = boxX + Math.round(boxW * 0.68);
      const stepY = isCompact ? 20 : 25;
      const row1Y = boxY + boxH - hdrH - (isCompact ? 14 : 17);
      const row2Y = row1Y - stepY;
      const row3Y = row2Y - stepY;
      const row4Y = row3Y - stepY;

      const drawField = (x, y, label, value, maxChars = 26, maxWidth = 0) => {
        page.drawText(label, { x, y: y + (isCompact ? 7.5 : 9.5), size: lblSize, font: fontReg, color: rgb(0.4, 0.45, 0.52) });
        const txt = String(value).slice(0, maxChars);
        let fSize = valSize;
        if (maxWidth > 0) {
          while (fSize > 5.2 && fontBold.widthOfTextAtSize(txt, fSize) > maxWidth) {
            fSize -= 0.25;
          }
        }
        page.drawText(txt, { x, y, size: fSize, font: fontBold, color: rgb(0.05, 0.07, 0.12) });
      };

      // Draw yellow Indian commercial HSRP number plate cleanly (no redundant label above)
      {
        const plateText = String(truckNo || '-').toUpperCase().slice(0, 16);
        const pFontSize = isCompact ? 7.8 : 9.4;
        const textW = fontBold.widthOfTextAtSize(plateText, pFontSize);
        const plateW = Math.min(col2 - col1 - 8, Math.max(isCompact ? 72 : 92, textW + (isCompact ? 22 : 28)));
        const plateH = isCompact ? 14 : 16.5;
        const plateY = row1Y - (isCompact ? 3.5 : 4.2);
        page.drawRectangle({
          x: col1,
          y: plateY,
          width: plateW,
          height: plateH,
          color: rgb(1.0, 0.78, 0.03),
          borderColor: rgb(0.07, 0.09, 0.13),
          borderWidth: 1.1
        });
        // Hologram dot + IND label on left
        const holoSize = isCompact ? 3.5 : 4.2;
        page.drawRectangle({
          x: col1 + 2.8,
          y: plateY + plateH - holoSize - 2.3,
          width: holoSize,
          height: holoSize,
          color: rgb(0.84, 0.88, 0.93),
          borderColor: rgb(0.55, 0.62, 0.7),
          borderWidth: 0.4
        });
        page.drawText('IND', {
          x: col1 + 1.8,
          y: plateY + 1.8,
          size: isCompact ? 3.2 : 3.8,
          font: fontBold,
          color: rgb(0.11, 0.22, 0.54)
        });
        page.drawText(plateText, {
          x: col1 + (isCompact ? 12 : 15),
          y: plateY + (plateH - pFontSize) / 2 + 0.8,
          size: pFontSize,
          font: fontBold,
          color: rgb(0.05, 0.07, 0.12)
        });
      }
      drawField(col2, row1Y, 'TRIP ID', tripRef, 20);
      drawField(col3, row1Y, 'TRIP DATE', tripDate, 18);

      drawField(col1, row2Y, 'LR / BILTY #', lrNo, 20);
      drawField(col2, row2Y, 'CLIENT REF / #', clientRefNo, 20);
      drawField(col3, row2Y, 'DISPATCH DATE', dispatchDate, 18);

      drawField(col1, row3Y, 'CLIENT', clientDisplay, 56, col3 - col1 - 10);
      drawField(col3, row3Y, 'POD PENDING BAL', pendingDisplay, 18);

      drawField(col1, row4Y, 'ROUTE (ORIGIN -> DESTINATION)', routeStr, 64);
    }

    const stampedBytes = await pdfDoc.save();
    const safeFileRef = String(trip.trip_id || trip.id).replace(/[^a-zA-Z0-9_-]/g, '');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="JBC-POD-Label-${safeFileRef}.pdf"`);
    return res.send(Buffer.from(stampedBytes));
  } catch (err) {
    logger.error('[POD Courier] Composite label PDF error:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// POST /api/pod-courier/label
router.post('/label', async (req, res) => {
  try {
    const { tripId, shipmentId } = req.body || {};
    let targetShipmentId = shipmentId;
    if (!targetShipmentId && tripId) {
      const trip = await pb.collection('trip_logs').getOne(tripId, { $autoCancel: false }).catch(() => null);
      targetShipmentId = trip?.shiprocket_shipment_id || '';
    }
    if (!targetShipmentId) {
      return res.status(400).json({ success: false, error: 'Shiprocket shipment_id not found for this trip.' });
    }
    const labelUrl = await generateLabelByShipmentId(targetShipmentId);
    if (tripId) {
      await pb.collection('trip_logs').update(tripId, { shiprocket_label_url: labelUrl }, { $autoCancel: false }).catch(() => {});
    }
    return res.json({ success: true, label_url: labelUrl });
  } catch (err) {
    logger.error('[POD Courier] Label error:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// POST /api/pod-courier/cancel
router.post('/cancel', async (req, res) => {
  try {
    const { tripId, orderId } = req.body || {};
    if (!tripId && !orderId) {
      return res.status(400).json({ success: false, error: 'tripId or orderId is required.' });
    }
    const trip = tripId ? await pb.collection('trip_logs').getOne(tripId, { $autoCancel: false }).catch(() => null) : null;
    const srOrderId = orderId || trip?.shiprocket_order_id;
    if (!srOrderId) {
      return res.status(400).json({ success: false, error: 'No Shiprocket order_id found to cancel.' });
    }

    await cancelShiprocketOrder(srOrderId);

    const clearPatch = {
      pod_courier_awb: '',
      pod_hardcopy_status: 'Pending Courier',
      hpod_tracking_number: '',
      hpod_status: 'Pending',
      shiprocket_order_id: '',
      shiprocket_shipment_id: '',
      shiprocket_awb: '',
      shiprocket_courier_name: '',
      shiprocket_label_url: '',
      shiprocket_last_status: 'Cancelled'
    };

    const matchedTrips = await pb.collection('trip_logs').getFullList({
      filter: pb.filter('shiprocket_order_id = {:oid}', { oid: String(srOrderId) }),
      $autoCancel: false
    }).catch(() => (trip ? [trip] : []));

    for (const t of matchedTrips) {
      await pb.collection('trip_logs').update(t.id, clearPatch, { $autoCancel: false }).catch(() => {});
    }

    return res.json({ success: true, cancelledOrderId: srOrderId, clearedTripIds: matchedTrips.map(t => t.id), clearPatch });
  } catch (err) {
    logger.error('[POD Courier] Cancel error:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// GET /api/pod-courier/track/:awb
router.get('/track/:awb', async (req, res) => {
  try {
    const tracking = await trackByAwb(req.params.awb);
    return res.json({ success: true, tracking });
  } catch (err) {
    logger.error('[POD Courier] Tracking error:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// GET /api/pod-courier/wallet
router.get('/wallet', async (req, res) => {
  try {
    const wallet = await getWalletBalance();
    return res.json({ success: true, ...wallet });
  } catch (err) {
    logger.error('[POD Courier] Wallet balance error:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// GET /api/pod-courier/wallet-statement
router.get('/wallet-statement', async (req, res) => {
  try {
    const { from = '', to = '' } = req.query || {};
    const statement = await getWalletStatement({ from, to });
    return res.json({ success: true, ...statement });
  } catch (err) {
    logger.error('[POD Courier] Wallet statement error:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// GET /api/pod-courier/expense-status
router.get('/expense-status', async (req, res) => {
  try {
    const records = await pb.collection('expenses').getFullList({
      filter: 'subcategory = "Courier / POD" || description ~ "POD Courier" || description ~ "courier pod" || notes ~ "pod_courier_auto"',
      sort: '-date,-created',
      $autoCancel: false
    }).catch(() => []);

    const items = records.map(r => {
      const m = parsePodExpenseMeta(r);
      return {
        id: r.id,
        trip_id: m.trip_id,
        trip_code: m.trip_code,
        amount: Number(r.amount || 0),
        date: r.date || r.created || '',
        payment_method: r.payment_method || r.payment_mode || '',
        description: String(r.description || ''),
        awb: m.awb,
        auto_logged: m.source === 'pod_courier_auto'
      };
    });

    return res.json({ success: true, expenses: items });
  } catch (err) {
    logger.error('[POD Courier] Expense status error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/pod-courier/log-expense
router.post('/log-expense', async (req, res) => {
  try {
    const { tripId, amount, courierName, awbCode, paymentMode, notes, date } = req.body || {};
    if (!tripId) {
      return res.status(400).json({ success: false, error: 'tripId is required.' });
    }
    const amt = Number(amount || 0);
    if (!amt || amt <= 0) {
      return res.status(400).json({ success: false, error: 'Valid positive courier charge amount is required.' });
    }
    const trip = await pb.collection('trip_logs').getOne(tripId, { $autoCancel: false }).catch(() => null);
    if (!trip) {
      return res.status(404).json({ success: false, error: 'Trip record not found.' });
    }

    const resExp = await createPodCourierExpense({
      trip,
      tripCount: 1,
      courierName: courierName || trip.shiprocket_courier_name || trip.pod_courier_partner || 'Shiprocket',
      awbCode: awbCode || trip.shiprocket_awb || trip.pod_courier_awb || trip.hpod_tracking_number || '',
      chargeAmt: amt,
      paymentMode: paymentMode || (trip.shiprocket_awb ? 'Shiprocket Wallet' : 'Cash / UPI'),
      notes: notes || '',
      dateStr: date || trip.pod_courier_date || new Date().toISOString().split('T')[0]
    });

    if (resExp.error) {
      return res.status(400).json({ success: false, error: resExp.error });
    }

    return res.json({
      success: true,
      expenseId: resExp.expenseRecord?.id || null,
      alreadyExists: resExp.alreadyExists,
      expense: resExp.expenseRecord
    });
  } catch (err) {
    logger.error('[POD Courier] Manual expense log error:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// POST /api/pod-courier/sync-statuses
router.post('/sync-statuses', async (req, res) => {
  try {
    const { tripIds = [], includeDelivered = false } = req.body || {};
    let tripsToSync = [];

    if (Array.isArray(tripIds) && tripIds.length > 0) {
      const filterParts = tripIds.slice(0, 30).map(id => pb.filter('id = {:id}', { id: String(id) }));
      tripsToSync = await pb.collection('trip_logs').getFullList({
        filter: filterParts.join(' || '),
        $autoCancel: false
      }).catch(() => []);
    } else {
      const filter = includeDelivered
        ? 'shiprocket_awb != ""'
        : 'shiprocket_awb != "" && pod_hardcopy_status != "Delivered to Client"';
      tripsToSync = await pb.collection('trip_logs').getFullList({
        filter,
        sort: '-pod_courier_date,-created',
        $autoCancel: false
      }).catch(() => []);
    }

    const uniqueAwbs = Array.from(new Set(
      tripsToSync
        .map(t => String(t.shiprocket_awb || t.pod_courier_awb || '').trim())
        .filter(Boolean)
    )).slice(0, 25);

    const trackingByAwb = {};
    for (const awb of uniqueAwbs) {
      try {
        trackingByAwb[awb] = await trackByAwb(awb);
      } catch (tErr) {
        logger.warn(`[POD Courier] Sync skipped AWB ${awb}: ${tErr.message}`);
      }
    }

    const todayStr = new Date().toISOString().split('T')[0];
    let syncedCount = 0;
    const updates = [];

    for (const trip of tripsToSync) {
      const awb = String(trip.shiprocket_awb || trip.pod_courier_awb || '').trim();
      const tr = trackingByAwb[awb];
      if (!tr || !tr.shipment_status) continue;

      const statusText = String(tr.shipment_status).trim();
      const isDelivered = /\bdelivered\b/i.test(statusText) && !/undelivered|rto|failed/i.test(statusText);
      const patch = {
        shiprocket_last_status: statusText
      };
      if (isDelivered) {
        patch.pod_hardcopy_status = 'Delivered to Client';
        patch.hpod_status = 'Delivered to Hub';
        if (!trip.pod_courier_delivered_date) {
          patch.pod_courier_delivered_date = tr.delivered_date
            ? String(tr.delivered_date).split('T')[0].split(' ')[0]
            : todayStr;
        }
      }
      await pb.collection('trip_logs').update(trip.id, patch, { $autoCancel: false }).catch(() => {});
      syncedCount++;
      updates.push({ tripId: trip.id, awb, status: statusText, delivered: isDelivered });
    }

    return res.json({
      success: true,
      checkedAwbs: uniqueAwbs.length,
      syncedCount,
      updates
    });
  } catch (err) {
    logger.error('[POD Courier] Sync statuses error:', err);
    return res.status(400).json({ success: false, error: err.message });
  }
});

// POST /api/pod-courier/webhook  (Shiprocket real-time status webhook)
router.post('/webhook', async (req, res) => {
  try {
    const cfg = getShiprocketConfig();
    if (cfg.webhookToken) {
      const provided = String(
        req.headers['x-api-key'] ||
        req.headers['token'] ||
        (req.headers['authorization'] || '').replace(/^Bearer\s+/i, '') ||
        req.query.token ||
        ''
      ).trim();

      if (provided !== cfg.webhookToken) {
        logger.warn('[POD Courier Webhook] Rejected request with invalid token.');
        return res.status(401).json({ success: false, error: 'Unauthorized webhook token' });
      }
    }

    const payload = req.body || {};
    const awb = String(payload.awb || payload.awb_code || '').trim();
    const srOrderId = String(payload.order_id || payload.sr_order_id || '').trim();
    const currentStatus = String(payload.current_status || payload.shipment_status || payload.status || '').trim();

    // Allow Shiprocket's "Test Webhook" / save verification ping to succeed cleanly
    if (!awb && !srOrderId) {
      return res.status(200).json({ success: true, message: 'POD Courier webhook endpoint active.' });
    }

    const filters = [];
    if (awb) {
      const safeAwb = awb.replace(/"/g, '\\"');
      filters.push(`shiprocket_awb = "${safeAwb}"`, `pod_courier_awb = "${safeAwb}"`, `hpod_tracking_number = "${safeAwb}"`);
    }
    if (srOrderId) {
      const safeOrder = srOrderId.replace(/"/g, '\\"');
      filters.push(`shiprocket_order_id = "${safeOrder}"`);
    }

    const matched = await pb.collection('trip_logs').getFullList({
      filter: filters.join(' || '),
      $autoCancel: false
    }).catch(() => []);

    if (matched.length === 0) {
      return res.status(200).json({ success: true, updated: 0, message: 'No matching trip_logs found.' });
    }

    const isDelivered = /\bdelivered\b/i.test(currentStatus) && !/undelivered|rto|failed/i.test(currentStatus);
    const todayStr = new Date().toISOString().split('T')[0];

    let updatedCount = 0;
    for (const trip of matched) {
      const patch = {
        shiprocket_last_status: currentStatus || trip.shiprocket_last_status || ''
      };
      if (isDelivered) {
        patch.pod_hardcopy_status = 'Delivered to Client';
        patch.hpod_status = 'Delivered to Hub';
        if (!trip.pod_courier_delivered_date) {
          patch.pod_courier_delivered_date = todayStr;
        }
      }
      await pb.collection('trip_logs').update(trip.id, patch, { $autoCancel: false });
      updatedCount++;
    }

    logger.info(`[POD Courier Webhook] Updated ${updatedCount} trip(s) for AWB=${awb || srOrderId} status="${currentStatus}"`);
    return res.status(200).json({ success: true, updated: updatedCount, status: currentStatus });
  } catch (err) {
    logger.error('[POD Courier Webhook] Processing error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
