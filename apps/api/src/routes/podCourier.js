import express from 'express';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import {
  getShiprocketConfig,
  getPickupLocations,
  checkServiceability,
  bookPodShipment,
  generateLabelByShipmentId,
  cancelShiprocketOrder,
  trackByAwb
} from '../services/shiprocketService.js';

const router = express.Router();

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
    const orderId = `JBC-POD-${safeRef}-${Date.now().toString().slice(-5)}`;
    const tripDateStr = primaryTrip.date ? String(primaryTrip.date).split('T')[0].split(' ')[0] : '';
    const tripSummary = {
      tripRef: primaryTrip.trip_id || safeRef,
      truckNumber: primaryTrip.truck_number || '',
      tripDate: tripDateStr,
      lrNumber: primaryTrip.lr_number || '',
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

    const tripUpdate = {
      pod_courier_partner: booked.courier_name || 'Shiprocket',
      pod_courier_awb: booked.awb_code,
      pod_courier_date: todayStr,
      pod_courier_recipient: recipientLabel,
      pod_courier_notes: notes ? String(notes).trim() : '',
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
      shiprocket_last_status: 'AWB Assigned'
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

    let expenseRecord = null;
    const chargeAmt = Number(courierRate || 0);
    if (autoAddExpense && chargeAmt > 0) {
      try {
        const existingExp = await pb.collection('expenses').getList(1, 1, {
          filter: pb.filter('trip_id = {:tid} && subcategory = "Courier / POD" && description ~ {:awb}', {
            tid: primaryTrip.id,
            awb: booked.awb_code
          }),
          $autoCancel: false
        }).catch(() => ({ items: [] }));

        if (!existingExp.items || existingExp.items.length === 0) {
          expenseRecord = await pb.collection('expenses').create({
            date: todayStr,
            category: 'Trip Operational',
            subcategory: 'Courier / POD',
            amount: chargeAmt,
            payment_mode: paymentMode || 'Shiprocket Wallet',
            description: `POD Courier via Shiprocket (${booked.courier_name}) • AWB: ${booked.awb_code} • ${allTripIds.length} trip(s)`,
            trip_id: primaryTrip.id,
            truck_id: primaryTrip.truck_id || '',
            truck_number: primaryTrip.truck_number || '',
            status: 'Approved'
          }, { $autoCancel: false });
        }
      } catch (expErr) {
        logger.warn(`[POD Courier] Auto-expense creation failed: ${expErr.message}`);
      }
    }

    return res.json({
      success: true,
      booking: booked,
      tripUpdate,
      updatedTripIds: updatedTrips,
      expenseId: expenseRecord?.id || null
    });
  } catch (err) {
    logger.error('[POD Courier] Booking error:', err);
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
