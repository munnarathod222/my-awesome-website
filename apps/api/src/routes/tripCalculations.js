import express from 'express';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const router = express.Router();

/**
 * POST /api/trip-calculations/save
 * Save simulated trip calculation.
 */
router.post('/save', async (req, res) => {
  const calculationData = { ...req.body };

  // Parse numeric fields to prevent database schema validation failures
  const numericFields = [
    'distance', 'fuel_price', 'mileage', 'tolls', 'driver_expenses',
    'tyre_depreciation_rate', 'tyre_expense', 'fuel_cost', 'vehicle_emi',
    'insurance', 'quarterly_tax', 'freight_revenue', 'total_expenses',
    'net_profit', 'profit_margin', 'tds_rate', 'tds_amount'
  ];

  numericFields.forEach(field => {
    if (calculationData[field] !== undefined) {
      calculationData[field] = Number(calculationData[field]) || 0;
    }
  });

  try {
    // If request has auth context, associate with user_id
    if (req.auth && req.auth.id) {
      calculationData.user_id = req.auth.id;
    }

    const newCalculation = await pb.collection('trip_calculations').create(calculationData);
    logger.info(`Trip calculation saved:`, newCalculation.id);

    return res.status(201).json({
      success: true,
      message: 'Trip calculation saved successfully',
      calculation: newCalculation
    });
  } catch (err) {
    logger.error('Error saving trip calculation:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to save trip calculation',
      details: err.data
    });
  }
});

/**
 * GET /api/trip-calculations/list
 * Retrieve all saved trip calculations.
 */
router.get('/list', async (req, res) => {
  try {
    const list = await pb.collection('trip_calculations').getFullList({
      sort: '-created',
      $autoCancel: false
    });
    return res.status(200).json({
      success: true,
      calculations: list
    });
  } catch (err) {
    logger.error('Error fetching trip calculations:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to retrieve calculations'
    });
  }
});

/**
 * DELETE /api/trip-calculations/:id
 * Delete a saved calculation.
 */
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pb.collection('trip_calculations').delete(id, { $autoCancel: false });
    return res.status(200).json({
      success: true,
      message: 'Trip calculation deleted successfully'
    });
  } catch (err) {
    logger.error('Error deleting trip calculation:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to delete calculation'
    });
  }
});

/**
 * GET /api/trip-calculations/fleet-presets
 * Aggregates live trucks with Fuel Tracker mileage, EMI Calculator loans,
 * Employees driver salaries, and Vehicle Docs insurance/road tax.
 */
router.get('/fleet-presets', async (req, res) => {
  try {
    const [trucksRes, fuelRes, loansRes, empRes, docsRes] = await Promise.allSettled([
      pb.collection('trucks').getFullList({ sort: 'truck_number', $autoCancel: false }),
      pb.collection('fuel_tracker').getFullList({ sort: '-created', $autoCancel: false }),
      pb.collection('loan_profiles').getFullList({ $autoCancel: false }),
      pb.collection('employees').getFullList({ $autoCancel: false }),
      pb.collection('truck_documents').getFullList({ $autoCancel: false }),
    ]);

    const trucks = trucksRes.status === 'fulfilled' ? trucksRes.value : [];
    const fuelLogs = fuelRes.status === 'fulfilled' ? fuelRes.value : [];
    const loans = loansRes.status === 'fulfilled' ? loansRes.value : [];
    const employees = empRes.status === 'fulfilled' ? empRes.value : [];
    const docs = docsRes.status === 'fulfilled' ? docsRes.value : [];

    const norm = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

    const presets = trucks.map((t) => {
      const tNorm = norm(t.truck_number);

      // Historical average mileage from Fuel Tracker
      const truckFuel = fuelLogs.filter((f) => f.truck_id === t.id || norm(f.truck_number || f.vehicle_number) === tNorm);
      const kmplSamples = truckFuel
        .map((f) => Number(f.mileage || f.kmpl || f.actual_mileage || 0))
        .filter((v) => v >= 1 && v <= 18);
      const avgMileage = kmplSamples.length > 0
        ? Math.round((kmplSamples.reduce((a, b) => a + b, 0) / kmplSamples.length) * 10) / 10
        : Number(t.avg_mileage || t.expected_mileage || t.mileage || 4.5);

      // Monthly EMI from EMI Calculator (loan_profiles)
      const truckLoans = loans.filter((l) => {
        const active = !l.status || String(l.status).toLowerCase() !== 'closed';
        return active && (l.truck_id === t.id || norm(l.truck_number || l.vehicle_number || l.asset_name) === tNorm);
      });
      const emiFromLoans = truckLoans.reduce((sum, l) => sum + Number(l.monthly_emi || l.emi_amount || l.emi || 0), 0);
      const monthlyEmi = emiFromLoans > 0 ? Math.round(emiFromLoans) : Number(t.monthly_emi || t.emi_amount || t.emi || 22000);

      // Assigned Driver Salary from Employees
      const driver = employees.find((e) =>
        e.id === t.driver_id ||
        e.id === t.assigned_driver_id ||
        norm(e.assigned_truck || e.truck_number || e.vehicle_number) === tNorm
      );
      const driverSalary = Number(driver?.monthly_salary || driver?.salary || driver?.base_salary || t.driver_salary || t.monthly_salary || 18000);

      // Insurance & Road Tax from Vehicle Docs (truck_documents)
      const truckDocs = docs.filter((d) => d.truck_id === t.id || norm(d.truck_number || d.vehicle_number) === tNorm);
      const insDoc = truckDocs.find((d) => /insur/i.test(String(d.document_type || d.doc_type || d.title || '')));
      const taxDoc = truckDocs.find((d) => /tax|permit/i.test(String(d.document_type || d.doc_type || d.title || '')));
      const annualInsurance = Number(insDoc?.amount || insDoc?.premium || t.insurance_amount || t.annual_insurance || t.insurance || 36000);
      const quarterlyTax = Number(taxDoc?.amount || t.quarterly_tax || t.road_tax || 9000);

      // Payload capacity in Tons
      const rawCap = String(t.capacity_tons || t.payload_tons || t.tonnage || t.capacity || '');
      const parsedCap = parseFloat(rawCap.replace(/[^0-9.]/g, ''));
      const payloadTons = Number.isFinite(parsedCap) && parsedCap > 0
        ? (parsedCap > 100 ? Math.round((parsedCap / 1000) * 10) / 10 : parsedCap)
        : 9;

      // Axle multiplier for Google Routes toll estimation
      const typeStr = `${t.truck_type || ''} ${t.truck_name || ''} ${t.axle_type || ''}`.toLowerCase();
      let axleMultiplier = 2.2;
      if (/7\+|oversized/.test(typeStr)) axleMultiplier = 4.2;
      else if (/mxl|multi|4-6|40\s*ft|trailer/.test(typeStr)) axleMultiplier = 3.5;
      else if (/3\s*axle|10\s*tyre|12\s*tyre/.test(typeStr)) axleMultiplier = 2.8;

      return {
        id: t.id,
        truck_number: t.truck_number,
        truck_name: t.truck_name || t.truck_type || '',
        payload_tons: payloadTons,
        axle_multiplier: axleMultiplier,
        avg_mileage_kmpl: avgMileage,
        fuel_samples: kmplSamples.length,
        monthly_emi: monthlyEmi,
        driver_salary: driverSalary,
        driver_name: driver?.name || driver?.full_name || '',
        annual_insurance: annualInsurance,
        quarterly_tax: quarterlyTax,
      };
    });

    return res.json({ success: true, presets });
  } catch (err) {
    logger.error('Error building fleet presets:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to load fleet presets' });
  }
});

