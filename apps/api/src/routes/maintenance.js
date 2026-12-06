import express from 'express';
import { requireVerifiedWorkforceAuth } from '../middleware/workforceAuth.js';
import {
  getPmSchedules,
  syncTruckWorkshopStatus,
  closeJobCardAndSyncStock,
  voidJobCardAndRestoreStock,
  checkRepeatRepairWarranty,
  pushJobCardToExpense,
} from '../services/maintenanceEngineService.js';

const router = express.Router();
router.use(requireVerifiedWorkforceAuth);

router.get('/pm-schedules', async (req, res) => {
  try {
    const schedules = await getPmSchedules(req.query.truck_id || null);
    return res.json({ success: true, data: schedules });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/sync-workshop-status', async (req, res) => {
  try {
    const out = await syncTruckWorkshopStatus(req.body?.truck_id || null);
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/job-cards/:id/close', async (req, res) => {
  try {
    const jc = await closeJobCardAndSyncStock(req.params.id, {
      currentOdometer: req.body?.current_odometer || null,
      actor: req.workforceUser || {},
    });
    return res.json({ success: true, data: jc });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.post('/job-cards/:id/void', async (req, res) => {
  try {
    const out = await voidJobCardAndRestoreStock(req.params.id, { actor: req.workforceUser || {} });
    return res.json(out);
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.post('/job-cards/:id/push-expense', async (req, res) => {
  try {
    const out = await pushJobCardToExpense(req.params.id, { actor: req.workforceUser || {} });
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.get('/repeat-repair-check', async (req, res) => {
  try {
    const parts = req.query.parts ? String(req.query.parts).split(',').map((s) => s.trim()) : [];
    const out = await checkRepeatRepairWarranty({
      truck_id: req.query.truck_id,
      service_type: req.query.service_type || '',
      parts,
      current_odometer: Number(req.query.current_odometer || 0),
    });
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
