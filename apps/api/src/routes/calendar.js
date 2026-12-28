import express from 'express';
import {
  getAggregatedCalendarEvents,
  listCalendarTasks,
  createCalendarTask,
  updateCalendarTask,
  deleteCalendarTask,
} from '../services/calendarService.js';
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

export default router;
