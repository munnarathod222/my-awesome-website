import express from 'express';
import {
  getAggregatedCalendarEvents,
  listCalendarTasks,
  createCalendarTask,
  updateCalendarTask,
  deleteCalendarTask,
} from '../services/calendarService.js';
import {
  listClosures,
  createClosure,
  updateClosure,
  deleteClosure,
  seedStateHolidays,
  checkDockAvailability,
  recordClosureOverride,
} from '../services/dockClosureService.js';
import logger from '../utils/logger.js';

const router = express.Router();

router.get('/events', async (req, res) => {
  try {
    const data = await getAggregatedCalendarEvents({ month: req.query.month || '' });
    return res.json({ success: true, ...data });
  } catch (err) {
    logger.error('[Calendar] Events error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/tasks', async (req, res) => {
  try {
    const tasks = await listCalendarTasks();
    return res.json({ success: true, tasks });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tasks', async (req, res) => {
  try {
    const task = await createCalendarTask(req.body || {});
    return res.status(201).json({ success: true, task });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.patch('/tasks/:id', async (req, res) => {
  try {
    const task = await updateCalendarTask(req.params.id, req.body || {});
    return res.json({ success: true, task });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.delete('/tasks/:id', async (req, res) => {
  try {
    const out = await deleteCalendarTask(req.params.id);
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// ── Client Holiday & Dock-Closure Calendar Routes ────────────────────────────
router.get('/closures', async (req, res) => {
  try {
    const closures = await listClosures({
      month: req.query.month || '',
      from: req.query.from || '',
      to: req.query.to || '',
      scope: req.query.scope || '',
      state_code: req.query.state_code || '',
      client_id: req.query.client_id || '',
      location_id: req.query.location_id || '',
    });
    return res.json({ success: true, closures });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
});

router.post('/closures', async (req, res) => {
  try {
    const closure = await createClosure(req.body || {}, req.body?.created_by || 'Dispatcher');
    return res.status(201).json({ success: true, closure });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.patch('/closures/:id', async (req, res) => {
  try {
    const closure = await updateClosure(req.params.id, req.body || {});
    return res.json({ success: true, closure });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.delete('/closures/:id', async (req, res) => {
  try {
    const out = await deleteClosure(req.params.id);
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.post('/closures/seed-state-holidays', async (req, res) => {
  try {
    const out = await seedStateHolidays(req.body?.year || 2027);
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
});

router.post('/check-dock-closure', async (req, res) => {
  try {
    const { origin, destination } = req.body || {};
    const [loadingCheck, unloadingCheck] = await Promise.all([
      origin ? checkDockAvailability({ ...origin, role: 'loading' }) : Promise.resolve(null),
      destination ? checkDockAvailability({ ...destination, role: 'unloading' }) : Promise.resolve(null),
    ]);
    return res.json({
      success: true,
      loading: loadingCheck,
      unloading: unloadingCheck,
      has_risk: Boolean(
        (loadingCheck && loadingCheck.status !== 'OPEN') ||
        (unloadingCheck && unloadingCheck.status !== 'OPEN')
      ),
    });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
});

router.post('/closure-override', async (req, res) => {
  try {
    const override = await recordClosureOverride(req.body || {}, req.body?.overridden_by || 'Dispatcher');
    return res.status(201).json({ success: true, override });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

export default router;
