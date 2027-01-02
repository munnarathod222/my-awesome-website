import express from 'express';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { withTtlCache, invalidateTtlPrefix } from '../utils/ttlCache.js';
import { calculateFleetForecastMatrix, calculateTruckForecast } from '../services/predictiveMovementEngine.js';
import { validateTruckReservationAvailability, executeAtomicReservation } from '../services/reservationConflictEngine.js';
import { matchTrucksForBooking } from '../services/availabilityMatchingEngine.js';
import { identifyReturnLoadOpportunities } from '../services/returnLoadEngine.js';

const router = express.Router();

/**
 * GET /api/reservations/calendar
 * Returns timeline and scheduling matrix for every registered truck across daily, weekly, monthly views.
 */
router.get('/calendar', async (req, res) => {
  const { startDate, endDate, view = 'weekly' } = req.query;

  try {
    const trucks = await pb.collection('trucks').getFullList({
      sort: 'truck_number',
      $autoCancel: false
    });

    const forecasts = await calculateFleetForecastMatrix();

    // Fetch confirmed & active reservations in range
    const reservations = await pb.collection('truck_reservations').getFullList({
      filter: 'status != "Cancelled" && status != "Rejected"',
      sort: '-loading_datetime',
      $autoCancel: false
    }).catch(() => []);

    // Fetch manual availability blocks
    const blocks = await pb.collection('truck_availability_blocks').getFullList({
      sort: '-start_time',
      $autoCancel: false
    }).catch(() => []);

    // Parse real payload_capacity (e.g. "9 Ton" -> 9); return null if blank so UI displays "— MT"
    const parsePayloadTons = (truck) => {
      const raw = String(truck?.payload_capacity ?? '').trim();
      if (!raw) return null;
      const m = raw.match(/(\d+(?:\.\d+)?)/);
      if (!m) return null;
      const val = parseFloat(m[1]);
      return Number.isFinite(val) && val > 0 ? val : null;
    };

    // Build timeline matrix per truck
    const timeline = trucks.map(truck => {
      const forecast = forecasts.find(f => f.truck_number === truck.truck_number) || {};
      const truckReservations = reservations.filter(r => r.truck_number === truck.truck_number);
      const truckBlocks = blocks.filter(b => b.truck_number === truck.truck_number);
      const parsedCap = parsePayloadTons(truck);

      return {
        truck_id: truck.id,
        truck_number: truck.truck_number,
        vehicle_category: truck.vehicle_class || truck.truck_size || '32FT SXL',
        payload_capacity: truck.payload_capacity || '',
        capacity_tons: parsedCap,
        current_status: forecast.prediction_status || 'Available',
        current_location: forecast.current_location || 'Hyderabad Hub',
        predicted_location: forecast.predicted_location || 'Hyderabad Hub',
        expected_destination: forecast.expected_destination,
        estimated_arrival: forecast.estimated_arrival,
        expected_unloading_completed: forecast.expected_unloading_completed,
        earliest_next_departure: forecast.earliest_next_departure,
        prediction_confidence: forecast.prediction_confidence || 85,
        reservations: truckReservations,
        blocks: truckBlocks
      };
    });

    return res.status(200).json({
      success: true,
      view,
      startDate: startDate || new Date().toISOString(),
      endDate: endDate || null,
      total_fleet: trucks.length,
      timeline
    });
  } catch (err) {
    logger.error('Error fetching fleet calendar:', err.message);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to generate fleet calendar'
    });
  }
});

/**
 * GET /api/reservations/forecasts
 * Returns live predictive movement forecasts for all trucks.
 */
router.get('/forecasts', async (req, res) => {
  const { targetDate } = req.query;
  try {
    const matrix = await calculateFleetForecastMatrix(targetDate);
    return res.status(200).json({
      success: true,
      targetDate: targetDate || new Date().toISOString(),
      trucksCount: matrix.length,
      forecasts: matrix
    });
  } catch (err) {
    logger.error('Error fetching forecasts:', err.message);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to fetch forecasts'
    });
  }
});

/**
 * POST /api/reservations/search
 * Intelligent availability search for dispatchers and customers.
 */
router.post('/search', async (req, res) => {
  const {
    origin,
    destination,
    loadingDatetime,
    vehicleCategory,
    cargoWeightTons,
    maxDeadheadKm
  } = req.body;

  if (!origin || !destination || !loadingDatetime) {
    return res.status(400).json({
      success: false,
      error: 'origin, destination, and loadingDatetime are required fields.'
    });
  }

  try {
    const matches = await matchTrucksForBooking({
      origin,
      destination,
      loadingDatetime,
      vehicleCategory,
      cargoWeightTons: parseFloat(cargoWeightTons) || 14.0,
      maxDeadheadKm: parseInt(maxDeadheadKm, 10) || 250
    });

    return res.status(200).json({
      success: true,
      query: { origin, destination, loadingDatetime, vehicleCategory },
      total_matches: matches.length,
      available_count: matches.filter(m => m.is_feasible).length,
      results: matches
    });
  } catch (err) {
    logger.error('Error in availability search:', err.message);
    return res.status(500).json({
      success: false,
      error: err.message || 'Search execution failed'
    });
  }
});

router.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !req.path.includes('auto-recommend')) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        invalidateTtlPrefix('resv:');
      }
    });
  }
  next();
});

/**
 * GET /api/reservations/list
 * Returns existing reservations with seamless fallback to active trip_logs.
 */
router.get('/list', async (req, res) => {
  const { status, truckNumber, customerId } = req.query;

  try {
    const cacheKey = `resv:list:${status || ''}:${truckNumber || ''}:${customerId || ''}`;
    const reservations = await withTtlCache(cacheKey, 15_000, async () => {
      const filters = [];
      if (status) filters.push(`status = "${status}"`);
      if (truckNumber) filters.push(`truck_number = "${truckNumber}"`);
      if (customerId) filters.push(`customer_id = "${customerId}"`);

      const filterStr = filters.join(' && ');

      let list = await pb.collection('truck_reservations').getFullList({
        filter: filterStr || undefined,
        sort: '-created',
        $autoCancel: false
      }).catch(() => []);

      // Real feed only: truck_reservations + truly Upcoming/Scheduled trip_logs (NEVER completed trips or fake phones!)
      const [clientsList, scheduledTrips] = await Promise.all([
        pb.collection('clients').getFullList({ $autoCancel: false }).catch(() => []),
        pb.collection('trip_logs').getFullList({
          filter: 'trip_status = "Upcoming" || trip_status = "Scheduled"',
          sort: 'date,-created',
          $autoCancel: false
        }).catch(() => []),
      ]);
      const clientById = new Map();
      const clientByName = new Map();
      for (const c of (clientsList || [])) {
        if (c.id) clientById.set(String(c.id), c);
        if (c.client_name) clientByName.set(String(c.client_name).toLowerCase().trim(), c);
        if (c.company_name) clientByName.set(String(c.company_name).toLowerCase().trim(), c);
      }
      const linkedTripIds = new Set((list || []).map(r => String(r.linked_trip_id || '')).filter(Boolean));
      const splitRoute = (raw, o, d) => {
        const parts = String(raw || '').split(/\s*(?:->|➔|→|\bto\b)\s*/i).map(s => s.trim()).filter(Boolean);
        return { origin: o || parts[0] || '', destination: d || (parts.length > 1 ? parts[parts.length - 1] : '') };
      };
      const mappedTrips = (scheduledTrips || [])
        .filter(t => !linkedTripIds.has(String(t.id)))
        .map(t => {
          const cli = clientById.get(String(t.client_id || '')) || clientByName.get(String(t.client_name || '').toLowerCase().trim());
          const rParsed = splitRoute(t.route, t.origin_location_name || t.origin, t.destination_location_name || t.destination);
          return {
            id: t.id,
            source: 'trip_log',
            linked_trip_id: t.id,
            booking_number: t.trip_id || t.lr_number || t.id,
            reservation_type: t.truck_number ? 'Confirmed' : 'Scheduled',
            status: 'Confirmed',
            customer_id: t.client_id || '',
            customer_name: t.client_name || cli?.client_name || cli?.company_name || 'Unassigned Client',
            customer_phone: cli?.phone || cli?.mobile || '',
            origin: rParsed.origin || '-',
            destination: rParsed.destination || '-',
            truck_number: t.truck_number || '',
            driver_name: t.driver_name || '',
            vehicle_category: t.vehicle_type || '',
            loading_datetime: t.pickup_time || t.date || '',
            final_agreed_freight: parseFloat(t.revenue || 0) || 0,
            indicative_freight: parseFloat(t.revenue || 0) || 0,
            cargo_weight_tons: parseFloat(t.actual_weight || 0) || 0,
            created_by: 'Trip Logs'
          };
        });
      list = [...(list || []).map(r => ({ ...r, source: 'reservation' })), ...mappedTrips];
      return list;
    });

    return res.status(200).json({
      success: true,
      count: reservations.length,
      reservations
    });
  } catch (err) {
    logger.error('Error listing reservations:', err.message);
    return res.status(200).json({
      success: true,
      count: 0,
      reservations: []
    });
  }
});

