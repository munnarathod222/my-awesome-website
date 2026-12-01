/**
 * iclock.js
 * ─────────────────────────────────────────────────────────────────────────────
 * ZKTeco ADMS / Push (iClock) HTTP Protocol Router.
 * Mounted at `/iclock` (and `/hcgi/iclock` if proxied).
 *
 * Strictly returns `Content-Type: text/plain` payloads expected by ZKTeco
 * firmware (`GET /iclock/cdata`, `POST /iclock/cdata`, `GET /iclock/getrequest`,
 * `POST /iclock/devicecmd`). Drops/quarantines unregistered serial numbers.
 */

import express from 'express';
import logger from '../utils/logger.js';
import {
  findActiveDeviceBySerial,
  ingestCanonicalPunches,
  parseAdmsAttLogText,
  popNextDeviceCommand,
  recordDeviceHeartbeat,
} from '../services/biometricIngestionService.js';

const router = express.Router();

// ZKTeco sends text/plain bodies without JSON Content-Type
router.use(express.text({ type: '*/*', limit: '2mb' }));

function sendPlain(res, status, text) {
  res.status(status).set('Content-Type', 'text/plain; charset=utf-8').send(text);
}

// 1. Handshake & Options
router.get('/cdata', async (req, res) => {
  const sn = String(req.query.SN || req.query.sn || '').trim();
  if (!sn) return sendPlain(res, 400, 'ERROR: Missing SN');

  try {
    const device = await findActiveDeviceBySerial(sn);
    if (!device) {
      logger.warn(`[ADMS] Rejected handshake from unregistered device SN=${sn}`);
      return sendPlain(res, 403, 'ERROR: Unregistered Device');
    }

    await recordDeviceHeartbeat(device, { syncStatus: 'handshake_ok' });

    const intervalMin = Math.max(1, Math.round((device.heartbeat_interval_sec || 60) / 60));
    const configBody = [
      `GET OPTION FROM: ${sn}`,
      `Stamp=9999`,
      `OpStamp=9999`,
      `ErrorDelay=30`,
      `Delay=${device.heartbeat_interval_sec || 30}`,
      `TransTimes=00:00;14:05`,
      `TransInterval=${intervalMin}`,
      `TransFlag=1111000000`,
      `TimeZone=5.5`,
      `Realtime=1`,
      `Encrypt=0`,
    ].join('\n');

    return sendPlain(res, 200, configBody);
  } catch (err) {
    logger.error(`[ADMS] Handshake error for SN=${sn}: ${err.message}`);
    return sendPlain(res, 500, 'ERROR: Server Busy');
  }
});

// 2. Attendance / Device Log Ingestion
router.post('/cdata', async (req, res) => {
  const sn = String(req.query.SN || req.query.sn || '').trim();
  const table = String(req.query.table || 'ATTLOG').trim().toUpperCase();
  if (!sn) return sendPlain(res, 400, 'ERROR: Missing SN');

  try {
    const device = await findActiveDeviceBySerial(sn);
    if (!device) {
      logger.warn(`[ADMS] Rejected ${table} upload from unregistered device SN=${sn}`);
      return sendPlain(res, 403, 'ERROR: Unregistered Device');
    }

    const rawText = typeof req.body === 'string' ? req.body : '';
    if (table === 'ATTLOG') {
      const events = parseAdmsAttLogText(rawText, sn);
      const result = await ingestCanonicalPunches({
        device,
        events,
        syncSource: 'ADMS',
      });
      logger.info(`[ADMS] SN=${sn} ATTLOG accepted=${result.accepted} dups=${result.duplicates} unmapped=${result.unmapped}`);
      return sendPlain(res, 200, `OK: ${events.length}`);
    }

    // Do not persist raw BIODATA/FP templates unless strictly needed; acknowledge safe operational logs cleanly
    await recordDeviceHeartbeat(device, { syncStatus: `ack_${table}` });
    return sendPlain(res, 200, 'OK');
  } catch (err) {
    logger.error(`[ADMS] Data ingest error SN=${sn}: ${err.message}`);
    return sendPlain(res, 500, 'ERROR: Retry Later');
  }
});

// 3. Command Polling
router.get('/getrequest', async (req, res) => {
  const sn = String(req.query.SN || req.query.sn || '').trim();
  if (!sn) return sendPlain(res, 400, 'ERROR: Missing SN');

  try {
    const device = await findActiveDeviceBySerial(sn);
    if (!device) return sendPlain(res, 403, 'ERROR: Unregistered Device');

    await recordDeviceHeartbeat(device);
    const nextCmd = popNextDeviceCommand(sn);
    if (nextCmd) {
      return sendPlain(res, 200, `C:${nextCmd.id}:${nextCmd.command}`);
    }
    return sendPlain(res, 200, 'OK');
  } catch (err) {
    return sendPlain(res, 500, 'OK');
  }
});

// 4. Command Acknowledgement
router.post('/devicecmd', async (req, res) => {
  const sn = String(req.query.SN || req.query.sn || '').trim();
  if (!sn) return sendPlain(res, 400, 'ERROR: Missing SN');
  try {
    const device = await findActiveDeviceBySerial(sn);
    if (!device) return sendPlain(res, 403, 'ERROR: Unregistered Device');
    await recordDeviceHeartbeat(device, { syncStatus: 'cmd_ack' });
    logger.info(`[ADMS] SN=${sn} command ack: ${String(req.body || '').slice(0, 120)}`);
    return sendPlain(res, 200, 'OK');
  } catch (_) {
    return sendPlain(res, 200, 'OK');
  }
});

export default router;
