import express from 'express';
import {
  getReportsSummary,
  buildCaAuditWorkbookBuffer,
  createCaShareToken,
  getCaShareToken,
} from '../services/reportsService.js';
import logger from '../utils/logger.js';

const router = express.Router();

router.get('/summary', async (req, res) => {
  try {
    const data = await getReportsSummary({
      from: String(req.query.from || '').trim(),
      to: String(req.query.to || '').trim(),
      truck: String(req.query.truck || 'all').trim(),
      client: String(req.query.client || 'all').trim(),
    });
    return res.json({ success: true, data });
  } catch (err) {
    logger.error('[Reports] Summary error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/ca-audit-pack', async (req, res) => {
  try {
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();
    const { buffer } = await buildCaAuditWorkbookBuffer({ from, to });
    const fname = `JBC_CA_Audit_Pack_${from || 'All'}_to_${to || 'Now'}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
    return res.send(buffer);
  } catch (err) {
    logger.error('[Reports] CA Audit Pack error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/ca-share-token', async (req, res) => {
  try {
    const { from = '', to = '', label = 'CA Audit Pack' } = req.body || {};
    const { token, expiresAt } = createCaShareToken({ from, to, label });
    return res.json({
      success: true,
      token,
      expiresAt,
      downloadUrl: `/api/reports/ca-download/${token}`,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/ca-download/:token', async (req, res) => {
  try {
    const meta = getCaShareToken(req.params.token);
    if (!meta) {
      return res.status(404).send('This CA Audit Pack link has expired or is invalid.');
    }
    const { buffer } = await buildCaAuditWorkbookBuffer({ from: meta.from, to: meta.to });
    const fname = `JBC_CA_Audit_Pack_${meta.from || 'All'}_to_${meta.to || 'Now'}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
    return res.send(buffer);
  } catch (err) {
    return res.status(500).send('Failed to generate CA Audit Pack.');
  }
});

export default router;