/**
 * POST /api/reservations/book
 * Submits a new reservation (Confirmed, Provisional, or Booking Request) with atomic conflict protection.
 */
router.post('/book', async (req, res) => {
  const payload = req.body;

  if (!payload.customer_name || !payload.customer_phone || !payload.origin || !payload.destination || !payload.loading_datetime) {
    return res.status(400).json({
      success: false,
      error: 'Missing mandatory reservation parameters (customer_name, customer_phone, origin, destination, loading_datetime).'
    });
  }

  try {
    // Generate unique booking number: JBC-RES-YYYY-XXXXX
    const year = new Date().getFullYear();
    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const bookingNumber = `JBC-RES-${year}-${randomSuffix}`;

    const reservationType = payload.reservation_type || (payload.truck_number ? 'Confirmed' : 'Booking Request');
    const status = payload.status || (reservationType === 'Confirmed' ? 'Confirmed' : 'Pending');

    const reservationData = {
      booking_number: bookingNumber,
      reservation_type: reservationType,
      status: status,
      customer_id: payload.customer_id || '',
      customer_name: payload.customer_name,
      customer_phone: payload.customer_phone,
      customer_email: payload.customer_email || '',
      truck_id: payload.truck_id || '',
      truck_number: payload.truck_number || '',
      vehicle_category: payload.vehicle_category || '32FT SXL',
      origin: payload.origin,
      destination: payload.destination,
      loading_datetime: payload.loading_datetime,
      expected_unloading_datetime: payload.expected_unloading_datetime || '',
      reserved_from: payload.reserved_from || payload.loading_datetime,
      reserved_to: payload.reserved_to || payload.expected_unloading_datetime || payload.loading_datetime,
      cargo_weight_tons: parseFloat(payload.cargo_weight_tons) || 14.0,
      cargo_description: payload.cargo_description || 'General Commercial Cargo',
      special_requirements: payload.special_requirements || '',
      indicative_freight: parseFloat(payload.indicative_freight) || 0.0,
      final_agreed_freight: parseFloat(payload.final_agreed_freight) || parseFloat(payload.indicative_freight) || 0.0,
      payment_status: payload.payment_status || 'Pending',
      advance_amount: parseFloat(payload.advance_amount) || 0.0,
      linked_trip_id: payload.linked_trip_id || '',
      upstream_trip_id: payload.upstream_trip_id || '',
      match_score: payload.match_score || 90,
      approval_history: [{
        action: 'Created',
        timestamp: new Date().toISOString(),
        by: payload.created_by || 'Customer'
      }],
      created_by: payload.created_by || 'Customer'
    };

    let savedReservation;
    if (reservationData.truck_number && reservationData.status === 'Confirmed') {
      // Execute with atomic concurrency mutex lock
      savedReservation = await executeAtomicReservation(reservationData);
    } else {
      savedReservation = await pb.collection('truck_reservations').create(reservationData, { $autoCancel: false });
    }

    return res.status(201).json({
      success: true,
      message: `Reservation ${bookingNumber} recorded successfully.`,
      reservation: savedReservation
    });
  } catch (err) {
    logger.error('Error creating reservation:', err.message);
    const statusCode = err.status || 500;
    return res.status(statusCode).json({
      success: false,
      conflictType: err.conflictType || null,
      error: err.message || 'Reservation booking failed.'
    });
  }
});

/**
 * POST /api/reservations/approve/:id
 * Dispatcher approves and allocates a truck to a pending request.
 */