/**
 * GET /api/trip-calculations/corridor-benchmark?origin=...&destination=...
 * Returns historical completed trip averages for matching Origin -> Destination corridor.
 */
router.get('/corridor-benchmark', async (req, res) => {
  try {
    const rawOrigin = String(req.query.origin || '').trim().toLowerCase();
    const rawDest = String(req.query.destination || '').trim().toLowerCase();
    if (!rawOrigin || !rawDest) {
      return res.json({ success: true, count: 0, avgFreight: 0, avgCost: 0, avgDistanceKm: 0 });
    }
    const cityToken = (s) => s.split(',')[0].replace(/[^a-z0-9\s]/g, '').trim();
    const oTok = cityToken(rawOrigin);
    const dTok = cityToken(rawDest);

    const allTrips = await pb.collection('trip_logs').getFullList({ sort: '-created', $autoCancel: false });
    const matched = allTrips.filter((t) => {
      const to = String(t.origin || t.from_location || '').toLowerCase();
      const td = String(t.destination || t.to_location || '').toLowerCase();
      const rn = String(t.route_name || '').toLowerCase();
      const hitDirect = to.includes(oTok) && td.includes(dTok);
      const hitRoute = rn.includes(oTok) && rn.includes(dTok);
      const freight = Number(t.freight_amount || t.freight_revenue || t.total_freight || t.billing_amount || 0);
      return (hitDirect || hitRoute) && freight > 0;
    });

    if (matched.length === 0) {
      return res.json({ success: true, count: 0, avgFreight: 0, avgCost: 0, avgDistanceKm: 0 });
    }

    const totalFreight = matched.reduce((s, t) => s + Number(t.freight_amount || t.freight_revenue || t.total_freight || t.billing_amount || 0), 0);
    const totalCost = matched.reduce((s, t) => s + Number(t.total_expenses || t.total_cost || t.expenses || t.diesel_cost || 0), 0);
    const totalDist = matched.reduce((s, t) => s + Number(t.actual_distance_km || t.distance_km || t.route_distance_km || 0), 0);

    return res.json({
      success: true,
      count: matched.length,
      avgFreight: Math.round(totalFreight / matched.length),
      avgCost: Math.round(totalCost / matched.length),
      avgDistanceKm: Math.round(totalDist / matched.length),
    });
  } catch (err) {
    logger.error('Error computing corridor benchmark:', err);
    return res.json({ success: true, count: 0, avgFreight: 0, avgCost: 0, avgDistanceKm: 0 });
  }
});

export default router;
