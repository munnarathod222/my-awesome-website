/**
 * fleetCustody.js
 * ─────────────────────────────────────────────────────────────────────────────
 * API routes for Digital Key Register (79), Fuel Card Register (80),
 * Vehicle Accident Register (82), Vehicle Cleaning Register (84),
 * and Cryptographic Driver ID QR Minting/Revocation (77).
 */

import express from 'express';
import logger from '../utils/logger.js';
import {
  requireVerifiedWorkforceAuth,
  requireWorkforceRoles,
  DISPATCH_ROLES,
  FINANCE_ROLES,
  ADMIN_ROLES,
} from '../middleware/workforceAuth.js';
import {
  listVehicleKeys,
  registerVehicleKey,
  transitionVehicleKey,
  listFuelCards,
  createFuelCard,
  updateFuelCard,
  recordFuelCardTransaction,
  listVehicleAccidents,
  createVehicleAccident,
  updateVehicleAccident,
  listCleaningRegister,
  recordVehicleCleaning,
  updateCleaningScheduleConfig,
} from '../services/fleetCustodyService.js';
import {
  mintDriverQrPayload,
  rotateOrRevokeDriverQr,
  verifyDriverPublic,
} from '../services/driverQrService.js';

const router = express.Router();
const OPS_AND_FIN = Array.from(new Set([...DISPATCH_ROLES, ...FINANCE_ROLES]));

function handleErr(res, err) {
  const status = err.status || 500;
  if (status >= 500) logger.error(`[FleetCustodyAPI] ${err.code || 'ERROR'}: ${err.message}`);
  return res.status(status).json({
    success: false,
    code: err.code || 'FLEET_CUSTODY_ERROR',
    error: err.message,
  });
}

// ── Public Rate-Limited Driver QR Verification Route (77) ─────────────────────
router.get('/public/verify-driver/:identifier', async (req, res) => {
  try {
    const result = await verifyDriverPublic(req.params.identifier, {
      sig: req.query.sig || '',
      version: req.query.v || '',
    });
    res.json({ success: true, ...result });
  } catch (err) { handleErr(res, err); }
});

// ── Authenticated Fleet & Finance Endpoints ───────────────────────────────────
router.use(requireVerifiedWorkforceAuth);

// Driver QR Mint / Rotate / Revoke (77)
router.post('/driver-qr/mint/:employeeId', requireWorkforceRoles(...OPS_AND_FIN), async (req, res) => {
  try {
    const data = await mintDriverQrPayload(req.params.employeeId, req.verifiedWorkforceUser);
    res.json({ success: true, ...data });
  } catch (err) { handleErr(res, err); }
});

router.post('/driver-qr/revoke/:employeeId', requireWorkforceRoles(...Array.from(ADMIN_ROLES), 'manager'), async (req, res) => {
  try {
    const data = await rotateOrRevokeDriverQr(req.params.employeeId, {
      revokeOnly: Boolean(req.body?.revokeOnly),
      reason: req.body?.reason || 'ID Card replaced or revoked',
    }, req.verifiedWorkforceUser);
    res.json({ success: true, ...data });
  } catch (err) { handleErr(res, err); }
});

// Digital Key Register (79)
router.get('/keys', requireWorkforceRoles(...OPS_AND_FIN), async (req, res) => {
  try {
    const data = await listVehicleKeys({
      truckNumber: req.query.truckNumber || '',
      status: req.query.status || 'all',
    });
    res.json({ success: true, ...data });
  } catch (err) { handleErr(res, err); }
});

router.post('/keys', requireWorkforceRoles(...DISPATCH_ROLES), async (req, res) => {
  try {
    const key = await registerVehicleKey(req.body || {}, req.verifiedWorkforceUser);
    res.status(201).json({ success: true, key });
  } catch (err) { handleErr(res, err); }
});

router.post('/keys/:id/transition', requireWorkforceRoles(...DISPATCH_ROLES), async (req, res) => {
  try {
    const key = await transitionVehicleKey(req.params.id, req.body || {}, req.verifiedWorkforceUser);
    res.json({ success: true, key });
  } catch (err) { handleErr(res, err); }
});

// Fuel Card Register (80)
router.get('/fuel-cards', requireWorkforceRoles(...OPS_AND_FIN), async (req, res) => {
  try {
    const data = await listFuelCards();
    res.json({ success: true, ...data });
  } catch (err) { handleErr(res, err); }
});

router.post('/fuel-cards', requireWorkforceRoles(...Array.from(FINANCE_ROLES), 'fleet_manager'), async (req, res) => {
  try {
    const card = await createFuelCard(req.body || {}, req.verifiedWorkforceUser);
    res.status(201).json({ success: true, card });
  } catch (err) { handleErr(res, err); }
});

router.patch('/fuel-cards/:id', requireWorkforceRoles(...Array.from(FINANCE_ROLES), 'fleet_manager'), async (req, res) => {
  try {
    const card = await updateFuelCard(req.params.id, req.body || {}, req.verifiedWorkforceUser);
    res.json({ success: true, card });
  } catch (err) { handleErr(res, err); }
});

router.post('/fuel-cards/:id/transactions', requireWorkforceRoles(...OPS_AND_FIN), async (req, res) => {
  try {
    const result = await recordFuelCardTransaction(req.params.id, req.body || {}, req.verifiedWorkforceUser);
    res.status(201).json({ success: true, ...result });
  } catch (err) { handleErr(res, err); }
});

// Vehicle Accident & Insurance Claim Register (82)
router.get('/accidents', requireWorkforceRoles(...OPS_AND_FIN), async (req, res) => {
  try {
    const accidents = await listVehicleAccidents({
      truckNumber: req.query.truckNumber || '',
      status: req.query.status || 'all',
    });
    res.json({ success: true, accidents });
  } catch (err) { handleErr(res, err); }
});

router.post('/accidents', requireWorkforceRoles(...DISPATCH_ROLES), async (req, res) => {
  try {
    const accident = await createVehicleAccident(req.body || {}, req.verifiedWorkforceUser);
    res.status(201).json({ success: true, accident });
  } catch (err) { handleErr(res, err); }
});

router.patch('/accidents/:id', requireWorkforceRoles(...OPS_AND_FIN), async (req, res) => {
  try {
    const accident = await updateVehicleAccident(req.params.id, req.body || {}, req.verifiedWorkforceUser);
    res.json({ success: true, accident });
  } catch (err) { handleErr(res, err); }
});

// Vehicle Cleaning Register (84)
router.get('/cleaning', requireWorkforceRoles(...OPS_AND_FIN), async (req, res) => {
  try {
    const data = await listCleaningRegister();
    res.json({ success: true, ...data });
  } catch (err) { handleErr(res, err); }
});

router.post('/cleaning/logs', requireWorkforceRoles(...DISPATCH_ROLES), async (req, res) => {
  try {
    const log = await recordVehicleCleaning(req.body || {}, req.verifiedWorkforceUser);
    res.status(201).json({ success: true, log });
  } catch (err) { handleErr(res, err); }
});

router.post('/cleaning/schedules', requireWorkforceRoles(...DISPATCH_ROLES), async (req, res) => {
  try {
    const schedule = await updateCleaningScheduleConfig(req.body || {});
    res.json({ success: true, schedule });
  } catch (err) { handleErr(res, err); }
});

export default router;