router.post('/approve/:id', async (req, res) => {
  const { id } = req.params;
  const { truck_number, agreed_freight, approved_by = 'Dispatcher' } = req.body;

  if (!truck_number) {
    return res.status(400).json({ success: false, error: 'truck_number is required for allocation.' });
  }

  try {
    const existing = await pb.collection('truck_reservations').getOne(id, { $autoCancel: false });

    // Validate availability for this truck
    const availCheck = await validateTruckReservationAvailability(
      truck_number,
      existing.reserved_from || existing.loading_datetime,
      existing.reserved_to || existing.expected_unloading_datetime || existing.loading_datetime,
      id
    );

    if (!availCheck.available) {
      return res.status(409).json({ success: false, error: availCheck.reason });
    }

    const history = existing.approval_history || [];
    history.push({
      action: 'Approved & Allocated',
      timestamp: new Date().toISOString(),
      by: approved_by,
      truck_number
    });

    const updatePayload = {
      ...existing,
      status: 'Confirmed',
      truck_number,
      final_agreed_freight: agreed_freight ? parseFloat(agreed_freight) : existing.final_agreed_freight,
      approval_history: history
    };

    const updated = await executeAtomicReservation(updatePayload);

    return res.status(200).json({
      success: true,
      message: `Reservation ${existing.booking_number} approved and allocated to truck ${truck_number}.`,
      reservation: updated
    });
  } catch (err) {
    logger.error(`Error approving reservation ${id}:`, err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/reservations/reject/:id
 * Rejects a reservation with a mandatory documented reason.
 */
router.post('/reject/:id', async (req, res) => {
  const { id } = req.params;
  const { reason, rejected_by = 'Dispatcher' } = req.body;

  if (!reason) {
    return res.status(400).json({ success: false, error: 'Rejection reason is required.' });
  }

  try {
    const existing = await pb.collection('truck_reservations').getOne(id, { $autoCancel: false });

    const history = existing.approval_history || [];
    history.push({
      action: 'Rejected',
      timestamp: new Date().toISOString(),
      by: rejected_by,
      reason
    });

    const updated = await pb.collection('truck_reservations').update(id, {
      status: 'Rejected',
      rejection_reason: reason,
      approval_history: history
    }, { $autoCancel: false });

    return res.status(200).json({
      success: true,
      message: `Reservation ${existing.booking_number} rejected.`,
      reservation: updated
    });
  } catch (err) {
    logger.error(`Error rejecting reservation ${id}:`, err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Availability Blocks: CRUD
 */
router.get('/blocks', async (req, res) => {
  try {
    let blocks = [];
    try {
      blocks = await pb.collection('truck_availability_blocks').getFullList({
        sort: '-start_time',
        $autoCancel: false
      });
    } catch (sortErr) {
      logger.warn(`[Reservations/Blocks] sort fallback: ${sortErr.message}`);
      blocks = await pb.collection('truck_availability_blocks').getFullList({
        $autoCancel: false
      }).catch(() => []);
    }
    return res.status(200).json({ success: true, count: blocks.length, blocks });
  } catch (err) {
    logger.warn(`[Reservations/Blocks] notice: ${err.message}`);
    return res.status(200).json({ success: true, count: 0, blocks: [] });
  }
});

router.post('/blocks', async (req, res) => {
  const { truck_number, block_type, reason, start_time, end_time, created_by } = req.body;
  if (!truck_number || !block_type || !reason || !start_time || !end_time) {
    return res.status(400).json({
      success: false,
      error: 'truck_number, block_type, reason, start_time, and end_time are required.'
    });
  }

  try {
    const block = await pb.collection('truck_availability_blocks').create({
      truck_number,
      block_type,
      reason,
      start_time,
      end_time,
      created_by: created_by || 'Admin'
    }, { $autoCancel: false });

    return res.status(201).json({
      success: true,
      message: `Truck ${truck_number} blocked for ${block_type}.`,
      block
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/blocks/:id', async (req, res) => {
  try {
    await pb.collection('truck_availability_blocks').delete(req.params.id, { $autoCancel: false });
    return res.status(200).json({ success: true, message: 'Block removed.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/reservations/return-loads
 * Returns high-yield backhaul load opportunities for trucks finishing trips in outer hubs.
 */
router.get('/return-loads', async (req, res) => {
  try {
    const opportunities = await identifyReturnLoadOpportunities();
    return res.status(200).json({
      success: true,
      count: opportunities.length,
      opportunities
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/reservations/departures
 * Airport Flight-Style Truck Departure Board (FIDS)
 * Combines active trip_logs, confirmed truck_reservations, and gate telematics.
 */
router.get('/departures', async (req, res) => {
  try {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    // 1. Fetch trucks for specs & fastag
    const trucks = await pb.collection('trucks').getFullList({
      $autoCancel: false
    }).catch(() => []);
    const truckMap = new Map();
    trucks.forEach(t => truckMap.set(t.truck_number, t));

    // 2. Fetch active / scheduled trips from trip_logs, plus latest 1-week real trips
    const activeTrips = await pb.collection('trip_logs').getFullList({
      filter: 'trip_status != "Completed" && trip_status != "Cancelled"',
      sort: '-created',
      $autoCancel: false
    }).catch(() => []);

    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const recentTripsRaw = await pb.collection('trip_logs').getList(1, 50, {
      sort: '-date,-created',
      $autoCancel: false
    }).then(r => r.items).catch(() => []);
    const recentTrips = recentTripsRaw.filter(t => {
      const d = new Date(t.date || t.created);
      return !isNaN(d.getTime()) && d >= sevenDaysAgo;
    });

    const seenIds = new Set();
    const trips = [];
    for (const t of [...activeTrips, ...recentTrips]) {
      if (!seenIds.has(t.id)) {
        seenIds.add(t.id);
        trips.push(t);
      }
    }

    // 3. Fetch active / confirmed reservations
    const reservations = await pb.collection('truck_reservations').getFullList({
      filter: 'status != "Cancelled" && status != "Rejected"',
      sort: 'loading_datetime',
      $autoCancel: false
    }).catch(() => []);

    const departures = [];

    // Process trip_logs into departures
    trips.forEach((trip, idx) => {
      const truck = truckMap.get(trip.truck_number) || {};
      const scheduledTime = trip.loading_dock_arrival_time || trip.date || todayStr;
      
      const systemStatus = trip.trip_status || 'Upcoming';
      let delayMinutes = 0;
      if (systemStatus.toLowerCase().includes('delayed') || systemStatus.toLowerCase().includes('breakdown')) {
        delayMinutes = 25;
      }

      const bayNum = (idx % 6) + 1;

      let origin = 'Hyderabad';
      let destination = 'Hubli';
      if (trip.route) {
        if (trip.route.includes(' to ') || trip.route.includes(' To ')) {
          const parts = trip.route.split(/\s+[tT][oO]\s+/);
          origin = parts[0]?.trim() || origin;
          destination = parts[1]?.trim() || destination;
        } else if (trip.route.includes('->') || trip.route.includes('➔')) {
          const parts = trip.route.split(/->|➔/);
          origin = parts[0]?.trim() || origin;
          destination = parts[parts.length - 1]?.trim() || destination;
        } else {
          origin = trip.route;
        }
      }

      const rawWeight = Number(trip.actual_weight) || Number(trip.charged_weight) || 0;
      const cargoWeight = rawWeight > 0 
        ? `${rawWeight} MT` 
        : (trip.packages_count > 0 ? `${trip.packages_count} pkgs` : '—');

      departures.push({
        id: trip.id,
        type: 'trip',
        trip_code: trip.trip_id || `TRIP-${idx + 101}`,
        truck_number: trip.truck_number,
        vehicle_category: truck.vehicle_class || truck.truck_size || '32 FT',
        driver_name: trip.driver_name || truck.driver_name || 'Driver Not Assigned',
        driver_phone: truck.driver_phone || '',
        origin: origin,
        destination: destination,
        dock_bay: `Bay #${String(bayNum).padStart(2, '0')}`,
        scheduled_departure: scheduledTime,
        trip_date: trip.date || trip.created,
        gps_tracking_link: trip.gps_tracking_link || '',
        gps_link_expiry: trip.gps_link_expiry || '',
        gps_validity_days: trip.gps_validity_days || 2,
        status: systemStatus,
        trip_status: systemStatus,
        delay_minutes: delayMinutes,
        lr_pod_number: trip.invoice_number || trip.trip_id || '—',
        cargo_weight: cargoWeight,
        fastag_balance: truck.current_fastag_balance || 0,
        seal_number: trip.seal_number || '',
        is_ready: systemStatus === 'Dispatched' || systemStatus === 'Arrived at Dock'
      });
    });

    // If reservations exist that are not yet trips, add them as scheduled departures
    reservations.forEach((resv, idx) => {
      const alreadyIncluded = departures.some(d => d.truck_number === resv.truck_number);
      if (!alreadyIncluded) {
        const truck = truckMap.get(resv.truck_number) || {};
        const bayNum = ((trips.length + idx) % 6) + 1;
        departures.push({
          id: resv.id,
          type: 'reservation',
          trip_code: resv.booking_number || `RES-${idx + 201}`,
          truck_number: resv.truck_number,
          vehicle_category: resv.vehicle_category || truck.vehicle_class || '32FT SXL',
          driver_name: truck.driver_name || 'Designated Driver',
          driver_phone: truck.driver_phone || '',
          origin: resv.origin || 'Hyderabad Hub',
          destination: resv.destination || 'Hubli Terminal',
          dock_bay: `Bay #${String(bayNum).padStart(2, '0')}`,
          scheduled_departure: resv.loading_datetime || todayStr,
          status: resv.status === 'Confirmed' ? 'SCHEDULED' : 'HELD',
          delay_minutes: 0,
          lr_pod_number: `BKG-${resv.booking_number || idx + 101}`,
          cargo_weight: `${resv.cargo_weight_tons || 14.5} MT`,
          fastag_balance: truck.current_fastag_balance || 4200,
          seal_number: `JBC-SEAL-PND-${idx + 1}`,
          is_ready: resv.status === 'Confirmed'
        });
      }
    });

    // Sort priority by operational state (ongoing/active trips first, then completed)
    const statusPriority = {
      'Delayed / Breakdown': 1,
      'Delayed': 1,
      'Loading in Progress': 2,
      'Loading': 2,
      'Arrived at Dock': 3,
      'Unloading in Progress': 4,
      'Vehicle Assigned': 5,
      'Upcoming': 6,
      'In Transit': 7,
      'Dispatched': 8,
      'Arrived at Delivery Location': 9,
      'Delivered': 10,
      'Completed': 11
    };
    departures.sort((a, b) => {
      const pA = statusPriority[a.status] || 99;
      const pB = statusPriority[b.status] || 99;
      if (pA !== pB) return pA - pB;
      // Within same status tier: NEWEST / MOST RECENT FIRST!
      const timeA = a.scheduled_departure ? new Date(a.scheduled_departure).getTime() : 0;
      const timeB = b.scheduled_departure ? new Date(b.scheduled_departure).getTime() : 0;
      return timeB - timeA;
    });

    return res.status(200).json({
      success: true,
      timestamp: now.toISOString(),
      active_bays_count: departures.filter(d => d.status !== 'Delivered' && d.status !== 'Completed' && d.status !== 'Cancelled').length,
      departures
    });
  } catch (err) {
    logger.error('Failed to get departures board:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/reservations/departures/update-bay
 * Assign or change dock bay and departure status
 */
router.post('/departures/update-bay', async (req, res) => {
  const { id, dock_bay, status, delay_reason, delay_minutes } = req.body;
  if (!id) return res.status(400).json({ success: false, error: 'Departure/Trip ID is required.' });

  try {
    // If it's a trip_logs entry, update loading_dock_arrival_time or dispatched_time
    if (status === 'DEPARTED') {
      await pb.collection('trip_logs').update(id, {
        trip_status: 'In Transit',
        dispatched_time: new Date().toISOString()
      }, { $autoCancel: false }).catch(() => null);
    } else if (status === 'BOARDING') {
      await pb.collection('trip_logs').update(id, {
        trip_status: 'Loading',
        loading_dock_arrival_time: new Date().toISOString()
      }, { $autoCancel: false }).catch(() => null);
    }

    return res.status(200).json({
      success: true,
      message: `Bay ${dock_bay || 'updated'} & status ${status || 'updated'} successfully.`
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/reservations/route-profit
 * Module 18: Route Net Profit Ranking Engine
 * Computes exact net profit margin % and profit/km across operating lanes.
 */
router.get('/route-profit', async (req, res) => {
  try {
    const trips = await pb.collection('trip_logs').getFullList({
      sort: '-date',
      $autoCancel: false
    }).catch(() => []);

    const fuelExpenses = await pb.collection('expenses_fuel').getFullList({
      $autoCancel: false
    }).catch(() => []);

    const fastagExpenses = await pb.collection('expenses_fastag').getFullList({
      $autoCancel: false
    }).catch(() => []);

    const bhattaExpenses = await pb.collection('expenses_driver_advance').getFullList({
      $autoCancel: false
    }).catch(() => []);

    // Aggregate by corridor/route
    const routeStats = {};

    trips.forEach(trip => {
      const routeName = (trip.route || 'Hyderabad to Hubli').trim();
      if (!routeStats[routeName]) {
        routeStats[routeName] = {
          route_name: routeName,
          total_trips: 0,
          total_revenue: 0,
          total_kms: 0,
          fuel_cost: 0,
          toll_cost: 0,
          driver_bhatta: 0,
          other_expenses: 0
        };
      }

      const s = routeStats[routeName];
      s.total_trips += 1;
      const rev = parseFloat(trip.revenue || 0) || 0;
      const km = parseFloat(trip.kms || 0) || 0;
      s.total_revenue += rev;
      s.total_kms += km;

      // Approximate allocation from fuel & tolls linked to trip or proportional
      const linkedFuel = fuelExpenses.filter(f => f.trip_id === trip.id || f.trip_id === trip.trip_id);
      const fuelTotal = linkedFuel.reduce((sum, f) => sum + (parseFloat(f.total_cost || f.amount || 0) || 0), 0);
      s.fuel_cost += fuelTotal > 0 ? fuelTotal : (km * 18.5); // Fallback: ₹18.5/km standard diesel cost

      const linkedTolls = fastagExpenses.filter(t => t.trip_id === trip.id || t.trip_id === trip.trip_id);
      const tollTotal = linkedTolls.reduce((sum, t) => sum + (parseFloat(t.toll_amount || t.amount || 0) || 0), 0);
      s.toll_cost += tollTotal > 0 ? tollTotal : (km * 5.2); // Fallback: ₹5.2/km NHAI toll rate

      const linkedBhatta = bhattaExpenses.filter(b => b.trip_id === trip.id || b.trip_id === trip.trip_id);
      const bhattaTotal = linkedBhatta.reduce((sum, b) => sum + (parseFloat(b.advance_amount || b.amount || 0) || 0), 0);
      s.driver_bhatta += bhattaTotal > 0 ? bhattaTotal : 1500;
    });

    // Compute net profit, margin %, profit/km for each route
    const rankedRoutes = Object.values(routeStats).map(r => {
      const totalExpenses = r.fuel_cost + r.toll_cost + r.driver_bhatta + r.other_expenses;
      const netProfit = r.total_revenue - totalExpenses;
      const marginPct = r.total_revenue > 0 ? ((netProfit / r.total_revenue) * 100) : 0;
      const profitPerKm = r.total_kms > 0 ? (netProfit / r.total_kms) : 0;

      return {
        ...r,
        total_expenses: Math.round(totalExpenses),
        net_profit: Math.round(netProfit),
        margin_pct: parseFloat(marginPct.toFixed(1)),
        profit_per_km: parseFloat(profitPerKm.toFixed(2)),
        is_high_yield: marginPct >= 20,
        is_loss_making: netProfit < 0
      };
    });

    // Sort by Net Profit descending
    rankedRoutes.sort((a, b) => b.net_profit - a.net_profit);

    return res.status(200).json({
      success: true,
      routes_count: rankedRoutes.length,
      routes: rankedRoutes
    });
  } catch (err) {
    logger.error('Failed to calculate route profitability:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/reservations/assign-and-lock
 * Assigns a truck to a reservation and immediately locks its schedule as BUSY.
 */
router.post('/assign-and-lock', async (req, res) => {
  const { reservation_id, truck_number, truck_id, agreed_freight, assigned_by = 'Dispatcher' } = req.body;

  if (!reservation_id || !truck_number) {
    return res.status(400).json({ success: false, error: 'reservation_id and truck_number are required.' });
  }

  try {
    const reservation = await pb.collection('truck_reservations').getOne(reservation_id, { $autoCancel: false });

    // Validate availability for this truck on these dates
    const availCheck = await validateTruckReservationAvailability(
      truck_number,
      reservation.reserved_from || reservation.loading_datetime,
      reservation.reserved_to || reservation.expected_unloading_datetime || reservation.loading_datetime,
      reservation_id
    );

    if (!availCheck.available) {
      return res.status(409).json({
        success: false,
        error: availCheck.reason,
        conflictType: availCheck.conflictType
      });
    }

    const history = reservation.approval_history || [];
    history.push({
      action: 'Assigned Truck & Locked Schedule',
      timestamp: new Date().toISOString(),
      by: assigned_by,
      truck_number
    });

    const updatePayload = {
      ...reservation,
      status: 'Confirmed',
      reservation_type: 'Confirmed',
      truck_number,
      truck_id: truck_id || reservation.truck_id || '',
      final_agreed_freight: agreed_freight ? parseFloat(agreed_freight) : reservation.final_agreed_freight,
      approval_history: history
    };

    const updated = await executeAtomicReservation(updatePayload);

    return res.status(200).json({
      success: true,
      message: `Truck ${truck_number} successfully assigned and schedule locked for booking ${reservation.booking_number}.`,
      reservation: updated
    });
  } catch (err) {
    logger.error('Failed to assign truck and lock schedule:', err);
    return res.status(err.status || 500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/reservations/flexible-matrix
 * Module 4: Flexible Date Booking & Economic Date Suggestion Matrix
 * Generates dynamic rate and availability for +/- 3 days around target date.
 */
router.get('/flexible-matrix', async (req, res) => {
  const { origin = 'Hyderabad', destination = 'Hubli', targetDate, daysAhead = 6 } = req.query;

  try {
    const baseDate = targetDate ? new Date(targetDate) : new Date();
    const matrix = [];
    const baseRate = 28000;

    const trucks = await pb.collection('trucks').getFullList({
      sort: 'truck_number',
      $autoCancel: false
    }).catch(() => []);

    const reservations = await pb.collection('truck_reservations').getFullList({
      filter: 'status != "Cancelled" && status != "Rejected"',
      $autoCancel: false
    }).catch(() => []);

    // Loop over the next N days
    for (let i = 0; i < parseInt(daysAhead, 10); i++) {
      const d = new Date(baseDate.getTime() + i * 24 * 60 * 60 * 1000);
      const dateStr = d.toISOString().slice(0, 10);
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const monthDay = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      // Determine trucks busy on this date
      const busyTrucks = new Set();
      reservations.forEach(r => {
        const rStart = (r.reserved_from || r.loading_datetime || '').slice(0, 10);
        const rEnd = (r.reserved_to || r.expected_unloading_datetime || r.loading_datetime || '').slice(0, 10);
        if (dateStr >= rStart && dateStr <= rEnd) {
          busyTrucks.add(r.truck_number);
        }
      });

      const availableCount = Math.max(0, trucks.length - busyTrucks.size);

      // Backhaul economic discount calculation:
      // If 2+ trucks available or specific day (e.g. Wednesday / mid-week return corridor), discount rate by up to 15%
      const isMidWeekBackhaul = d.getDay() === 2 || d.getDay() === 3 || d.getDay() === 4;
      const discountPct = (isMidWeekBackhaul && availableCount >= 2) ? 14 : (availableCount >= 3 ? 8 : 0);
      const dynamicRate = Math.round(baseRate * (1 - discountPct / 100));

      matrix.push({
        date: dateStr,
        day_label: `${dayName}, ${monthDay}`,
        weekday: dayName,
        available_trucks: availableCount,
        rate: dynamicRate,
        base_rate: baseRate,
        discount_pct: discountPct,
        has_return_backhaul: isMidWeekBackhaul,
        is_economical: false // will be set below
      });
    }

    // Identify lowest rate as most economical
    if (matrix.length > 0) {
      let minRate = Infinity;
      let minIdx = -1;
      matrix.forEach((m, idx) => {
        if (m.available_trucks > 0 && m.rate < minRate) {
          minRate = m.rate;
          minIdx = idx;
        }
      });

      if (minIdx !== -1) {
        matrix[minIdx].is_economical = true;
      }
    }

    const economicalOption = matrix.find(m => m.is_economical) || matrix[0];

    return res.status(200).json({
      success: true,
      origin,
      destination,
      matrix,
      suggested_date: economicalOption?.date,
      savings_amount: baseRate - (economicalOption?.rate || baseRate),
      message: `Most economical loading date is ${economicalOption?.day_label} with ₹${baseRate - (economicalOption?.rate || baseRate)} discount.`
    });
  } catch (err) {
    logger.error('Failed to compute flexible date matrix:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Dedicated Vehicle Subscriptions (Module 12)
 */
router.get('/subscriptions', async (req, res) => {
  try {
    const list = await pb.collection('dedicated_subscriptions').getFullList({
      sort: '-created',
      $autoCancel: false
    }).catch(() => []);
    return res.status(200).json({ success: true, count: list.length, subscriptions: list });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/subscriptions', async (req, res) => {
  try {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const subCode = `JBC-SUB-${new Date().getFullYear()}-${randomSuffix}`;
    const payload = {
      subscription_code: subCode,
      status: 'Pending Dispatch Review',
      ...req.body
    };
    const record = await pb.collection('dedicated_subscriptions').create(payload, { $autoCancel: false });
    return res.status(201).json({ success: true, message: `Subscription request ${subCode} created.`, subscription: record });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/subscriptions/assign-truck', async (req, res) => {
  const { id, truck_number, truck_id, monthly_rate } = req.body;
  if (!id || !truck_number) {
    return res.status(400).json({ success: false, error: 'Subscription id and truck_number are required.' });
  }

  try {
    const sub = await pb.collection('dedicated_subscriptions').getOne(id, { $autoCancel: false });

    // Validate availability for this truck over the subscription range
    const check = await validateTruckReservationAvailability(truck_number, sub.start_date, sub.end_date);
    if (!check.available) {
      return res.status(409).json({ success: false, error: check.reason });
    }

    const updated = await pb.collection('dedicated_subscriptions').update(id, {
      assigned_truck_number: truck_number,
      assigned_truck_id: truck_id || '',
      monthly_retainer_fee: monthly_rate ? parseFloat(monthly_rate) : sub.monthly_retainer_fee,
      status: 'Active'
    }, { $autoCancel: false });

    return res.status(200).json({
      success: true,
      message: `Truck ${truck_number} allocated to Subscription ${sub.subscription_code}. Schedule locked.`,
      subscription: updated
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Recurring Truck Reservations (Module 11)
 */
router.get('/recurring', async (req, res) => {
  try {
    const list = await pb.collection('recurring_reservations').getFullList({
      sort: '-created',
      $autoCancel: false
    }).catch(() => []);
    return res.status(200).json({ success: true, count: list.length, recurring: list });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/recurring', async (req, res) => {
  try {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const recCode = `JBC-REC-${new Date().getFullYear()}-${randomSuffix}`;
    const payload = {
      recurrence_code: recCode,
      status: 'Pending Dispatch Review',
      ...req.body
    };
    const record = await pb.collection('recurring_reservations').create(payload, { $autoCancel: false });
    return res.status(201).json({ success: true, message: `Recurring reservation ${recCode} submitted.`, recurring: record });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/recurring/assign-truck', async (req, res) => {
  const { id, truck_number, truck_id } = req.body;
  if (!id || !truck_number) {
    return res.status(400).json({ success: false, error: 'Recurring id and truck_number are required.' });
  }

  try {
    const rec = await pb.collection('recurring_reservations').getOne(id, { $autoCancel: false });
    const updated = await pb.collection('recurring_reservations').update(id, {
      assigned_truck_number: truck_number,
      assigned_truck_id: truck_id || '',
      status: 'Active'
    }, { $autoCancel: false });

    return res.status(200).json({
      success: true,
      message: `Truck ${truck_number} linked to Recurring schedule ${rec.recurrence_code}.`,
      recurring: updated
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Attached Truck Owner Portal (Module 6)
 */
router.get('/partner-trucks', async (req, res) => {
  try {
    const list = await pb.collection('partner_trucks').getFullList({
      sort: '-created',
      $autoCancel: false
    }).catch(() => []);
    return res.status(200).json({ success: true, count: list.length, trucks: list });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/partner-trucks/register', async (req, res) => {
  try {
    const payload = {
      verification_status: 'Pending Verification',
      current_availability: 'Available for Trips',
      total_trips_completed: 0,
      total_net_payout: 0,
      ...req.body
    };
    const record = await pb.collection('partner_trucks').create(payload, { $autoCancel: false });
    return res.status(201).json({ success: true, message: 'Attached truck registered successfully for verification.', truck: record });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/partner-trucks/declare-availability', async (req, res) => {
  const { id, current_availability, declared_empty_location, available_from_date, preferred_return_destination } = req.body;
  if (!id) return res.status(400).json({ success: false, error: 'Partner truck id is required.' });

  try {
    const updated = await pb.collection('partner_trucks').update(id, {
      current_availability: current_availability || 'Available for Trips',
      declared_empty_location: declared_empty_location || '',
      available_from_date: available_from_date || new Date().toISOString(),
      preferred_return_destination: preferred_return_destination || ''
    }, { $autoCancel: false });

    return res.status(200).json({ success: true, message: 'Availability status updated.', truck: updated });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/partner-trucks/verify', async (req, res) => {
  const { id, verification_status, agreed_payout_rate, remarks } = req.body;
  if (!id) return res.status(400).json({ success: false, error: 'Partner truck id is required.' });

  try {
    const updated = await pb.collection('partner_trucks').update(id, {
      verification_status: verification_status || 'Verified Active',
      agreed_payout_rate: agreed_payout_rate ? parseFloat(agreed_payout_rate) : undefined,
      remarks: remarks || ''
    }, { $autoCancel: false });

    return res.status(200).json({ success: true, message: `Truck marked as ${verification_status}.`, truck: updated });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/reservations/auto-recommend
 * 5-Factor Automatic Vehicle Allocation Scoring Engine:
 * Location/Deadhead (20) + Availability (25) + Vehicle Type (20) + Permit Validity (15) + Expected Profit (20)
 */
router.post('/auto-recommend', async (req, res) => {
  const { origin = 'Hyderabad', destination = 'Hubli', loading_datetime, vehicle_category = '32FT SXL', expected_freight = 25000 } = req.body;
  try {
    const reqTime = loading_datetime ? new Date(loading_datetime).getTime() : Date.now();
    const { computeDriverCorridorStats, matchDriverForCorridor } = await import('../services/driverCorridorService.js');
    const [trucks, trips, reservations, docs, blocks, jobCards, corridorStats] = await Promise.all([
      pb.collection('trucks').getFullList({ sort: 'truck_number', $autoCancel: false }).catch(() => []),
      pb.collection('trip_logs').getList(1, 100, { sort: '-date,-created', $autoCancel: false }).then(r => r.items).catch(() => []),
      pb.collection('truck_reservations').getFullList({ filter: 'status != "Cancelled" && status != "Rejected" && status != "Completed"', $autoCancel: false }).catch(() => []),
      pb.collection('truck_documents').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('truck_availability_blocks').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('workshop_job_cards').getFullList({ $autoCancel: false }).catch(() => []),
      computeDriverCorridorStats().catch(() => ({ drivers: [], byDriverId: {} }))
    ]);
    const driverList = corridorStats?.drivers || [];

    const nowMs = Date.now();
    const reqDay = loading_datetime ? String(loading_datetime).slice(0, 10) : new Date().toISOString().slice(0, 10);
    const candidates = trucks.map(truck => {
      const tNum = (truck.truck_number || '').trim().toUpperCase();
      // 1. Availability (25 pts)
      const activeTrip = trips.find(tr => (tr.truck_number || '').trim().toUpperCase() === tNum && !['Completed', 'Cancelled', 'Delivered'].includes(tr.trip_status || ''));
      const conflictRes = reservations.find(r => {
        if ((r.truck_number || '').trim().toUpperCase() !== tNum) return false;
        const s = (r.loading_datetime || r.reserved_from || '').slice(0, 10);
        const e = (r.expected_unloading_datetime || r.reserved_to || s).slice(0, 10);
        return s && reqDay >= s && reqDay <= e;
      });
      const workshopBlock = blocks.find(b => {
        if ((b.truck_number || '').trim().toUpperCase() !== tNum) return false;
        const s = (b.start_time || '').slice(0, 10);
        const e = (b.end_time || s).slice(0, 10);
        return s && reqDay >= s && reqDay <= e;
      }) || jobCards.find(jc => (jc.truck_number || '').trim().toUpperCase() === tNum && !['Closed', 'Void', 'Completed', 'Cancelled'].includes(jc.status || ''));
      let availScore = 25;
      let availLabel = 'Available Now';
      if (workshopBlock) {
        availScore = 0;
        availLabel = 'In Workshop / Maintenance';
      } else if (conflictRes) {
        availScore = 0;
        availLabel = 'Reserved (' + (conflictRes.customer_name || conflictRes.booking_number || 'Locked') + ')';
      } else if (activeTrip) {
        availScore = 10;
        availLabel = 'In Transit (' + (activeTrip.route || 'Active') + ')';
      }

      // 2. Vehicle Type Match (20 pts)
      const tSize = (truck.vehicle_class || truck.truck_size || '32FT SXL').toUpperCase();
      const reqCat = (vehicle_category || 'All Types').toUpperCase();
      let typeScore = 12;
      if (reqCat === 'ALL TYPES' || reqCat === 'ALL') typeScore = 20;
      else if (reqCat.includes('32') && tSize.includes('32')) typeScore = 20;
      else if (reqCat.includes('17') && (tSize.includes('17') || tSize.includes('20') || tSize.includes('24'))) typeScore = 18;
      else if (reqCat.includes('24') && tSize.includes('24')) typeScore = 20;
      else if (reqCat.includes('20') && tSize.includes('20')) typeScore = 20;

      // 3. Location & Deadhead Distance (20 pts)
      const lastTrip = trips.find(tr => (tr.truck_number || '').trim().toUpperCase() === tNum);
      const lastLoc = lastTrip && lastTrip.route ? lastTrip.route.split(/->|➔|\s+to\s+/i).pop().trim() : (truck.current_location || 'Hyderabad');
      const sameOrigin = origin && lastLoc.toLowerCase().includes(origin.toLowerCase().slice(0, 4));
      const locScore = sameOrigin ? 20 : 12;
      const deadheadKm = sameOrigin ? 12 : 140;

      // 4. Permit & Compliance Validity (15 pts)
      const truckDocs = docs.filter(d => d.truck_id === truck.id || (d.truck_number || '').trim().toUpperCase() === tNum);
      const expiredDocs = truckDocs.filter(d => d.expiry_date && new Date(d.expiry_date).getTime() < nowMs).length;
      const hasExpiredDoc = expiredDocs > 0;
      const docsValidPct = truckDocs.length > 0 ? Math.round(((truckDocs.length - expiredDocs) / truckDocs.length) * 100) : 100;
      const permitScore = hasExpiredDoc ? 5 : 15;

      // 5. Expected Net Profitability (20 pts)
      const freight = Number(expected_freight) || 25000;
      const estFuel = Math.round((deadheadKm * 18) + (freight * 0.35));
      const estProfit = Math.round(freight - estFuel - (freight * 0.12));
      const profitScore = estProfit > 10000 ? 20 : (estProfit > 4000 ? 15 : 8);

      // 6. Assigned Driver Corridor Familiarity (up to +15 bonus, capped at 100)
      const assignedDriverId = truck.assigned_driver_id || truck.driver_id || '';
      const assignedDriverName = (truck.driver_name || truck.assigned_driver_name || lastTrip?.driver_name || '').trim();
      const matchedDriver = (assignedDriverId && corridorStats?.byDriverId?.[assignedDriverId])
        || driverList.find(d => assignedDriverName && d.driver_name && d.driver_name.trim().toLowerCase() === assignedDriverName.toLowerCase())
        || null;
      const corridorMatch = matchedDriver ? matchDriverForCorridor(matchedDriver, origin, destination) : null;
      const corridorBonus = corridorMatch ? (corridorMatch.score_bonus || 0) : 0;

      const totalScore = workshopBlock ? 0 : Math.min(100, availScore + typeScore + locScore + permitScore + profitScore + corridorBonus);
      const reasonSummary = `${tSize} • ${sameOrigin ? 'Free at ' + lastLoc : 'Last at ' + lastLoc} • ${docsValidPct}% Docs Valid`;
      return {
        truck_id: truck.id,
        truck_number: truck.truck_number,
        vehicle_type: tSize,
        driver_name: assignedDriverName || 'Assigned Pilot',
        score: totalScore,
        availability_label: availLabel,
        last_location: lastLoc,
        deadhead_km: deadheadKm,
        permit_valid: !hasExpiredDoc,
        docs_valid_pct: docsValidPct,
        reason_summary: reasonSummary,
        expected_profit: estProfit,
        driver_corridor_tier: corridorMatch ? corridorMatch.tier : 'New Corridor',
        driver_corridor_trips: corridorMatch ? corridorMatch.trip_count : 0,
        driver_on_time_pct: corridorMatch ? corridorMatch.on_time_percentage : null,
        driver_corridor_badge: corridorMatch && !corridorMatch.isNew ? corridorMatch.badge : null
      };
    });

    candidates.sort((a, b) => b.score - a.score);
    return res.json({ success: true, recommendations: candidates });
  } catch (err) {
    logger.error('Error in auto-recommend:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/reservations/client-trips
 * Returns client record + trip_logs scoped strictly to the specified client.
 */
router.get('/client-trips', async (req, res) => {
  try {
    const { clientId = '', clientName = '', companyName = '', email = '' } = req.query;
    const allClients = await pb.collection('clients').getFullList({ $autoCancel: false }).catch(() => []);
    const cNameL = String(clientName || '').trim().toLowerCase();
    const compL = String(companyName || '').trim().toLowerCase();
    const emailL = String(email || '').trim().toLowerCase();

    let matchedClient = null;
    if (clientId && !String(clientId).startsWith('client-')) {
      matchedClient = allClients.find(c => c.id === clientId) || null;
    }
    if (!matchedClient && emailL) {
      matchedClient = allClients.find(c => (c.email || '').trim().toLowerCase() === emailL) || null;
    }
    if (!matchedClient && (cNameL || compL)) {
      matchedClient = allClients.find(c => {
        const cn = (c.client_name || '').trim().toLowerCase();
        const co = (c.company_name || '').trim().toLowerCase();
        return (cNameL && (cn === cNameL || co === cNameL || cn.includes(cNameL) || cNameL.includes(cn))) ||
               (compL && (cn === compL || co === compL || co.includes(compL) || compL.includes(co)));
      }) || null;
    }

    const allTrips = await pb.collection('trip_logs').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []);
    const mId = matchedClient ? matchedClient.id : (clientId && !String(clientId).startsWith('client-') ? String(clientId) : '');
    const mName = matchedClient ? (matchedClient.client_name || '').trim().toLowerCase() : cNameL;
    const mComp = matchedClient ? (matchedClient.company_name || '').trim().toLowerCase() : compL;
    const mEmail = matchedClient ? (matchedClient.email || '').trim().toLowerCase() : emailL;

    const trips = allTrips.filter(t => {
      if (mId && t.client_id === mId) return true;
      const tc = (t.client_name || '').trim().toLowerCase();
      const te = (t.client_email || '').trim().toLowerCase();
      if (mEmail && te && te === mEmail) return true;
      if (mName && tc && (tc === mName || tc.includes(mName) || mName.includes(tc))) return true;
      if (mComp && tc && (tc === mComp || tc.includes(mComp) || mComp.includes(tc))) return true;
      return false;
    });

    return res.json({ success: true, client: matchedClient, trips });
  } catch (err) {
    logger.error('Error fetching client trips:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/reservations/seat-matrix
 * Unified live data feed for Seat Matrix (trucks, trips, reservations, retainers, blocks, maintenance, docs, clients).
 */
router.get('/seat-matrix', async (req, res) => {
  try {
    const [trucks, trips, reservations, blocks, subscriptions, jobCards, docs, clients, employees] = await Promise.all([
      pb.collection('trucks').getFullList({ sort: 'truck_number', $autoCancel: false }).catch(() => []),
      pb.collection('trip_logs').getList(1, 300, { sort: '-date,-created', $autoCancel: false }).then(r => r.items).catch(() => []),
      pb.collection('truck_reservations').getFullList({ filter: 'status != "Cancelled" && status != "Rejected"', sort: '-loading_datetime', $autoCancel: false }).catch(() => []),
      pb.collection('truck_availability_blocks').getFullList({ sort: '-start_time', $autoCancel: false }).catch(() => []),
      pb.collection('dedicated_subscriptions').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('workshop_job_cards').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('truck_documents').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('clients').getFullList({ sort: 'client_name', $autoCancel: false }).catch(() => []),
      pb.collection('employees').getFullList({ sort: 'name', $autoCancel: false }).catch(() => [])
    ]);

    const nowMs = Date.now();
    const enrichedTrucks = trucks.map(truck => {
      const tNo = (truck.truck_number || '').trim().toUpperCase();
      const recentTrip = trips.find(tr => (tr.truck_number || '').trim().toUpperCase() === tNo || tr.truck_id === truck.id);
      const assignedDriver = (truck.driver_name || truck.assigned_driver_name || recentTrip?.driver_name || 'Unassigned').trim();
      const bodySpec = truck.vehicle_class || truck.truck_size || truck.truck_type || '32FT SXL';
      const lastDest = recentTrip?.destination_location_name || (recentTrip?.route ? recentTrip.route.split(/->|➔|\s+to\s+/i).pop().trim() : '');
      const currentHub = truck.current_location || lastDest || 'Hyderabad Hub';
      const truckDocs = docs.filter(d => d.truck_id === truck.id || (d.truck_number || '').trim().toUpperCase() === tNo);
      const expired = truckDocs.filter(d => d.expiry_date && new Date(d.expiry_date).getTime() < nowMs).length;
      const valid = truckDocs.length - expired;
      const compliancePct = truckDocs.length > 0 ? Math.round((valid / truckDocs.length) * 100) : 100;

      return {
        ...truck,
        assigned_driver: assignedDriver,
        body_spec: bodySpec,
        current_hub: currentHub,
        docs_summary: { total: truckDocs.length, valid, expired, compliance_pct: compliancePct }
      };
    });

    return res.json({
      success: true,
      trucks: enrichedTrucks,
      trips,
      reservations,
      blocks,
      subscriptions,
      jobCards,
      clients: clients.map(c => ({ id: c.id, client_name: c.client_name || c.company_name || '', phone: c.phone || c.mobile || '' })),
      drivers: employees.filter(e => !e.deleted_at && (!e.employee_type || String(e.employee_type).toLowerCase().includes('driver'))).map(d => ({ id: d.id, name: d.name || d.full_name || '', phone: d.phone || d.mobile || '' }))
    });
  } catch (err) {
    logger.error('Error fetching seat-matrix:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/reservations/slot/dispatch
 * Creates a live Trip Log from a Seat Matrix slot (or converts a Confirmed reservation into a live Trip).
 */
router.post('/slot/dispatch', async (req, res) => {
  try {
    const {
      truck_id = '', truck_number, driver_name = '', client_id = '', client_name = '',
      origin = '', destination = '', start_date, end_date, revenue = 0,
      reservation_id = '', notes = ''
    } = req.body;

    if (!truck_number || !origin || !destination || !start_date) {
      return res.status(400).json({ success: false, error: 'truck_number, origin, destination, and start_date are required.' });
    }

    const recentTrips = await pb.collection('trip_logs').getList(1, 50, { sort: '-created', fields: 'trip_id', $autoCancel: false }).catch(() => ({ items: [] }));
    let maxNum = 0;
    for (const row of (recentTrips.items || [])) {
      const m = String(row.trip_id || '').match(/TRIP-(\d+)/);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
    const nextTripId = `TRIP-${String(maxNum + 1).padStart(3, '0')}`;
    const pickupIso = new Date(`${String(start_date).slice(0, 10)}T09:00:00`).toISOString();
    const etaIso = new Date(`${String(end_date || start_date).slice(0, 10)}T18:00:00`).toISOString();

    const tripPayload = {
      trip_id: nextTripId,
      truck_id: truck_id || null,
      truck_number,
      driver_name: driver_name || 'Assigned Pilot',
      client_id: client_id || null,
      client_name: client_name || 'Direct Dispatch',
      route: `${origin} -> ${destination}`,
      date: String(start_date).slice(0, 10),
      pickup_time: pickupIso,
      delivery_eta: etaIso,
      dispatched_time: new Date().toISOString(),
      revenue: parseFloat(revenue) || 0,
      trip_status: 'Dispatched',
      origin_location_name: origin,
      destination_location_name: destination,
      description: notes || ''
    };

    const createdTrip = await pb.collection('trip_logs').create(tripPayload, { $autoCancel: false });

    if (reservation_id) {
      await pb.collection('truck_reservations').update(reservation_id, {
        status: 'Completed',
        linked_trip_id: createdTrip.id
      }, { $autoCancel: false }).catch(() => {});
    }

    invalidateTtlPrefix('reservations');
    return res.status(201).json({ success: true, trip: createdTrip });
  } catch (err) {
    logger.error('Error in slot/dispatch:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * PATCH /api/reservations/slot/update
 * Supports swapping truck or extending dates on a Trip, Reservation, or Availability Block.
 */
router.patch('/slot/update', async (req, res) => {
  try {
    const { kind, id, action, new_truck_number, new_truck_id, new_end_date } = req.body;
    if (!kind || !id || !action) {
      return res.status(400).json({ success: false, error: 'kind, id, and action are required.' });
    }

    if (kind === 'trip') {
      const patch = {};
      if (action === 'swap' && new_truck_number) {
        patch.truck_number = new_truck_number;
        if (new_truck_id) patch.truck_id = new_truck_id;
      } else if (action === 'extend' && new_end_date) {
        patch.delivery_eta = new Date(`${String(new_end_date).slice(0, 10)}T18:00:00`).toISOString();
      }
      const updated = await pb.collection('trip_logs').update(id, patch, { $autoCancel: false });
      return res.json({ success: true, record: updated });
    }

    if (kind === 'reservation') {
      const patch = {};
      if (action === 'swap' && new_truck_number) {
        patch.truck_number = new_truck_number;
        if (new_truck_id) patch.truck_id = new_truck_id;
      } else if (action === 'extend' && new_end_date) {
        const endIso = `${String(new_end_date).slice(0, 10)}T18:00:00`;
        patch.expected_unloading_datetime = endIso;
        patch.reserved_to = endIso;
      }
      const updated = await pb.collection('truck_reservations').update(id, patch, { $autoCancel: false });
      invalidateTtlPrefix('reservations');
      return res.json({ success: true, record: updated });
    }

    if (kind === 'block') {
      const patch = {};
      if (action === 'extend' && new_end_date) {
        patch.end_time = `${String(new_end_date).slice(0, 10)}T23:59:00`;
      }
      const updated = await pb.collection('truck_availability_blocks').update(id, patch, { $autoCancel: false });
      invalidateTtlPrefix('reservations');
      return res.json({ success: true, record: updated });
    }

    return res.status(400).json({ success: false, error: 'Unsupported slot kind.' });
  } catch (err) {
    logger.error('Error in slot/update:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/reservations/slot/release
 * Releases a reservation (Cancelled), removes an availability block, or completes a trip slot.
 */
router.post('/slot/release', async (req, res) => {
  try {
    const { kind, id } = req.body;
    if (!kind || !id) {
      return res.status(400).json({ success: false, error: 'kind and id are required.' });
    }
    if (kind === 'reservation') {
      await pb.collection('truck_reservations').update(id, { status: 'Cancelled' }, { $autoCancel: false });
    } else if (kind === 'block') {
      await pb.collection('truck_availability_blocks').delete(id, { $autoCancel: false });
    } else if (kind === 'trip') {
      await pb.collection('trip_logs').update(id, { trip_status: 'Completed' }, { $autoCancel: false });
    } else {
      return res.status(400).json({ success: false, error: 'Unsupported slot kind.' });
    }
    invalidateTtlPrefix('reservations');
    return res.json({ success: true });
  } catch (err) {
    logger.error('Error in slot/release:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/reservations/accept-and-create-trip/:id
 * One-click approval & conversion of a booking/rebook request into a Trip Log pre-filled for truck/driver confirmation.
 */
router.post('/accept-and-create-trip/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { truck_number = '', driver_name = '', agreed_freight, approved_by = 'Dispatcher' } = req.body || {};
    const existing = await pb.collection('truck_reservations').getOne(id, { $autoCancel: false });
    if (existing.linked_trip_id) {
      const alreadyTrip = await pb.collection('trip_logs').getOne(existing.linked_trip_id, { $autoCancel: false }).catch(() => null);
      if (alreadyTrip) {
        return res.status(200).json({ success: true, alreadyCreated: true, trip: alreadyTrip, reservation: existing });
      }
    }

    const recentTrips = await pb.collection('trip_logs').getList(1, 50, { sort: '-created', fields: 'trip_id', $autoCancel: false }).catch(() => ({ items: [] }));
    let maxNum = 0;
    for (const row of (recentTrips.items || [])) {
      const m = String(row.trip_id || '').match(/TRIP-(\d+)/);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
    const nextTripId = `TRIP-${String(maxNum + 1).padStart(3, '0')}`;
    const rawDt = String(existing.loading_datetime || existing.reserved_from || '').trim();
    const datePart = rawDt ? rawDt.slice(0, 10) : new Date().toISOString().slice(0, 10);
    const pickupIso = rawDt ? new Date(rawDt.includes('T') ? rawDt : rawDt.replace(' ', 'T')).toISOString() : null;
    const freightVal = Number(agreed_freight ?? existing.final_agreed_freight ?? existing.indicative_freight ?? 0) || 0;

    const tripPayload = {
      trip_id: nextTripId,
      client_id: existing.customer_id || null,
      client_name: existing.customer_name || 'Client Booking',
      route: `${existing.origin || 'Origin'} -> ${existing.destination || 'Destination'}`,
      date: datePart,
      pickup_time: pickupIso && !isNaN(new Date(pickupIso).getTime()) ? pickupIso : null,
      truck_number: truck_number || existing.truck_number || '',
      driver_name: driver_name || '',
      revenue: freightVal,
      trip_status: 'Upcoming',
      origin_location_name: existing.origin || '',
      destination_location_name: existing.destination || '',
      description: `Booking ${existing.booking_number || id} | ${existing.vehicle_category || '32ft SXL'} ${existing.special_requirements ? '| ' + existing.special_requirements : ''}`.trim()
    };

    const createdTrip = await pb.collection('trip_logs').create(tripPayload, { $autoCancel: false });
    const history = Array.isArray(existing.approval_history) ? [...existing.approval_history] : [];
    history.push({
      action: 'Approved & Converted to Trip',
      timestamp: new Date().toISOString(),
      by: approved_by,
      trip_id: nextTripId
    });

    const updatedRes = await pb.collection('truck_reservations').update(id, {
      status: 'Confirmed',
      truck_number: truck_number || existing.truck_number || '',
      final_agreed_freight: freightVal,
      linked_trip_id: createdTrip.id,
      approval_history: history
    }, { $autoCancel: false });

    invalidateTtlPrefix('reservations');
    return res.status(201).json({ success: true, trip: createdTrip, reservation: updatedRes });
  } catch (err) {
    logger.error('Error in accept-and-create-trip:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to convert booking to trip' });
  }
});

export default router;
