import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

import routes from './routes/index.js';
import whatsappRouter from './routes/whatsapp.js';
import driverRouter, { deleteEmployeeRecord } from './routes/driver.js';
import mobileAuthRouter from './routes/mobileAuth.js';
import * as employeeCodeService from './services/employeeCodeService.js';
import * as driverAuthService from './services/driverAuthService.js';
import { errorMiddleware } from './middleware/error.js';
import { sendOpsAlert } from './services/opsAlert.js';
import { globalRateLimit } from './middleware/global-rate-limit.js';
import { authLimiter, trackingLimiter } from './middleware/securityRateLimits.js';
import logger from './utils/logger.js';
import { BodyLimit } from './constants/common.js';
import { startMonthEndCron } from './cron/monthEndProcessor.js';
import { startTripClosureCron } from './cron/tripClosureWorker.js';
import { startEscalationCron } from './cron/escalationEngine.js';
import { startAttendanceCrons } from './cron/attendanceCron.js';
import { startHrComplianceCron } from './cron/hrComplianceCron.js';
import { startMonthlyReconciliationCron } from './cron/monthlyReconciliationCron.js';
import { startDockClosureAlertCron } from './cron/dockClosureAlertCron.js';
import { startDailyOwnerBriefingCron } from './cron/dailyOwnerBriefingCron.js';
import { startOverdueReminderCron } from './cron/overdueReminderCron.js';
import workforceRouter from './routes/workforce.js';
import purchasesRouter from './routes/purchases.js';
import assetsRouter from './routes/assets.js';
import hrComplianceRouter from './routes/hrCompliance.js';
import iclockRouter from './routes/iclock.js';
import * as auditService from './services/auditService.js';
import * as productivityService from './services/productivityService.js';
import ownerInboxRouter from './routes/ownerInbox.js';
import publicBiltyRouter from './routes/publicBilty.js';
import locationsRouter from './routes/locations.js';
import * as orgService from './services/orgService.js';
import * as employeeBankService from './services/employeeBankService.js';
import * as businessCalendarService from './services/businessCalendarService.js';
import * as routeCorridorService from './services/routeCorridorService.js';
import * as attributionEngineService from './services/attributionEngineService.js';

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.set('trust proxy', true);

// ── Bandwidth Protection: Gzip & Brotli HTTP Response Compression ──
app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) return false;
    return compression.filter(req, res);
  },
  threshold: 512 // Compress JSON/API & asset payloads >= 512B
}));

// Enable security headers, CORS, and request body parsing early
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://d3mkw6s8thqya7.cloudfront.net", "https://*.aisensy.com", "https://maps.googleapis.com", "https://maps.gstatic.com", "https://unpkg.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://unpkg.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:", "https://*", "https://maps.googleapis.com", "https://maps.gstatic.com", "https://*.basemaps.cartocdn.com", "https://*.tile.openstreetmap.org", "https://tile.openstreetmap.org", "https://server.arcgisonline.com"],
      connectSrc: ["'self'", "data:", "blob:", "http://127.0.0.1:8090", "http://localhost:3001", "https://api.render.com", "https://*.supabase.co", "https://*.aisensy.com", "https://d3mkw6s8thqya7.cloudfront.net", "https://api.ocr.space", "https://*.ocr.space", "https://maps.googleapis.com", "https://unpkg.com", "https://*.basemaps.cartocdn.com", "https://*.tile.openstreetmap.org", "https://tile.openstreetmap.org", "https://nominatim.openstreetmap.org", "https://router.project-osrm.org", "https://ifsc.razorpay.com", "https://api.qrserver.com"],
      frameSrc: ["'self'"],
      objectSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: false,
  crossOriginOpenerPolicy: false,
  frameguard: { action: 'sameorigin' },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  noSniff: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(self), microphone=()');
  // X-JBC-NoStore-Hook: default no-store for dynamic API JSON (routes may override)
  if (req.path.startsWith('/api/') || req.path.startsWith('/hcgi/api/')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

// 🛡️ Security Rate Limiting on Authentication & Public Tracking
app.use(['/api/mobile/v1/auth', '/hcgi/api/mobile/v1/auth', '/api/auth'], authLimiter);
app.use(['/api/driver/track', '/api/public/tracking', '/tracking'], trackingLimiter);

const defaultOrigins = [
  'https://www.jaibhavanicargo.com',
  'https://jaibhavanicargo.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];
const corsOrigin = process.env.CORS_ORIGIN 
  ? (process.env.CORS_ORIGIN === '*' ? true : process.env.CORS_ORIGIN.split(',')) 
  : defaultOrigins;

app.use(cors({
  origin: corsOrigin,
  credentials: true,
}));
app.use(morgan('combined', {
  skip: (req) => req.path.startsWith('/assets/') || req.path === '/api/health'
}));
app.use((req, res, next) => {
  if (req.path.startsWith('/assets/')) return next();
  return globalRateLimit(req, res, next);
});
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && (req.path.startsWith('/api/pod-courier') || req.path.startsWith('/api/expenses'))) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        invalidatePbReadCache('trip_logs');
        invalidatePbReadCache('expenses');
      }
    });
  }
  next();
});
app.use(express.json({ limit: BodyLimit }));
app.use(express.urlencoded({ extended: true, limit: BodyLimit }));

// ── Enterprise Audit & Anti-Fraud Express Endpoints ───────────────
const auditRouter = express.Router();

auditRouter.post('/event', (req, res) => {
  try {
    const meta = {
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'],
      actorId: req.headers['x-actor-id'],
      actorRole: req.headers['x-actor-role']
    };
    const event = auditService.ingestEvent(req.body, meta);
    return res.status(201).json({ success: true, event });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

auditRouter.get('/events', (req, res) => {
  const events = auditService.getEvents(req.query);
  return res.json({ success: true, count: events.length, events });
});

auditRouter.get('/verify', (req, res) => {
  const verification = auditService.verifyIntegrity();
  return res.json({ success: true, verification });
});

auditRouter.get('/health', (req, res) => {
  const health = auditService.getHealthMetrics();
  return res.json({ success: true, health });
});

auditRouter.get('/alerts', (req, res) => {
  const alerts = auditService.getAlerts();
  return res.json({ success: true, alerts });
});

auditRouter.post('/alerts/review', (req, res) => {
  try {
    const { alertId, action, notes, reviewer } = req.body;
    const reviewed = auditService.reviewAlert(alertId, action, notes, reviewer);
    return res.json({ success: true, alert: reviewed });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

auditRouter.get('/cases', (req, res) => {
  const cases = auditService.getCases();
  return res.json({ success: true, cases });
});

auditRouter.post('/cases', (req, res) => {
  try {
    const { caseId, updateData } = req.body;
    const updated = auditService.updateCase(caseId, updateData);
    return res.json({ success: true, case: updated });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

auditRouter.post('/clear', (req, res) => {
  const result = auditService.clearAll();
  return res.json(result);
});

auditRouter.post('/seed-baseline', (req, res) => {
  const result = auditService.seedAuthenticBaseline();
  return res.json(result);
});

auditRouter.post('/reset', (req, res) => {
  const result = auditService.clearAll();
  return res.json(result);
});

app.use('/api/audit', auditRouter);

// Global Express API Mutation Interceptor (tracks Marketplace, Corridors, Payroll, Profile, Trips, Invoices, etc.)
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !req.path.startsWith('/audit') && !req.path.startsWith('/health')) {
    const reqBodySnapshot = (req.body && typeof req.body === 'object') ? { ...req.body } : null;
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        try {
          const segs = req.path.split('/').filter(Boolean);
          const mod = (segs[0] || 'API').toUpperCase();
          const act = req.method === 'DELETE' ? 'DELETE' : req.method === 'POST' ? 'CREATE' : 'UPDATE';
          let actor = {
            id: req.headers['x-actor-id'] || 'usr_admin',
            name: req.headers['x-actor-name'] || 'Portal User',
            email: req.headers['x-actor-email'] || '',
            role: req.headers['x-actor-role'] || 'admin'
          };
          const authHeader = req.headers['authorization'] || '';
          if (authHeader.includes('.')) {
            try {
              const parts = authHeader.replace(/^Bearer\s+/i, '').split('.');
              if (parts[1]) {
                const dec = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
                if (dec.id) actor.id = dec.id;
                if (dec.email) actor.email = dec.email;
                if (dec.name) actor.name = dec.name;
              }
            } catch (_) {}
          }
          auditService.ingestEvent({
            module: mod,
            entity_type: segs.slice(0, 2).join('/').toUpperCase() || mod,
            entity_id: segs[segs.length - 1] || 'action',
            action: act,
            outcome: 'SUCCESS',
            severity: act === 'DELETE' ? 'HIGH' : 'INFO',
            details: `${req.method} /api${req.path}`,
            actor,
            new_values: reqBodySnapshot
          }, {
            ip: req.ip || req.socket?.remoteAddress,
            userAgent: req.headers['user-agent']
          });
        } catch (_) {}
      }
    });
  }
  next();
});

// ── Enterprise MNC Organization & User Management Endpoints ─────
const orgRouter = express.Router();

orgRouter.get('/state', async (req, res) => {
  try {
    const state = await orgService.getOrgState();
    return res.json(state);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

orgRouter.get('/health', async (req, res) => {
  try {
    const health = await orgService.getOrgHealth();
    return res.json(health);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

orgRouter.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const result = await orgService.authenticateOrgUser(email, password);
    return res.json(result);
  } catch (err) {
    return res.status(err.status || 401).json({ success: false, error: err.message });
  }
});

orgRouter.post('/user/save', async (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_vinod_admin',
      name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
      email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com',
      role: req.headers['x-actor-role'] || 'superuser'
    };
    const result = await orgService.saveUser(req.body, actor);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

orgRouter.post('/user/revoke', async (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_vinod_admin',
      name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
      email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com',
      role: req.headers['x-actor-role'] || 'superuser'
    };
    const { userId, reason } = req.body;
    const result = await orgService.revokeAccess(userId, reason, actor);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

orgRouter.post('/user/restore', async (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_vinod_admin',
      name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
      email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com',
      role: req.headers['x-actor-role'] || 'superuser'
    };
    const { userId } = req.body;
    const result = await orgService.restoreAccess(userId, actor);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

orgRouter.post('/user/delete', async (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_vinod_admin',
      name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
      email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com',
      role: req.headers['x-actor-role'] || 'superuser'
    };
    const { userId } = req.body;
    const result = await orgService.deleteUser(userId, actor);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

orgRouter.post('/role/save', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_vinod_admin',
      name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
      email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com',
      role: req.headers['x-actor-role'] || 'superuser'
    };
    const result = orgService.saveRole(req.body, actor);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

orgRouter.post('/role/delete', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_vinod_admin',
      name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
      email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com',
      role: req.headers['x-actor-role'] || 'superuser'
    };
    const { roleId } = req.body;
    const result = orgService.deleteRole(roleId, actor);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

orgRouter.post('/team/save', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_vinod_admin',
      name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
      email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com',
      role: req.headers['x-actor-role'] || 'superuser'
    };
    const result = orgService.saveTeam(req.body, actor);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

orgRouter.post('/team/delete', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_vinod_admin',
      name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
      email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com',
      role: req.headers['x-actor-role'] || 'superuser'
    };
    const { teamId } = req.body;
    const result = orgService.deleteTeam(teamId, actor);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

orgRouter.post('/hierarchy/update', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_vinod_admin',
      name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
      email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com',
      role: req.headers['x-actor-role'] || 'superuser'
    };
    const { hierarchyChanges } = req.body;
    const result = orgService.updateHierarchy(hierarchyChanges, actor);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

app.use('/api/org', orgRouter);

// ── Employee Bank Details Router ─────────────────────────────────────
const bankRouter = express.Router();

bankRouter.get('/', async (req, res) => {
  try {
    const details = await employeeBankService.getAllBankDetails();
    return res.json({ success: true, bankDetails: details });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

bankRouter.get('/:id', async (req, res) => {
  try {
    const record = await employeeBankService.getBankDetails(req.params.id);
    return res.json({ success: true, bankDetails: record });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

bankRouter.post('/', async (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_admin',
      role: req.headers['x-actor-role'] || 'superuser',
      name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
      email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com'
    };
    const empId = req.body.employee_id || req.body.employeeId || req.body.id;
    if (!empId) {
      return res.status(400).json({ success: false, error: 'employee_id is required' });
    }
    const saved = await employeeBankService.saveBankDetails(empId, req.body, actor);
    return res.json({ success: true, record: saved });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

app.use('/api/employee/bank-details', bankRouter);
app.use('/hcgi/api/employee/bank-details', bankRouter);

// ── Public Truck QR Verification Endpoint ─────────────────────────────────────
const handlePublicTruckVerification = async (req, res) => {
  try {
    const { default: pb } = await import('./utils/pocketbaseClient.js');
    const raw = String(req.params.token || '').trim();
    const norm = raw.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const trucks = await pb.collection('trucks').getFullList({ $autoCancel: false }).catch(() => []);
    const truck = trucks.find((t) => {
      const qt = String(t.qr_token || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
      const tn = String(t.truck_number || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
      return (qt && qt === norm) || (tn && tn === norm) || t.id === raw;
    });
    if (!truck) {
      return res.status(404).json({ success: false, error: 'Vehicle not found' });
    }
    const [docs, emps, csList] = await Promise.all([
      pb.collection('truck_documents').getFullList({ sort: '-created', $autoCancel: false }).catch(() => []),
      pb.collection('employees').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('company_settings').getFullList({ $autoCancel: false }).catch(() => []),
    ]);
    const tn = String(truck.truck_number || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const truckDocs = docs.filter((d) => {
      const dtn = String(d.truck_number || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
      const dtid = String(d.truck_id || '').trim();
      return dtid === truck.id || dtid === truck.truck_number || (dtn && tn && dtn === tn);
    });
    const driver = emps.find((e) => e.status !== 'Terminated' && e.status !== 'Inactive' && (e.assigned_truck === truck.id || e.assigned_truck === truck.truck_number)) || null;
    const company = csList[0] || {
      company_name: 'JAI BHAVANI CARGO',
      company_phone: '+91 7794072244',
      company_address: 'Plot no 3, Patel nagar, Ghatkesar, pin: 501301',
      company_gstin: '36DPXPR9171A1Z8',
    };
    return res.json({
      success: true,
      truck: { ...truck, qr_token: truck.qr_token || tn },
      driver,
      company,
      documents: truckDocs,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};
app.get('/api/trucks/public-verification/:token', handlePublicTruckVerification);
app.get('/hcgi/api/trucks/public-verification/:token', handlePublicTruckVerification);

// ── Unified Enterprise Business Calendar Router ───────────────────
const businessCalendarRouter = express.Router();

businessCalendarRouter.get('/events', async (req, res) => {
  try {
    const { year, month, category } = req.query;
    const events = await businessCalendarService.getBusinessCalendarEvents(null, { year, month, category });
    return res.json({ success: true, count: events.length, events });
  } catch (err) {
    console.error('[BusinessCalendar] API error:', err);
    return res.status(500).json({ success: false, error: err.message, events: [] });
  }
});

businessCalendarRouter.post('/events', (req, res) => {
  try {
    const event = businessCalendarService.addCustomBusinessEvent(req.body);
    return res.json({ success: true, event });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

businessCalendarRouter.delete('/events/:id', (req, res) => {
  try {
    businessCalendarService.deleteCustomBusinessEvent(req.params.id);
    return res.json({ success: true, deleted: true });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

app.use('/api/business-calendar', businessCalendarRouter);
app.use('/hcgi/api/business-calendar', businessCalendarRouter);

// ── Route Corridor Database & Spot Quoting Router ──────────────────
const corridorRouter = express.Router();

corridorRouter.get('/', (req, res) => {
  try {
    const data = routeCorridorService.getAllCorridors();
    return res.json({ success: true, count: data.length, data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

corridorRouter.post('/', (req, res) => {
  try {
    const saved = routeCorridorService.saveCorridor(req.body);
    return res.json({ success: true, data: saved });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

corridorRouter.delete('/:id', (req, res) => {
  try {
    const ok = routeCorridorService.deleteCorridor(req.params.id);
    return res.json({ success: true, deleted: ok });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

app.use('/api/corridors', corridorRouter);
app.use('/hcgi/api/corridors', corridorRouter);

// ── Dual-Entity Attribution & Rotation Diagnostic Engine Router ─────
const attributionRouter = express.Router();

attributionRouter.get('/matrix', (req, res) => {
  try {
    const matrix = attributionEngineService.getAttributionMatrix();
    return res.json({ success: true, ...matrix });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

attributionRouter.get('/drivers', (req, res) => {
  try {
    const drivers = attributionEngineService.getDriverBaselines(req.query.driverId);
    return res.json({ success: true, count: Array.isArray(drivers) ? drivers.length : 1, data: drivers });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

attributionRouter.get('/trucks', (req, res) => {
  try {
    const trucks = attributionEngineService.getTruckBaselines(req.query.truckId);
    return res.json({ success: true, count: Array.isArray(trucks) ? trucks.length : 1, data: trucks });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

attributionRouter.get('/swaps', (req, res) => {
  try {
    const swaps = attributionEngineService.getSwapExperiments(req.query.status);
    return res.json({ success: true, count: swaps.length, data: swaps });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

attributionRouter.post('/swaps', (req, res) => {
  try {
    const swap = attributionEngineService.initiateSwap(req.body);
    return res.status(201).json({ success: true, data: swap });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

attributionRouter.post('/swaps/evaluate', (req, res) => {
  try {
    const { swapId, testMetrics } = req.body;
    const evaluated = attributionEngineService.evaluateSwap(swapId, testMetrics);
    return res.json({ success: true, data: evaluated });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

attributionRouter.get('/recommend', (req, res) => {
  try {
    const rec = attributionEngineService.recommendSwap(req.query.truckNumber, req.query.driverName);
    return res.json({ success: true, data: rec });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.use('/api/attribution', attributionRouter);
app.use('/hcgi/api/attribution', attributionRouter);


// ── Enterprise Productivity, Workflow & Reminder Engine Router ──────
const productivityRouter = express.Router();

productivityRouter.get('/summary', (req, res) => {
  try {
    const summary = productivityService.getProductivitySummary(req.query.userId);
    return res.json(summary);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

productivityRouter.get('/tasks', (req, res) => {
  try {
    const tasks = productivityService.getTasks(req.query);
    return res.json({ success: true, count: tasks.length, tasks });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/tasks', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_staff',
      name: req.headers['x-actor-name'] || 'Staff Member',
      role: req.headers['x-actor-role'] || 'manager'
    };
    const task = productivityService.createTask(req.body, actor);
    return res.status(201).json({ success: true, task });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.put('/tasks/:id', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_staff',
      name: req.headers['x-actor-name'] || 'Staff Member',
      role: req.headers['x-actor-role'] || 'manager'
    };
    const task = productivityService.updateTask(req.params.id, req.body, actor);
    if (!task) return res.status(404).json({ success: false, error: 'Task not found' });
    return res.json({ success: true, task });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/tasks/update', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_staff',
      name: req.headers['x-actor-name'] || 'Staff Member',
      role: req.headers['x-actor-role'] || 'manager'
    };
    const taskId = req.body.taskId || req.body.id;
    const updates = req.body.updates || req.body;
    const task = productivityService.updateTask(taskId, updates, actor);
    if (!task) return res.status(404).json({ success: false, error: 'Task not found' });
    return res.json({ success: true, task });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.delete('/tasks/:id', (req, res) => {
  try {
    const ok = productivityService.deleteTask(req.params.id);
    return res.json({ success: ok });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/tasks/delete', (req, res) => {
  try {
    const taskId = req.body.taskId || req.body.id;
    const ok = productivityService.deleteTask(taskId);
    return res.json({ success: ok });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

productivityRouter.get('/reminders', async (req, res) => {
  try {
    await productivityService.syncCompanyVaultExpiryAlerts();
    const reminders = productivityService.getReminders(req.query);
    return res.json({ success: true, count: reminders.length, reminders });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/sync-vault-alerts', async (req, res) => {
  try {
    const result = await productivityService.syncCompanyVaultExpiryAlerts(req.body?.docs || null, true);
    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/reminders', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_staff',
      name: req.headers['x-actor-name'] || 'Staff Member',
      role: req.headers['x-actor-role'] || 'manager'
    };
    const reminder = productivityService.createReminder(req.body, actor);
    return res.status(201).json({ success: true, reminder });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/reminders/snooze', (req, res) => {
  try {
    const reminderId = req.body.reminderId || req.body.id;
    const reminder = productivityService.snoozeReminder(reminderId, req.body.minutes || 30);
    if (!reminder) return res.status(404).json({ success: false, error: 'Reminder not found' });
    return res.json({ success: true, reminder });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/reminders/complete', (req, res) => {
  try {
    const reminderId = req.body.reminderId || req.body.id;
    const reminder = productivityService.completeReminder(reminderId);
    if (!reminder) return res.status(404).json({ success: false, error: 'Reminder not found' });
    return res.json({ success: true, reminder });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.get('/notifications', async (req, res) => {
  try {
    await productivityService.syncCompanyVaultExpiryAlerts();
    const notifications = productivityService.getNotifications(req.query.recipientId);
    return res.json({ success: true, count: notifications.length, notifications });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/notifications/ack', (req, res) => {
  try {
    const notificationId = req.body.notificationId || req.body.id;
    const notif = productivityService.acknowledgeNotification(notificationId);
    return res.json({ success: true, notification: notif });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.get('/workflows', (req, res) => {
  try {
    const workflows = productivityService.getWorkflows(req.query);
    return res.json({ success: true, count: workflows.length, workflows });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/workflows', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_staff',
      name: req.headers['x-actor-name'] || 'Staff Member',
      role: req.headers['x-actor-role'] || 'manager'
    };
    const wf = productivityService.createWorkflow(req.body, actor);
    return res.status(201).json({ success: true, workflow: wf });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/workflows/review', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_approver',
      name: req.headers['x-actor-name'] || 'Authorised Reviewer',
      role: req.headers['x-actor-role'] || 'manager'
    };
    const workflowId = req.body.workflowId || req.body.id;
    const wf = productivityService.processApproval(workflowId, req.body.action, req.body.reason || '', actor);
    if (!wf) return res.status(404).json({ success: false, error: 'Workflow request not found' });
    return res.json({ success: true, workflow: wf });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});


productivityRouter.get('/templates', (req, res) => {
  try {
    const templates = productivityService.getTemplates();
    return res.json({ success: true, count: templates.length, templates });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/templates/apply', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_staff',
      name: req.headers['x-actor-name'] || 'Staff Member',
      role: req.headers['x-actor-role'] || 'manager'
    };
    const task = productivityService.createTaskFromTemplate(req.body.templateId, actor, req.body.overrides || {});
    return res.status(201).json({ success: true, task });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.get('/pomodoro', (req, res) => {
  try {
    const sessions = productivityService.getFocusSessions(req.query);
    return res.json({ success: true, count: sessions.length, sessions });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/pomodoro', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_staff',
      name: req.headers['x-actor-name'] || 'Staff Member',
      role: req.headers['x-actor-role'] || 'manager'
    };
    const session = productivityService.logFocusSession(req.body, actor);
    return res.status(201).json({ success: true, session });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/tasks/:id/checklist/toggle', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_staff',
      name: req.headers['x-actor-name'] || 'Staff Member',
      role: req.headers['x-actor-role'] || 'manager'
    };
    const task = productivityService.toggleChecklistItem(req.params.id, req.body.itemId || req.body.id, actor);
    if (!task) return res.status(404).json({ success: false, error: 'Task or checklist item not found' });
    return res.json({ success: true, task });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/tasks/checklist/toggle', (req, res) => {
  try {
    const actor = {
      id: req.headers['x-actor-id'] || 'usr_staff',
      name: req.headers['x-actor-name'] || 'Staff Member',
      role: req.headers['x-actor-role'] || 'manager'
    };
    const task = productivityService.toggleChecklistItem(req.body.taskId, req.body.itemId || req.body.id, actor);
    if (!task) return res.status(404).json({ success: false, error: 'Task or checklist item not found' });
    return res.json({ success: true, task });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

productivityRouter.post('/clear', (req, res) => {
  try {
    const result = productivityService.clearAll();
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.use('/api/productivity', productivityRouter);

// Persistent Background Scheduler Ticker (Runs in Node.js server independently of browser tabs)
// Operates purely on local container memory/disk (data/productivity_*.json) with ZERO outbound network bandwidth!
setInterval(() => {
  try {
    productivityService.processSchedulerTick();
  } catch (e) {
    // Fail-safe protection
  }
}, 60000);

// ----------------------------------------------------
// Supabase Sync Persistence Configurations
// ----------------------------------------------------
// ----------------------------------------------------
// Supabase Sync Persistence Configurations
// ----------------------------------------------------
const supabaseUrl = process.env.SUPABASE_URL || 'https://bwyashgnriarmuhosqov.supabase.co';
const supabaseKey = process.env.SUPABASE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET || '';

// Token verification middleware to secure all backup API endpoints
const requireBackupAuth = (req, res, next) => {
  const token = String(req.headers['x-backup-token'] || req.query.token || '').trim();
  const expectedToken = String(process.env.BACKUP_API_TOKEN || '').trim();
  const validTokens = [expectedToken, String(supabaseKey || '').trim()].filter(Boolean);
  if (!token || validTokens.length === 0 || !validTokens.includes(token)) {
    logger.warn(`⚠️ Unauthorized backup API access attempt from ${req.ip}`);
    return res.status(401).json({ success: false, error: 'Unauthorized: Invalid or missing backup token.' });
  }
  next();
};

let _lastHistoryBackupTime = 0;

// Helper to save a daily timestamped snapshot of the database in Supabase (compressed ~296 KB)
const uploadDailyHistoryBackup = async (compressedBuffer) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const now = Date.now();
    // Update daily snapshot at most once every 10 minutes
    if (now - _lastHistoryBackupTime < 10 * 60 * 1000) {
      return;
    }

    const remotePath = `history/data_${todayStr}.db.gz`;
    logger.info(`💾 Creating daily compressed history backup for ${todayStr} (${(compressedBuffer.byteLength / 1024).toFixed(1)} KB)...`);
    
    const uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/${remotePath}`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/gzip',
        'x-upsert': 'true'
      },
      body: compressedBuffer
    });

    if (uploadRes.ok) {
      logger.info(`✅ Daily history backup saved: ${remotePath}`);
      _lastHistoryBackupTime = now;
      
      try {
        await pruneOldSupabaseBackups();
      } catch (pruneErr) {
        logger.warn(`⚠️ Failed to prune old Supabase history backups: ${pruneErr.message}`);
      }
    } else {
      logger.warn(`Daily history backup notice: ${uploadRes.statusText}`);
    }
  } catch (err) {
    logger.warn(`Daily history backup exception: ${err.message}`);
  }
};

// Prunes history backups older than 14 days from Supabase storage
const pruneOldSupabaseBackups = async () => {
  try {
    const prefix = 'history';
    const allFiles = await listAllSupabaseFiles(prefix);
    const now = Date.now();
    const maxAgeMs = 14 * 24 * 60 * 60 * 1000; // 14 days
    
    for (const remotePath of allFiles) {
      const basename = path.basename(remotePath);
      const dateMatch = basename.match(/data_(\d{4}-\d{2}-\d{2})\.db/);
      if (dateMatch) {
        const fileDate = new Date(dateMatch[1]);
        if (now - fileDate.getTime() > maxAgeMs) {
          logger.info(`🗑️ Pruning old Supabase history backup: ${basename}`);
          const delRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/${remotePath}`, {
            method: 'DELETE',
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`
            }
          });
          if (!delRes.ok) {
            logger.warn(`⚠️ Failed to delete old history backup ${basename}: ${delRes.statusText}`);
          }
        }
      }
    }
  } catch (err) {
    logger.error(`❌ Error pruning old Supabase history backups: ${err.message}`);
  }
};


const downloadDatabaseFromSupabase = async (dbFilePath, options = {}) => {
  try {
    const isForce = options.force === true;
    if (!isForce && (global.preventSupabaseOverwriting || (fs.existsSync(dbFilePath) && fs.statSync(dbFilePath).size > 500000))) {
      logger.info(`🛡️ Local database exists (${fs.statSync(dbFilePath).size} bytes). Skipping Supabase cloud download to preserve local changes.`);
      return true;
    }
    logger.info(`📥 Downloading latest production database backup from Supabase Storage...`);
    let buffer = null;

    // 📦 Step A: Ultra-compact data.db.gz download (296 KB vs 2.4 MB — 87% bandwidth savings)
    try {
      const gzRes = await fetch(`${supabaseUrl}/storage/v1/object/authenticated/backups/data.db.gz`, {
        method: 'GET',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
        }
      });
      if (gzRes.ok) {
        const gzBuf = Buffer.from(await gzRes.arrayBuffer());
        if (gzBuf.byteLength > 20000) {
          const { gunzipSync } = await import('node:zlib');
          buffer = gunzipSync(gzBuf);
          const { createHash } = await import('node:crypto');
          global._lastUploadedDbHash = createHash('sha256').update(gzBuf).digest('hex');
          logger.info(`✅ Downloaded and unpacked data.db.gz (${(gzBuf.byteLength / 1024).toFixed(1)} KB compressed -> ${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB SQLite)! Hash: ${global._lastUploadedDbHash.slice(0, 8)}`);
        }
      }
    } catch (gzErr) {
      logger.warn(`Compressed download notice: ${gzErr.message}`);
    }

    // 📦 Step B: Fallback to uncompressed data.db if .gz not available
    if (!buffer || buffer.byteLength < 500000) {
      let downloadRes = await fetch(`${supabaseUrl}/storage/v1/object/authenticated/backups/data.db`, {
        method: 'GET',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
        }
      });

      if (downloadRes.ok) {
        buffer = await downloadRes.arrayBuffer();
      }
    }

    // 🛡️ Anti-Wipeout Guard: If root data.db is < 500KB, search for daily history snapshots!
    if (!buffer || buffer.byteLength < 500000) {
      logger.warn(`⚠️ Root data.db in Supabase is small/invalid (${buffer ? buffer.byteLength : 0} bytes). Searching history snapshots...`);
      // Dynamically generate candidate date strings for the past 14 days
      const snapshots = [];
      const now = new Date();
      for (let i = 0; i < 14; i++) {
        const d = new Date(now.getTime() - i * 86400000);
        snapshots.push(d.toISOString().slice(0, 10));
      }
      for (const dStr of snapshots) {
        // First try .db.gz (compressed daily snapshot)
        try {
          const gzFallbackRes = await fetch(`${supabaseUrl}/storage/v1/object/authenticated/backups/history/data_${dStr}.db.gz`, {
            method: 'GET',
            headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
          });
          if (gzFallbackRes.ok) {
            const gzSnapshotBuf = Buffer.from(await gzFallbackRes.arrayBuffer());
            if (gzSnapshotBuf.byteLength > 20000) {
              const { gunzipSync } = await import('node:zlib');
              buffer = gunzipSync(gzSnapshotBuf);
              logger.info(`✅ Successfully loaded and unpacked compressed historical snapshot from ${dStr}.gz (${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB SQLite)!`);
              break;
            }
          }
        } catch (gzErr) {}

        // Fallback to uncompressed .db snapshot
        const fallbackRes = await fetch(`${supabaseUrl}/storage/v1/object/authenticated/backups/history/data_${dStr}.db`, {
          method: 'GET',
          headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
        });
        if (fallbackRes.ok) {
          const snapshotBuf = await fallbackRes.arrayBuffer();
          if (snapshotBuf.byteLength > 500000) {
            buffer = snapshotBuf;
            logger.info(`✅ Successfully loaded historical snapshot from ${dStr} (${buffer.byteLength} bytes)!`);
            break;
          }
        }
      }
    }

    if (buffer && buffer.byteLength > 500000) {
      fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });

      // Create timestamped safety backup of local DB before overwriting
      if (fs.existsSync(dbFilePath)) {
        try {
          const backupsDir = path.join(path.dirname(dbFilePath), 'backups');
          fs.mkdirSync(backupsDir, { recursive: true });
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
          const backupCopyPath = path.join(backupsDir, `data.db.auto_before_boot_${timestamp}.db`);
          fs.copyFileSync(dbFilePath, backupCopyPath);
          logger.info(`💾 Created automatic local pre-boot backup: ${path.basename(backupCopyPath)}`);
        } catch (backupErr) {
          logger.warn(`⚠️ Failed to create pre-boot backup copy: ${backupErr.message}`);
        }
      }

      fs.writeFileSync(dbFilePath, Buffer.from(buffer));
      logger.info(`✅ Successfully restored latest database from Supabase Storage (${buffer.byteLength} bytes)!`);
      return true;
    } else {
      logger.warn(`⚠️ No valid pre-existing database backup found in Supabase Storage (${buffer ? buffer.byteLength : 0} bytes). Keeping local database.`);
      return false;
    }
  } catch (err) {
    logger.error(`❌ Failed to download database backup from Supabase: ${err.message}`);
    return false;
  }
};

const initPermanentSequences = async (dbFilePath) => {
  try {
    const { execSync } = await import('node:child_process');
    if (dbFilePath && fs.existsSync(dbFilePath)) {
      try { execSync(`sqlite3 "${dbFilePath}" "ALTER TABLE trucks ADD COLUMN truck_sequence INTEGER DEFAULT 0;"`, { stdio: 'pipe' }); } catch (_) {}
      try { execSync(`sqlite3 "${dbFilePath}" "ALTER TABLE trucks ADD COLUMN truck_code TEXT DEFAULT '';"`, { stdio: 'pipe' }); } catch (_) {}
      try { execSync(`sqlite3 "${dbFilePath}" "ALTER TABLE employees ADD COLUMN employee_number INTEGER DEFAULT 0;"`, { stdio: 'pipe' }); } catch (_) {}
      try { execSync(`sqlite3 "${dbFilePath}" "ALTER TABLE employees ADD COLUMN employee_code TEXT DEFAULT '';"`, { stdio: 'pipe' }); } catch (_) {}
    }

    // 1. Process Trucks chronologically via PocketBase SDK
    try {
      const trucks = await pb.collection('trucks').getFullList({ sort: 'created', $autoCancel: false });
      let maxTruckSeq = 0;
      trucks.forEach(t => {
        if (t.truck_sequence && Number(t.truck_sequence) > maxTruckSeq) {
          maxTruckSeq = Number(t.truck_sequence);
        }
      });

      let nextSeq = 1;
      for (const t of trucks) {
        if (!t.truck_sequence || Number(t.truck_sequence) <= 0) {
          while (trucks.some(ot => ot.id !== t.id && Number(ot.truck_sequence) === nextSeq)) {
            nextSeq++;
          }
          const seq = nextSeq++;
          const code = `TRK-${String(seq).padStart(3, '0')}`;
          t.truck_sequence = seq;
          t.truck_code = code;
          await pb.collection('trucks').update(t.id, { truck_sequence: seq, truck_code: code }, { $autoCancel: false }).catch(() => {});
          if (dbFilePath && fs.existsSync(dbFilePath)) {
            try { execSync(`sqlite3 "${dbFilePath}" "UPDATE trucks SET truck_sequence = ${seq}, truck_code = '${code}' WHERE id = '${t.id}';"`, { stdio: 'pipe' }); } catch (_) {}
          }
          logger.info(`🚛 Assigned permanent Truck #${seq} (${code}) to ${t.truck_number}`);
        }
      }
    } catch (tErr) {
      logger.warn(`Truck sequence init notice: ${tErr.message}`);
    }

    // 2. Process Employees chronologically via PocketBase SDK
    try {
      const emps = await pb.collection('employees').getFullList({ sort: 'created', $autoCancel: false });
      let maxEmpSeq = 0;
      emps.forEach(e => {
        if (e.employee_number && Number(e.employee_number) > maxEmpSeq) {
          maxEmpSeq = Number(e.employee_number);
        }
      });

      let empNext = 1;
      let driverCodeNext = 1;
      let staffCodeNext = 1;

      for (const e of emps) {
        const isDriver = (e.employee_type || '').toLowerCase().includes('driver');
        let seq = e.employee_number && Number(e.employee_number) > 0 ? Number(e.employee_number) : 0;
        if (seq <= 0) {
          while (emps.some(oe => oe.id !== e.id && Number(oe.employee_number) === empNext)) {
            empNext++;
          }
          seq = empNext++;
          e.employee_number = seq;
        }

        let code = (e.employee_code || '').trim().toUpperCase();
        if (!code || !/^[DE]\d{3,}$/.test(code)) {
          if (isDriver) {
            while (emps.some(oe => oe.id !== e.id && oe.employee_code === `D${String(driverCodeNext).padStart(3, '0')}`)) {
              driverCodeNext++;
            }
            code = `D${String(driverCodeNext++).padStart(3, '0')}`;
          } else {
            while (emps.some(oe => oe.id !== e.id && oe.employee_code === `E${String(staffCodeNext).padStart(3, '0')}`)) {
              staffCodeNext++;
            }
            code = `E${String(staffCodeNext++).padStart(3, '0')}`;
          }
          e.employee_code = code;
        }

        await pb.collection('employees').update(e.id, { employee_number: seq, employee_code: code }, { $autoCancel: false }).catch(() => {});
        if (dbFilePath && fs.existsSync(dbFilePath)) {
          try { execSync(`sqlite3 "${dbFilePath}" "UPDATE employees SET employee_number = ${seq}, employee_code = '${code}' WHERE id = '${e.id}';"`, { stdio: 'pipe' }); } catch (_) {}
        }
        logger.info(`👤 Assigned permanent Employee #${seq} (${code}) to ${e.name}`);
      }
    } catch (eErr) {
      logger.warn(`Employee sequence init notice: ${eErr.message}`);
    }
  } catch (err) {
    logger.warn(`⚠️ initPermanentSequences notice: ${err.message}`);
  }
};

const initDatabaseIndexes = async (dbFilePath) => {
  try {
    employeeCodeService.ensureSchema();
    employeeCodeService.syncCountersFromExisting();
    driverAuthService.ensureDriverAuthSchema();

    if (!dbFilePath || !fs.existsSync(dbFilePath)) return;
    try {
      const { DatabaseSync } = await import('node:sqlite');
      const db = new DatabaseSync(dbFilePath);

      // Ensure PocketBase collection schema exposes employee_code and employee_number
      try {
        const row = db.prepare("SELECT fields FROM _collections WHERE name='employees'").get();
        if (row && row.fields) {
          const fields = JSON.parse(row.fields);
          let changed = false;
          if (!fields.some(f => f.name === 'employee_code')) {
            fields.push({ name: 'employee_code', type: 'text', required: false, presentable: false, unique: false, system: false, options: { min: null, max: null, pattern: '' } });
            changed = true;
          }
          if (!fields.some(f => f.name === 'employee_number')) {
            fields.push({ name: 'employee_number', type: 'number', required: false, presentable: false, unique: false, system: false, options: { min: null, max: null, noDecimal: true } });
            changed = true;
          }
          if (changed) {
            db.prepare("UPDATE _collections SET fields = ? WHERE name='employees'").run(JSON.stringify(fields));
            logger.info("✅ PocketBase _collections schema updated with employee_code and employee_number!");
          }
        }
      } catch (colErr) {
        logger.warn(`Notice updating _collections schema: ${colErr.message}`);
      }

      // Ensure PocketBase tyres and trucks collections schema has thumbs configured for tyre_image, body_images, and battery_image
      const REQUIRED_THUMBS = ['50x50', '100x100', '150x150', '200x200', '300x300', '400x300', '800x600', '800x800'];
      try {
        const tyreRow = db.prepare("SELECT fields FROM _collections WHERE name='tyres'").get();
        if (tyreRow && tyreRow.fields) {
          const fields = JSON.parse(tyreRow.fields);
          const imgField = fields.find(f => f.name === 'tyre_image');
          if (imgField) {
            imgField.thumbs = REQUIRED_THUMBS;
            db.prepare("UPDATE _collections SET fields = ? WHERE name='tyres'").run(JSON.stringify(fields));
            logger.info("✅ PocketBase _collections schema updated with comprehensive thumbs for tyres.tyre_image!");
          }
        }
      } catch (tyreColErr) {
        logger.warn(`Notice updating tyres tyre_image thumbs schema: ${tyreColErr.message}`);
      }

      try {
        const truckRow = db.prepare("SELECT fields FROM _collections WHERE name='trucks'").get();
        if (truckRow && truckRow.fields) {
          const fields = JSON.parse(truckRow.fields);
          let updated = false;
          const bodyField = fields.find(f => f.name === 'body_images');
          if (bodyField) {
            bodyField.thumbs = REQUIRED_THUMBS;
            updated = true;
          }
          const batField = fields.find(f => f.name === 'battery_image');
          if (batField) {
            batField.thumbs = REQUIRED_THUMBS;
            updated = true;
          }
          if (updated) {
            db.prepare("UPDATE _collections SET fields = ? WHERE name='trucks'").run(JSON.stringify(fields));
            logger.info("✅ PocketBase _collections schema updated with comprehensive thumbs for trucks.body_images & battery_image!");
          }
        }
      } catch (truckColErr) {
        logger.warn(`Notice updating trucks thumbs schema: ${truckColErr.message}`);
      }

      // Ensure PocketBase document collections have lightweight viewing thumbs configured
      const DOC_VIEW_THUMBS = ['800x0', '1000x0', '1200x0'];
      for (const docColName of ['vehicle_documents', 'truck_documents', 'employee_documents']) {
        try {
          const docColRow = db.prepare("SELECT fields FROM _collections WHERE name=?").get(docColName);
          if (docColRow && docColRow.fields) {
            const fields = JSON.parse(docColRow.fields);
            let updated = false;
            for (const f of fields) {
              if (f && f.type === 'file') {
                const existing = Array.isArray(f.thumbs) ? f.thumbs : [];
                const merged = Array.from(new Set([...existing, ...DOC_VIEW_THUMBS]));
                if (merged.length !== existing.length) {
                  f.thumbs = merged;
                  updated = true;
                }
              }
            }
            if (updated) {
              db.prepare("UPDATE _collections SET fields = ? WHERE name=?").run(JSON.stringify(fields), docColName);
              logger.info(`✅ PocketBase _collections schema updated with lightweight viewing thumbs for ${docColName}!`);
            }
          }
        } catch (docThumbErr) {
          logger.warn(`Notice updating ${docColName} thumbs schema: ${docThumbErr.message}`);
        }
      }

      // Ensure PocketBase clients collection schema allows Broker in client_type
      try {
        const clientRow = db.prepare("SELECT fields FROM _collections WHERE name='clients'").get();
        if (clientRow && clientRow.fields) {
          const fields = JSON.parse(clientRow.fields);
          const ctField = fields.find(f => f.name === 'client_type');
          if (ctField && Array.isArray(ctField.values) && !ctField.values.includes('Broker')) {
            const required = ['Broker', '3PL Broker', 'Direct Client', 'E-Commerce', 'Pharma', 'FMCG', 'Retail', 'Company', 'Individual', 'Distributor', 'Retailer'];
            for (const req of required) {
              if (!ctField.values.includes(req)) ctField.values.push(req);
            }
            db.prepare("UPDATE _collections SET fields = ? WHERE name='clients'").run(JSON.stringify(fields));
            logger.info("✅ PocketBase _collections schema updated with Broker in clients.client_type!");
          }
        }
      } catch (clientColErr) {
        logger.warn(`Notice updating clients client_type schema: ${clientColErr.message}`);
      }

      db.close();
    } catch (_) {}

    try {
      const { execSync } = await import('node:child_process');
      const jsonStr = execSync(`sqlite3 "${dbFilePath}" "SELECT fields FROM _collections WHERE name='clients';"`, { encoding: 'utf8' }).trim();
      if (jsonStr) {
        const fields = JSON.parse(jsonStr);
        const ctField = fields.find(f => f.name === 'client_type');
        if (ctField && Array.isArray(ctField.values) && !ctField.values.includes('Broker')) {
          const required = ['Broker', '3PL Broker', 'Direct Client', 'E-Commerce', 'Pharma', 'FMCG', 'Retail', 'Company', 'Individual', 'Distributor', 'Retailer'];
          for (const req of required) {
            if (!ctField.values.includes(req)) ctField.values.push(req);
          }
          const escaped = JSON.stringify(fields).replace(/'/g, "''");
          execSync(`sqlite3 "${dbFilePath}" "UPDATE _collections SET fields='${escaped}' WHERE name='clients'; PRAGMA wal_checkpoint(TRUNCATE);"`, { stdio: 'pipe' });
          logger.info("✅ Ensured PocketBase clients collection includes Broker in client_type via sqlite3 CLI!");
        }
      }
    } catch (_) {}

    const { execSync } = await import('node:child_process');
    const queries = [
      "CREATE INDEX IF NOT EXISTS idx_trucks_seq ON trucks(truck_sequence);",
      "CREATE INDEX IF NOT EXISTS idx_trucks_num ON trucks(truck_number);",
      "CREATE INDEX IF NOT EXISTS idx_employees_num ON employees(employee_number);",
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_employees_code_unique ON employees(employee_code) WHERE employee_code != '' AND employee_code IS NOT NULL;",
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_driver_accounts_emp_id ON driver_app_accounts(employee_id);",
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_driver_accounts_emp_code ON driver_app_accounts(employee_code);",
      "CREATE INDEX IF NOT EXISTS idx_trip_logs_truck ON trip_logs(truck_id, start_date);",
      "CREATE INDEX IF NOT EXISTS idx_expenses_trip ON expenses(trip_id, date);",
      "CREATE INDEX IF NOT EXISTS idx_attendance_emp ON attendance(staff_member, date);"
    ];
    for (const q of queries) {
      try {
        execSync(`sqlite3 "${dbFilePath}" "${q}"`, { stdio: 'pipe' });
      } catch (_) {}
    }

    // Ensure PocketBase trip_logs collection in memory has 'Arrived at Delivery Location' and detention fields
    try {
      const { default: pb } = await import('./utils/pocketbaseClient.js');
      const col = await pb.collections.getOne('trip_logs').catch(() => null);
      if (col && Array.isArray(col.fields)) {
        let changed = false;
        const statusField = col.fields.find(f => f.name === 'trip_status');
        if (statusField && Array.isArray(statusField.values)) {
          const desired = [
            'Upcoming', 'Vehicle Assigned', 'Arrived at Dock', 'Loading in Progress',
            'Dispatched', 'In Transit', 'Arrived at Delivery Location', 'Reached Delivery Docket',
            'Unloading in Progress', 'Delivered', 'Completed', 'Delayed / Breakdown', 'Cancelled'
          ];
          for (const d of desired) {
            if (!statusField.values.includes(d)) {
              statusField.values.push(d);
              changed = true;
            }
          }
        }
        const detentionFields = [
          { name: 'delivery_dock_arrival_time', type: 'text', id: 'txt_del_dock_arr', help: 'Timestamp when vehicle arrived at delivery dock' },
          { name: 'free_detention_hours', type: 'number', id: 'num_free_det_hrs', help: 'Agreed free unloading grace hours' },
          { name: 'detention_rate_per_hour', type: 'number', id: 'num_det_rate_hr', help: 'Hourly detention demurrage rate in INR' },
          { name: 'detention_hours', type: 'number', id: 'num_det_hrs_tot', help: 'Calculated billable detention hours' },
          { name: 'detention_amount', type: 'number', id: 'num_det_amt_tot', help: 'Calculated billable detention charge in INR' },
          { name: 'detention_status', type: 'text', id: 'txt_det_status_flag', help: 'Status of dock detention' },
          { name: 'tracking_token', type: 'text', id: 'txt_tr_token_sec', help: 'Cryptographic secure token for tracking' },
          { name: 'lr_file_url', type: 'text', id: 'txt_lr_file_url', help: 'LR document URL or data URI' },
          { name: 'invoice_number', type: 'text', id: 'txt_invoice_num', help: 'Commercial invoice number' },
          { name: 'invoice_value', type: 'number', id: 'num_invoice_val', help: 'Commercial invoice value' },
          { name: 'invoice_file_url', type: 'text', id: 'txt_invoice_file_url', help: 'Commercial invoice document URL or data URI' },
          { name: 'eway_bill_number', type: 'text', id: 'txt_eway_num', help: 'E-Way bill number' },
          { name: 'eway_bill_no', type: 'text', id: 'txt_eway_no', help: 'E-Way bill number alias' },
          { name: 'eway_expiry_date', type: 'text', id: 'txt_eway_exp', help: 'E-Way bill expiry date' },
          { name: 'eway_bill_file_url', type: 'text', id: 'txt_eway_file_url', help: 'E-Way bill document URL or data URI' },
          { name: 'delivery_deadline', type: 'text', id: 'txt_deliv_deadline', help: 'Delivery SLA deadline' },
          { name: 'late_delivery_reason', type: 'text', id: 'txt_late_reason', help: 'Late delivery reason' },
          { name: 'is_sealed', type: 'bool', id: 'bool_is_sealed', help: 'Container sealed flag' },
          { name: 'seal_number', type: 'text', id: 'txt_seal_num', help: 'Container seal number' },
          { name: 'seal_numbers', type: 'json', id: 'json_seal_nums', help: 'Container seal numbers array' },
          { name: 'seal_photo_url', type: 'text', id: 'txt_seal_photo_url', help: 'Seal photo URL or data URI' },
          { name: 'gps_tracking_link', type: 'text', id: 'txt_gps_link', help: 'Live GPS tracking link' },
          { name: 'gps_validity_days', type: 'number', id: 'num_gps_days', help: 'GPS link validity in days' },
          { name: 'gps_link_expiry', type: 'text', id: 'txt_gps_exp', help: 'GPS link expiry timestamp' },
          { name: 'origin_location_id', type: 'text', id: 'txt_orig_loc_id', help: 'Linked Locations Directory pickup pin ID' },
          { name: 'destination_location_id', type: 'text', id: 'txt_dest_loc_id', help: 'Linked Locations Directory delivery pin ID' },
          { name: 'origin_location_name', type: 'text', id: 'txt_orig_loc_name', help: 'Linked pickup pin name' },
          { name: 'destination_location_name', type: 'text', id: 'txt_dest_loc_name', help: 'Linked delivery pin name' },
          { name: 'start_location_map_link', type: 'text', id: 'txt_start_map_link', help: 'Pickup Google Maps link' },
          { name: 'end_location_map_link', type: 'text', id: 'txt_end_map_link', help: 'Delivery Google Maps link' },
          { name: 'origin_lat', type: 'number', id: 'num_orig_lat', help: 'Pickup pin latitude' },
          { name: 'origin_lng', type: 'number', id: 'num_orig_lng', help: 'Pickup pin longitude' },
          { name: 'destination_lat', type: 'number', id: 'num_dest_lat', help: 'Delivery pin latitude' },
          { name: 'destination_lng', type: 'number', id: 'num_dest_lng', help: 'Delivery pin longitude' },
          { name: 'loading_supervisor_phone', type: 'text', id: 'txt_load_sup_phone', help: 'Pickup gate/supervisor phone' },
          { name: 'unloading_supervisor_phone', type: 'text', id: 'txt_unload_sup_phone', help: 'Delivery gate/supervisor phone' },
          { name: 'loading_gate_notes', type: 'text', id: 'txt_load_gate_notes', help: 'Pickup gate notes' },
          { name: 'unloading_gate_notes', type: 'text', id: 'txt_unload_gate_notes', help: 'Delivery gate notes' },
          { name: 'shiprocket_order_id', type: 'text', id: 'txt_sr_order_id', help: 'Shiprocket order ID for POD courier' },
          { name: 'shiprocket_shipment_id', type: 'text', id: 'txt_sr_ship_id', help: 'Shiprocket shipment ID for POD courier' },
          { name: 'shiprocket_awb', type: 'text', id: 'txt_sr_awb', help: 'Shiprocket AWB tracking code' },
          { name: 'shiprocket_courier_name', type: 'text', id: 'txt_sr_courier', help: 'Shiprocket assigned courier partner' },
          { name: 'shiprocket_label_url', type: 'text', id: 'txt_sr_label_url', help: 'Shiprocket shipping label PDF URL' },
          { name: 'shiprocket_last_status', type: 'text', id: 'txt_sr_last_status', help: 'Latest Shiprocket webhook tracking status' },
          { name: 'lr_charges', type: 'number', id: 'num_lr_charges', help: 'LR / Bilty charges in INR' },
          { name: 'lr_paid_by', type: 'text', id: 'txt_lr_paid_by', help: 'Who pays LR charges: client | company | reimburse' },
          { name: 'broker_paid_by', type: 'text', id: 'txt_brk_paid_by', help: 'Who pays broker commission: client | company | reimburse' },
          { name: 'loading_payment_proof', type: 'file', id: 'file_load_proof', help: 'Loading / Hamali payment proof attachment' },
          { name: 'unloading_payment_proof', type: 'file', id: 'file_unload_proof', help: 'Unloading / Hamali payment proof attachment' },
          { name: 'broker_payment_proof', type: 'file', id: 'file_brk_proof', help: 'Broker commission payment proof attachment' },
          { name: 'lr_payment_proof', type: 'file', id: 'file_lr_proof', help: 'LR / Bilty payment proof attachment' }
        ];
        for (const df of detentionFields) {
          const existing = col.fields.find(f => f.name === df.name);
          if (!existing) {
            if (df.type === 'file') {
              col.fields.push({
                help: df.help,
                hidden: false,
                id: df.id,
                maxSelect: 1,
                maxSize: 15728640,
                mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'],
                name: df.name,
                presentable: false,
                protected: false,
                required: false,
                system: false,
                thumbs: [],
                type: 'file'
              });
            } else if (df.type === 'number') {
              col.fields.push({
                help: df.help,
                hidden: false,
                id: df.id,
                max: null,
                min: null,
                name: df.name,
                onlyInt: false,
                presentable: false,
                required: false,
                system: false,
                type: 'number'
              });
            } else {
              col.fields.push({
                autogeneratePattern: '',
                help: df.help,
                hidden: false,
                id: df.id,
                max: df.type === 'text' ? 0 : null,
                min: null,
                name: df.name,
                pattern: '',
                presentable: false,
                required: false,
                system: false,
                type: df.type
              });
            }
            changed = true;
          } else if (df.type === 'text' && existing.max && existing.max > 0) {
            existing.max = 0;
            changed = true;
          }
        }
        if (changed) {
          await pb.collections.update('trip_logs', { fields: col.fields });
          logger.info("✅ PocketBase trip_logs collection verified and updated with Arrived at Delivery Location, detention, LR charges, broker_paid_by & proof fields!");
          try { triggerDebouncedCloudSync(4000); } catch (_) {}
        }
      }
    } catch (pbColErr) {
      logger.warn(`Notice syncing trip_logs collection via PocketBase SDK: ${pbColErr.message} ${JSON.stringify(pbColErr?.data || {})}`);
    }

    logger.info('⚡ Performance database indexes & driver auth schemas initialized successfully!');
  } catch (err) {
    logger.warn(`Index initialization notice: ${err.message}`);
  }
};

const uploadDatabaseToSupabase = async (dbFilePath) => {
  const isSyncEnabled = process.env.NODE_ENV === 'production' || process.env.ENABLE_SUPABASE_SYNC === 'true';
  if (!isSyncEnabled) {
    logger.info('⚠️ Non-production environment. Database upload to Supabase is disabled.');
    return false;
  }
  const tempPath = `${dbFilePath}.upload_temp`;
  try {
    if (!fs.existsSync(dbFilePath)) return false;

    if (fs.existsSync(tempPath)) {
      try { fs.unlinkSync(tempPath); } catch (_) {}
    }

    // 🛡️ Ensure WAL transactions are fully captured via SQLite CLI or VACUUM INTO snapshot
    let snapshotSuccess = false;
    const normDb = dbFilePath.replace(/\\/g, '/');
    const normTemp = tempPath.replace(/\\/g, '/').replace(/'/g, "''");

    // 1. Primary Method: Use sqlite3 CLI (pre-installed on Render Linux)
    try {
      const { execSync } = await import('node:child_process');
      // Force TRUNCATE checkpoint so WAL is completely drained into data.db
      execSync(`sqlite3 "${normDb}" "PRAGMA wal_checkpoint(TRUNCATE);"`, { stdio: 'pipe' });
      // Create clean atomic snapshot using VACUUM INTO
      execSync(`sqlite3 "${normDb}" "VACUUM INTO '${normTemp}';"`, { stdio: 'pipe' });
      if (fs.existsSync(tempPath) && fs.statSync(tempPath).size > 500000) {
        snapshotSuccess = true;
        logger.info(`✅ sqlite3 CLI successfully checkpointed WAL and created clean snapshot (${fs.statSync(tempPath).size} bytes)`);
      }
    } catch (_cliErr) {
      logger.warn(`sqlite3 CLI snapshot notice: ${_cliErr.message}, trying node:sqlite fallback`);
    }

    // 2. Secondary Fallback: Use DatabaseSync if available
    if (!snapshotSuccess) {
      try {
        const { DatabaseSync } = await import('node:sqlite');
        const _cDb = new DatabaseSync(dbFilePath);
        try { _cDb.exec('PRAGMA wal_checkpoint(TRUNCATE);'); } catch (_) {}
        _cDb.exec(`VACUUM INTO '${normTemp}'`);
        _cDb.close();
        if (fs.existsSync(tempPath) && fs.statSync(tempPath).size > 500000) {
          snapshotSuccess = true;
          logger.info(`✅ node:sqlite successfully created clean snapshot (${fs.statSync(tempPath).size} bytes)`);
        }
      } catch (_vErr) {
        logger.warn(`DatabaseSync notice: ${_vErr.message}, falling back to file copy`);
      }
    }

    if (!snapshotSuccess || !fs.existsSync(tempPath)) {
      fs.copyFileSync(dbFilePath, tempPath);
    }
    const fileBuffer = fs.readFileSync(tempPath);

    // 🛡️ STRICT ANTI-WIPEOUT SAFETY GUARD 1: File size minimum (500 KB)
    if (fileBuffer.byteLength < 500000) {
      logger.warn(`🛑 ANTI-WIPEOUT GUARD: Local database file size is too small (${fileBuffer.byteLength} bytes). Aborting cloud upload.`);
      try { fs.unlinkSync(tempPath); } catch (e) {}
      return false;
    }

    // 🛡️ STRICT ANTI-WIPEOUT SAFETY GUARD 2: Record count integrity check via sqlite3 CLI
    let checkPassed = true;
    try {
      const { execSync } = await import('node:child_process');
      const normTempForCheck = tempPath.replace(/\\/g, '/');
      const countsRaw = execSync(`sqlite3 "${normTempForCheck}" "SELECT (SELECT COUNT(*) FROM trip_logs), (SELECT COUNT(*) FROM expenses);"`, { stdio: 'pipe', encoding: 'utf8' }).trim();
      const [tripCount, expenseCount] = countsRaw.split('|').map(Number);
      if (tripCount < 10 || expenseCount < 10) {
        logger.error(`🛑 CRITICAL ANTI-WIPEOUT GUARD: Local DB has missing records (trips: ${tripCount}, expenses: ${expenseCount}). ABORTING UPLOAD TO PRESERVE CLOUD BACKUP!`);
        checkPassed = false;
      } else {
        logger.info(`🛡️ Integrity guard passed: ${tripCount} trips, ${expenseCount} expenses.`);
      }
    } catch (cliCountErr) {
      // Fallback to node:sqlite if available
      try {
        const { DatabaseSync } = await import('node:sqlite');
        const testDb = new DatabaseSync(tempPath);
        const tripCount = testDb.prepare("SELECT COUNT(*) as c FROM trip_logs").get()?.c || 0;
        const expenseCount = testDb.prepare("SELECT COUNT(*) as c FROM expenses").get()?.c || 0;
        testDb.close();
        if (tripCount < 10 || expenseCount < 10) {
          logger.error(`🛑 CRITICAL ANTI-WIPEOUT GUARD: Local DB has missing records (trips: ${tripCount}, expenses: ${expenseCount}). ABORTING UPLOAD TO PRESERVE CLOUD BACKUP!`);
          checkPassed = false;
        }
      } catch (dbCheckErr) {
        checkPassed = true;
      }
    }

    if (!checkPassed) {
      try { fs.unlinkSync(tempPath); } catch (e) {}
      return false;
    }

    try { fs.unlinkSync(tempPath); } catch (e) {}

    // 📦 ULTRA-LOW BANDWIDTH: GZIP compress database level 9 (shrinks 2.4 MB down to ~296 KB)
    const { gzipSync } = await import('node:zlib');
    const compressedBuffer = gzipSync(fileBuffer, { level: 9 });
    logger.info(`📦 GZIP: compressed ${fileBuffer.byteLength} bytes to ${compressedBuffer.byteLength} bytes (${(compressedBuffer.byteLength / 1024).toFixed(1)} KB, 87% savings) for minimal outbound traffic.`);

    // 🛡️ ZERO-WASTE BANDWIDTH GUARD: Compare SHA-256 hash of compressed payload
    const { createHash } = await import('node:crypto');
    const currentHash = createHash('sha256').update(compressedBuffer).digest('hex');
    if (global._lastUploadedDbHash === currentHash) {
      global.lastBackupError = null;
      logger.info(`⚡ [Zero-Bandwidth] Database hash unchanged (${currentHash.slice(0, 8)}). Skipping redundant cloud upload.`);
      return true;
    }

    let uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/data.db.gz`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/gzip',
        'x-upsert': 'true'
      },
      body: compressedBuffer
    });

    if (!uploadRes.ok) {
      uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/data.db.gz`, {
        method: 'PUT',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/gzip'
        },
        body: compressedBuffer
      });
    }

    if (uploadRes.ok) {
      global.lastBackupError = null;
      global._lastUploadedDbHash = currentHash;
      logger.info(`✅ Ultra-low bandwidth backup (${(compressedBuffer.byteLength / 1024).toFixed(1)} KB) synced to Supabase Storage!`);
      try {
        await uploadDailyHistoryBackup(compressedBuffer);
      } catch (historyErr) {
        logger.warn(`⚠️ Daily history backup notice: ${historyErr.message}`);
      }
      return true;
    } else {
      global.lastBackupError = `Upload failed: ${uploadRes.status} ${uploadRes.statusText}`;
      logger.error(`❌ Failed to sync database backup to Supabase: ${uploadRes.statusText}`);
      return false;
    }
  } catch (err) {
    global.lastBackupError = `Exception: ${err.message}`;
    logger.error(`❌ Error uploading database backup to Supabase: ${err.message}`);
    return false;
  }
};

const DELETED_RECRUITMENT_FILE_PATH = path.join(process.cwd(), 'deleted_driver_applications.json');

const getDeletedApplicationIds = () => {
  try {
    if (fs.existsSync(DELETED_RECRUITMENT_FILE_PATH)) {
      const raw = fs.readFileSync(DELETED_RECRUITMENT_FILE_PATH, 'utf8');
      const list = JSON.parse(raw);
      if (Array.isArray(list)) return new Set(list);
    }
  } catch (e) {}
  return new Set();
};

const addDeletedApplicationId = (id) => {
  try {
    const set = getDeletedApplicationIds();
    set.add(String(id).trim());
    fs.writeFileSync(DELETED_RECRUITMENT_FILE_PATH, JSON.stringify(Array.from(set), null, 2), 'utf8');
  } catch (e) {}
};

global.getDeletedApplicationIds = getDeletedApplicationIds;
global.addDeletedApplicationId = addDeletedApplicationId;

const downloadRecruitmentStoreFromSupabase = async () => {
  const storePath = path.join(process.cwd(), 'driver_applications_store.json');
  try {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/backups/driver_applications_store.json`, {
      headers: { 
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      }
    });

    if (res.ok) {
      const text = await res.text();
      let remoteList = [];
      try { remoteList = JSON.parse(text); } catch (e) {}

      if (Array.isArray(remoteList)) {
        let localList = [];
        if (fs.existsSync(storePath)) {
          try {
            localList = JSON.parse(fs.readFileSync(storePath, 'utf8'));
          } catch (e) {}
        }

        const deletedIds = getDeletedApplicationIds();

        // Merge local & remote records cleanly without resurrecting deleted applications
        const mergedMap = new Map();
        [...remoteList, ...localList].forEach(item => {
          if (item && item.id && !deletedIds.has(item.id)) {
            const existing = mergedMap.get(item.id);
            mergedMap.set(item.id, { ...(existing || {}), ...item });
          }
        });

        const mergedList = Array.from(mergedMap.values());
        fs.writeFileSync(storePath, JSON.stringify(mergedList, null, 2), 'utf8');
        logger.info(`✅ Restored & Merged ${mergedList.length} recruitment applications from Supabase Cloud Backup!`);
        return true;
      }
    }
  } catch (e) {
    logger.warn(`⚠️ Failed to download driver_applications_store.json from Supabase: ${e.message}`);
  }
  return false;
};

const uploadRecruitmentStoreToSupabase = async (options = {}) => {
  const storePath = path.join(process.cwd(), 'driver_applications_store.json');
  try {
    if (!fs.existsSync(storePath)) return false;
    const rawContent = fs.readFileSync(storePath, 'utf8');
    let localList = [];
    try { localList = JSON.parse(rawContent); } catch (e) {}

    const deletedIds = getDeletedApplicationIds();
    localList = (Array.isArray(localList) ? localList : []).filter(item => item && item.id && !deletedIds.has(item.id));

    // Allow upload if options.force is true (explicit deletion), otherwise safeguard
    if ((!Array.isArray(localList) || localList.length === 0) && !options?.force) {
      logger.warn(`🛑 ANTI-WIPEOUT GUARD: Local recruitment store has 0 items. Aborting cloud upload to preserve backup!`);
      return false;
    }

    const jsonContent = JSON.stringify(localList);
    const { createHash } = await import('node:crypto');
    const contentHash = createHash('sha256').update(jsonContent).digest('hex');
    if (global._lastRecruitmentHash === contentHash && !options?.force) {
      return true; // Skip unchanged upload to conserve outbound bandwidth
    }

    const storeBuffer = Buffer.from(jsonContent, 'utf8');

    let uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/driver_applications_store.json`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'x-upsert': 'true'
      },
      body: storeBuffer
    });

    if (!uploadRes.ok) {
      uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/driver_applications_store.json`, {
        method: 'PUT',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json'
        },
        body: storeBuffer
      });
    }

    if (uploadRes.ok) {
      global._lastRecruitmentHash = contentHash;
      logger.info(`✅ Recruitment Applications backup (${localList.length} records, ${storeBuffer.byteLength} bytes) synced to Supabase Cloud Storage!`);
      return true;
    }
  } catch (e) {
    logger.error(`⚠️ Failed to sync driver_applications_store.json to Supabase: ${e.message}`);
  }
  return false;
};

global.uploadDatabaseToSupabase = uploadDatabaseToSupabase;
global.uploadRecruitmentStoreToSupabase = uploadRecruitmentStoreToSupabase;

// ----------------------------------------------------
// Production Bidding Intelligence & Companies Persistence Engine
// ----------------------------------------------------
const BIDS_STORE_PATH = path.join(process.cwd(), 'bids_store.json');
const BIDDING_COMPANIES_PATH = path.join(process.cwd(), 'bidding_companies.json');
const DELETED_BIDS_PATH = path.join(process.cwd(), 'deleted_bids.json');

const getDeletedBidsStore = () => {
  try {
    if (fs.existsSync(DELETED_BIDS_PATH)) {
      const data = JSON.parse(fs.readFileSync(DELETED_BIDS_PATH, 'utf8'));
      if (Array.isArray(data)) return new Set(data.map(String));
    }
  } catch (e) {}
  return new Set();
};

const saveDeletedBidsStore = (setOrArr) => {
  try {
    const arr = Array.from(setOrArr).map(String);
    fs.writeFileSync(DELETED_BIDS_PATH, JSON.stringify(arr, null, 2), 'utf8');
  } catch (e) {}
};

const syncDeletedBidsToSQLite = async (id) => {
  try {
    const { DatabaseSync } = await import('node:sqlite');
    const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
    if (!dbPath || !fs.existsSync(dbPath)) return;
    const db = new DatabaseSync(dbPath);
    db.exec(`CREATE TABLE IF NOT EXISTS deleted_bids (id TEXT PRIMARY KEY, deleted_at TEXT)`);
    db.prepare(`INSERT OR REPLACE INTO deleted_bids (id, deleted_at) VALUES (?, datetime('now'))`).run(String(id));
  } catch (e) {}
};

const isDraftOrEmptyBid = (b) => {
  if (!b) return true;
  const start = String(b.starting_point || b.origin || '').trim();
  const end = String(b.ending_point || b.destination || '').trim();
  const client = String(b.underlying_client || b.end_client || b.shipper || '').trim();
  const amount = Number(b.bidding_amount || b.quoted_amount || 0);
  const lostAt = Number(b.bidding_lost_at || 0);
  if (!end && !client && amount === 0 && lostAt === 0 && (start === 'HYD_Medchal GW' || !start)) {
    return true;
  }
  return false;
};

const getBidsStore = () => {
  try {
    const deletedSet = getDeletedBidsStore();
    if (fs.existsSync(BIDS_STORE_PATH)) {
      const data = JSON.parse(fs.readFileSync(BIDS_STORE_PATH, 'utf8'));
      if (Array.isArray(data)) {
        return data.filter(b => b && b.id && !deletedSet.has(String(b.id)) && !isDraftOrEmptyBid(b));
      }
    }
  } catch (e) {}
  return [];
};

const saveBidsStore = (list) => {
  try {
    const deletedSet = getDeletedBidsStore();
    const clean = Array.isArray(list) ? list.filter(b => b && b.id && !deletedSet.has(String(b.id)) && !isDraftOrEmptyBid(b)) : [];
    fs.writeFileSync(BIDS_STORE_PATH, JSON.stringify(clean, null, 2), 'utf8');
  } catch (e) {}
};

const getBiddingCompaniesStore = () => {
  try {
    if (fs.existsSync(BIDDING_COMPANIES_PATH)) {
      const data = JSON.parse(fs.readFileSync(BIDDING_COMPANIES_PATH, 'utf8'));
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch (e) {}
  return ["Delhivery", "Amazon", "Flipkart", "DHL"];
};

const saveBiddingCompaniesStore = (list) => {
  try {
    fs.writeFileSync(BIDDING_COMPANIES_PATH, JSON.stringify(list, null, 2), 'utf8');
  } catch (e) {}
};

const syncBidsListToSQLite = async (list) => {
  try {
    const { DatabaseSync } = await import('node:sqlite');
    const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
    if (!dbPath || !fs.existsSync(dbPath)) return;
    const db = new DatabaseSync(dbPath);
    db.exec(`CREATE TABLE IF NOT EXISTS deleted_bids (id TEXT PRIMARY KEY, deleted_at TEXT)`);
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO bids (
        id, date, bid_date, client_name, counterparty, role, underlying_client,
        bidding_type, bid_type, vehicle_type, truck_type, bidding_amount,
        quoted_amount, quoted_rate, bidding_lost_at, actual_winning_rate,
        trip_detail, starting_point, origin, ending_point, destination,
        no_of_stops, route_map, status, result, distance_km, payload_tons,
        trips_count, monthly_trips, contract_ref, notes, updated
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, datetime('now')
      )
    `);
    const deletedSet = getDeletedBidsStore();
    for (const b of list) {
      if (!b || !b.id || deletedSet.has(String(b.id))) continue;
      try {
        stmt.run(
          String(b.id),
          b.date || b.bid_date || '',
          b.bid_date || b.date || '',
          b.client_name || b.counterparty || 'Delhivery',
          b.counterparty || b.client_name || 'Delhivery',
          b.role || 'Partner',
          b.underlying_client || b.end_client || b.shipper || '',
          b.bidding_type || b.bid_type || 'Contract',
          b.bid_type || b.bidding_type || 'Contract',
          b.vehicle_type || b.truck_type || '32FTSXL',
          b.truck_type || b.vehicle_type || '32FTSXL',
          Number(b.bidding_amount) || 0,
          Number(b.quoted_amount || b.bidding_amount) || 0,
          Number(b.quoted_rate || b.quoted_amount || b.bidding_amount) || 0,
          Number(b.bidding_lost_at) || 0,
          Number(b.actual_winning_rate) || 0,
          b.trip_detail || '1 Way',
          b.starting_point || b.origin || '',
          b.origin || b.starting_point || '',
          b.ending_point || b.destination || '',
          b.destination || b.ending_point || '',
          Number(b.no_of_stops) || 1,
          b.route_map || '',
          b.status || b.result || 'Not bidded',
          b.result || b.status || 'Not bidded',
          Number(b.distance_km) || 0,
          Number(b.payload_tons !== undefined && b.payload_tons !== null && b.payload_tons !== '' ? b.payload_tons : (b.weight || 7)) || 7,
          Number(b.trips_count) || 1,
          Number(b.monthly_trips || b.trips_count) || 1,
          b.contract_ref || '',
          b.notes || ''
        );
      } catch (err) {}
    }
  } catch (e) {}
};

const downloadBidsStoreFromSupabase = async () => {
  try {
    let remoteList = [];
    try {
      const res = await fetch(`${supabaseUrl}/storage/v1/object/backups/bids_store.json`, {
        headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
      });
      if (res.ok) {
        const text = await res.text();
        remoteList = JSON.parse(text);
      }
    } catch (e) {}

    // Also download remote deleted_bids.json
    let remoteDeleted = [];
    try {
      const resDel = await fetch(`${supabaseUrl}/storage/v1/object/backups/deleted_bids.json`, {
        headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
      });
      if (resDel.ok) {
        const textDel = await resDel.text();
        remoteDeleted = JSON.parse(textDel);
      }
    } catch (e) {}

    const deletedSet = getDeletedBidsStore();
    if (Array.isArray(remoteDeleted)) {
      remoteDeleted.forEach(id => id && deletedSet.add(String(id)));
    }

    try {
      const { DatabaseSync } = await import('node:sqlite');
      const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
      if (dbPath && fs.existsSync(dbPath)) {
        const db = new DatabaseSync(dbPath);
        db.exec(`CREATE TABLE IF NOT EXISTS deleted_bids (id TEXT PRIMARY KEY, deleted_at TEXT)`);
        const delRows = db.prepare('SELECT id FROM deleted_bids').all();
        delRows.forEach(r => r && r.id && deletedSet.add(String(r.id)));
      }
    } catch (e) {}
    saveDeletedBidsStore(deletedSet);

    const localList = getBidsStore();
    let sqliteList = [];
    try {
      const { DatabaseSync } = await import('node:sqlite');
      const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
      if (dbPath && fs.existsSync(dbPath)) {
        const db = new DatabaseSync(dbPath);
        sqliteList = db.prepare('SELECT * FROM bids').all();
      }
    } catch (e) {}

    // Three-way merge: Supabase cloud + local bids_store.json + SQLite bids
    // Always filter out any deleted bids
    const map = new Map();
    [...(Array.isArray(sqliteList) ? sqliteList : []),
     ...(Array.isArray(localList) ? localList : []),
     ...(Array.isArray(remoteList) ? remoteList : [])].forEach(item => {
      if (item && item.id && !deletedSet.has(String(item.id))) {
        map.set(item.id, { ...(map.get(item.id) || {}), ...item });
      }
    });

    const merged = Array.from(map.values());
    saveBidsStore(merged);
    await syncBidsListToSQLite(merged);
    logger.info(`✅ Bidding Intelligence persistence verified: ${merged.length} active bids (${deletedSet.size} deleted filtered out)`);
  } catch (e) {
    logger.warn(`Bids cloud download notice: ${e.message}`);
  }
};

const downloadBiddingCompaniesFromSupabase = async () => {
  try {
    let remoteList = [];
    try {
      const res = await fetch(`${supabaseUrl}/storage/v1/object/backups/bidding_companies.json`, {
        headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
      });
      if (res.ok) {
        const text = await res.text();
        remoteList = JSON.parse(text);
      }
    } catch (e) {}

    const localList = getBiddingCompaniesStore();
    const merged = Array.from(new Set([
      ...["Delhivery", "Amazon", "Flipkart", "DHL", "FR8"],
      ...(Array.isArray(localList) ? localList : []),
      ...(Array.isArray(remoteList) ? remoteList : [])
    ])).filter(Boolean);

    saveBiddingCompaniesStore(merged);
    logger.info(`✅ Custom bidding companies verified: ${merged.length} companies active!`);
  } catch (e) {}
};

const uploadBidsStoreToSupabase = async (options = {}) => {
  try {
    const deletedSet = getDeletedBidsStore();
    let list = getBidsStore().filter(b => b && b.id && !deletedSet.has(String(b.id)));
    // Also include any records in SQLite that are not deleted
    try {
      const { DatabaseSync } = await import('node:sqlite');
      const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
      if (dbPath && fs.existsSync(dbPath)) {
        const db = new DatabaseSync(dbPath);
        const sq = db.prepare('SELECT * FROM bids').all();
        const map = new Map();
        [...sq, ...list].forEach(b => {
          if (b && b.id && !deletedSet.has(String(b.id))) {
            map.set(b.id, { ...(map.get(b.id) || {}), ...b });
          }
        });
        list = Array.from(map.values());
        saveBidsStore(list);
      }
    } catch (e) {}

    const jsonContent = JSON.stringify(list);
    const { createHash } = await import('node:crypto');
    const contentHash = createHash('sha256').update(jsonContent).digest('hex');

    const delArr = Array.from(deletedSet);
    const delJson = JSON.stringify(delArr);
    const delHash = createHash('sha256').update(delJson).digest('hex');

    if (global._lastBidsHash === contentHash && global._lastDeletedBidsHash === delHash && !options?.force) {
      return true; // Skip unchanged upload to conserve outbound bandwidth
    }

    let bidsUploaded = false;
    if (global._lastBidsHash !== contentHash || options?.force) {
      const buf = Buffer.from(jsonContent, 'utf8');
      let res = await fetch(`${supabaseUrl}/storage/v1/object/backups/bids_store.json`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          'x-upsert': 'true'
        },
        body: buf
      });

      if (!res.ok) {
        res = await fetch(`${supabaseUrl}/storage/v1/object/backups/bids_store.json`, {
          method: 'PUT',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json'
          },
          body: buf
        });
      }
      if (res.ok) {
        global._lastBidsHash = contentHash;
        bidsUploaded = true;
      }
    } else {
      bidsUploaded = true;
    }

    // Upload deleted_bids.json only if changed
    if (global._lastDeletedBidsHash !== delHash || options?.force) {
      try {
        const delBuf = Buffer.from(delJson, 'utf8');
        let delRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/deleted_bids.json`, {
          method: 'POST',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
            'x-upsert': 'true'
          },
          body: delBuf
        });
        if (!delRes.ok) {
          delRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/deleted_bids.json`, {
            method: 'PUT',
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
              'Content-Type': 'application/json'
            },
            body: delBuf
          });
        }
        if (delRes.ok) {
          global._lastDeletedBidsHash = delHash;
        }
      } catch (e) {}
    }

    if (bidsUploaded) {
      logger.info(`✅ Bidding logs (${list.length} active bids, ${deletedSet.size} deleted) backed up to Supabase!`);
      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
};

const uploadBiddingCompaniesToSupabase = async (options = {}) => {
  try {
    const list = getBiddingCompaniesStore();
    const jsonContent = JSON.stringify(list);
    const { createHash } = await import('node:crypto');
    const contentHash = createHash('sha256').update(jsonContent).digest('hex');
    if (global._lastCompaniesHash === contentHash && !options?.force) {
      return true;
    }
    const buf = Buffer.from(jsonContent, 'utf8');
    let res = await fetch(`${supabaseUrl}/storage/v1/object/backups/bidding_companies.json`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'x-upsert': 'true'
      },
      body: buf
    });
    if (!res.ok) {
      res = await fetch(`${supabaseUrl}/storage/v1/object/backups/bidding_companies.json`, {
        method: 'PUT',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json'
        },
        body: buf
      });
    }
    if (res.ok) {
      global._lastCompaniesHash = contentHash;
    }
    return res.ok;
  } catch (e) {
    return false;
  }
};

const uploadQuotesStoreToSupabase = async (options = {}) => {
  try {
    const qPath = path.join(process.cwd(), 'quotes_store.json');
    if (!fs.existsSync(qPath)) return false;
    const buf = fs.readFileSync(qPath);
    const { createHash } = await import('node:crypto');
    const contentHash = createHash('sha256').update(buf).digest('hex');
    if (global._lastQuotesHash === contentHash && !options?.force) {
      return true;
    }
    let res = await fetch(`${supabaseUrl}/storage/v1/object/backups/quotes_store.json`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'x-upsert': 'true'
      },
      body: buf
    });
    if (!res.ok) {
      await fetch(`${supabaseUrl}/storage/v1/object/backups/quotes_store.json`, {
        method: 'PUT',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json'
        },
        body: buf
      });
    }
    if (res.ok) {
      global._lastQuotesHash = contentHash;
    }
    return true;
  } catch (e) {
    return false;
  }
};

const downloadQuotesStoreFromSupabase = async () => {
  try {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/backups/quotes_store.json`, {
      headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
    });
    if (res.ok) {
      const text = await res.text();
      const remoteList = JSON.parse(text);
      if (Array.isArray(remoteList) && remoteList.length > 0) {
        const qPath = path.join(process.cwd(), 'quotes_store.json');
        let localList = [];
        try {
          if (fs.existsSync(qPath)) localList = JSON.parse(fs.readFileSync(qPath, 'utf8'));
        } catch (e) {}
        const map = new Map();
        [...localList, ...remoteList].forEach(q => {
          if (q && (q.quote_number || q.id)) map.set(q.quote_number || q.id, q);
        });
        fs.writeFileSync(qPath, JSON.stringify(Array.from(map.values()), null, 2), 'utf8');
        logger.info(`✅ Quotes persistence verified: ${map.size} quotes synchronized from Supabase!`);
      }
    }
  } catch (e) {}
};

global.downloadBidsStoreFromSupabase = downloadBidsStoreFromSupabase;
global.downloadBiddingCompaniesFromSupabase = downloadBiddingCompaniesFromSupabase;
global.uploadBidsStoreToSupabase = uploadBidsStoreToSupabase;
global.uploadBiddingCompaniesToSupabase = uploadBiddingCompaniesToSupabase;
global.uploadQuotesStoreToSupabase = uploadQuotesStoreToSupabase;
global.downloadQuotesStoreFromSupabase = downloadQuotesStoreFromSupabase;


// ── Continuous Real-Time Cloud Auto-Sync Engine ──
let _cloudSyncDebounceTimer = null;
let _lastCloudSyncMtime = 0;
let _isCloudSyncing = false;
let _hasUnsyncedChanges = false;

let _lastSyncTimestamp = 0;
const MIN_SYNC_COOLDOWN_MS = 60 * 1000; // 60s cooldown to batch high-frequency operations & protect bandwidth

const triggerDebouncedCloudSync = (delayMs = 4000) => {
  if (global.isShuttingDown || global.isRestoringBackup) return;
  _hasUnsyncedChanges = true;
  if (_cloudSyncDebounceTimer) clearTimeout(_cloudSyncDebounceTimer);

  _cloudSyncDebounceTimer = setTimeout(async () => {
    if (_isCloudSyncing || !global.dbFilePath || !fs.existsSync(global.dbFilePath)) return;

    // Cooldown check: prevent rapid repeated uploads
    const now = Date.now();
    const elapsed = now - _lastSyncTimestamp;
    if (elapsed < MIN_SYNC_COOLDOWN_MS) {
      _cloudSyncDebounceTimer = setTimeout(() => {
        triggerDebouncedCloudSync(2000);
      }, MIN_SYNC_COOLDOWN_MS - elapsed);
      return;
    }

    try {
      _isCloudSyncing = true;
      const stat = fs.statSync(global.dbFilePath);
      logger.info(`🔄 Auto-Sync: compressing & uploading database to Supabase Cloud Storage (${stat.size} bytes)...`);
      const ok = await uploadDatabaseToSupabase(global.dbFilePath);
      if (ok) {
        _lastCloudSyncMtime = stat.mtimeMs;
        _lastSyncTimestamp = Date.now();
        _hasUnsyncedChanges = false;
        logger.info('✅ Auto-Sync: database backup successfully synchronized to Supabase!');
        // Only sync newly added storage files (receipts/docs) incrementally
        if (global.storageDir && fs.existsSync(global.storageDir) && typeof uploadNewStorageToSupabase === 'function') {
          await uploadNewStorageToSupabase(global.storageDir);
        }
        if (typeof uploadRecruitmentStoreToSupabase === 'function') {
          await uploadRecruitmentStoreToSupabase().catch(() => {});
        }
        if (typeof uploadBidsStoreToSupabase === 'function') {
          await uploadBidsStoreToSupabase().catch(() => {});
        }
        if (typeof uploadBiddingCompaniesToSupabase === 'function') {
          await uploadBiddingCompaniesToSupabase().catch(() => {});
        }
        if (typeof uploadQuotesStoreToSupabase === 'function') {
          await uploadQuotesStoreToSupabase().catch(() => {});
        }
      }
      if (typeof orgService.uploadOrgStoreToSupabase === 'function') {
        await orgService.uploadOrgStoreToSupabase().catch(() => {});
      }
    } catch (syncErr) {
      logger.warn(`⚠️ Auto-Sync background warning: ${syncErr.message}`);
    } finally {
      _isCloudSyncing = false;
    }
  }, delayMs);
};

global.triggerDebouncedCloudSync = triggerDebouncedCloudSync;

// Auto-restore recruitment & bidding & quotes data stores on boot (orgStore hydrates cleanly post-listen)
downloadRecruitmentStoreFromSupabase().catch(() => {});
downloadBidsStoreFromSupabase().catch(() => {});
downloadBiddingCompaniesFromSupabase().catch(() => {});
downloadQuotesStoreFromSupabase().catch(() => {});
setTimeout(() => {
  orgService.downloadOrgStoreFromSupabase().catch(() => {});
}, 8000).unref();

const pruneOldLocalBackups = (dbFilePath) => {
  try {
    const backupsDir = path.join(path.dirname(dbFilePath), 'backups');
    if (!fs.existsSync(backupsDir)) return;
    
    const files = fs.readdirSync(backupsDir);
    const now = Date.now();
    const maxAgeMs = 14 * 24 * 60 * 60 * 1000; // 14 days
    
    files.forEach(f => {
      const filePath = path.join(backupsDir, f);
      const stat = fs.statSync(filePath);
      if (now - stat.mtimeMs > maxAgeMs) {
        fs.unlinkSync(filePath);
        logger.info(`🗑️ Pruned old local backup file: ${f}`);
      }
    });
  } catch (err) {
    logger.error('Failed to prune old local backups:', err.message);
  }
};

let _syncStarted = false;
const watchAndSyncDatabase = (dbFilePath) => {
  if (_syncStarted) return; // Only register once across PocketBase restarts
  _syncStarted = true;
  logger.info('👁️ Continuous Cloud Database Sync registered (real-time debounced + 3-min periodic + shutdown sync)');

  // 🛡️ Zero Idle Traffic Engine:
  // All periodic intervals, self-ping heartbeats, and background upload timers have been
  // completely removed. When the user is not actively submitting data, ZERO outbound requests
  // are made. Render goes to sleep after 15 minutes of inactivity (consuming 0 bits of data).
  // When an expense or record IS added, mutation-driven debounced sync handles the backup in ~296 KB.

  // ── Strategy 2.5: Local Rolling Auto-Backups every 12 hours ──
  const runRollingBackup = () => {
    try {
      const backupsDir = path.join(path.dirname(dbFilePath), 'backups');
      fs.mkdirSync(backupsDir, { recursive: true });
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupCopyPath = path.join(backupsDir, `data.db.auto_${timestamp}.db`);
      fs.copyFileSync(dbFilePath, backupCopyPath);
      logger.info(`💾 Rolling backup: saved auto local backup ${path.basename(backupCopyPath)}`);
      pruneOldLocalBackups(dbFilePath);
    } catch (err) {
      logger.error('Failed to create rolling local backup:', err.message);
    }
  };

  // Run once immediately on boot
  runRollingBackup();
  initPermanentSequences(dbFilePath);

  // Schedule to run every 12 hours
  const LOCAL_BACKUP_MS = 12 * 60 * 60 * 1000;
  const localBackupInterval = setInterval(runRollingBackup, LOCAL_BACKUP_MS);
  if (localBackupInterval.unref) localBackupInterval.unref();

  // ── Strategy 3: Fast & Bulletproof Graceful Shutdown (Flushes WAL & Uploads DB to Supabase) ──
  const gracefulShutdownSync = async (signal) => {
    logger.info(`🛑 ${signal} received — initiating bulletproof graceful shutdown...`);
    global.isShuttingDown = true;

    if (_cloudSyncDebounceTimer) {
      clearTimeout(_cloudSyncDebounceTimer);
      _cloudSyncDebounceTimer = null;
    }

    // Terminate PocketBase cleanly and wait for it to flush WAL
    if (global.pbProcess) {
      logger.info('🛑 Closing PocketBase process to flush WAL to data.db...');
      global.pbProcess.kill('SIGTERM');
      
      // Wait up to 2 seconds for PocketBase process to exit and close locks
      await new Promise(resolve => {
        const killTimeout = setTimeout(() => {
          logger.warn('⚠️ PocketBase close timeout reached. Forcing shutdown...');
          resolve();
        }, 2000);
        
        global.pbProcess.on('close', () => {
          clearTimeout(killTimeout);
          logger.info('✅ PocketBase exited cleanly.');
          resolve();
        });
      });
    }

    // Direct SQLite WAL checkpoint to ensure all writes are committed to data.db
    try {
      const { DatabaseSync } = await import('node:sqlite');
      const _sDb = new DatabaseSync(dbFilePath);
      _sDb.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      _sDb.close();
    } catch (_) {
      try {
        const { execSync } = await import('node:child_process');
        execSync(`sqlite3 "${dbFilePath}" "PRAGMA wal_checkpoint(TRUNCATE);"`, { stdio: 'pipe' });
      } catch (_) {}
    }

    const storageDir = path.join(path.dirname(dbFilePath), 'storage');
    
    // Fast final sync: sync database and only new storage files (<2 seconds)
    try {
      await Promise.all([
        uploadDatabaseToSupabase(dbFilePath),
        uploadNewStorageToSupabase(storageDir),
        (typeof uploadRecruitmentStoreToSupabase === 'function' ? uploadRecruitmentStoreToSupabase().catch(() => {}) : Promise.resolve()),
        (typeof orgService.uploadOrgStoreToSupabase === 'function' ? orgService.uploadOrgStoreToSupabase().catch(() => {}) : Promise.resolve())
      ]);
    } catch (syncErr) {
      logger.warn(`⚠️ Graceful shutdown sync warning: ${syncErr.message}`);
    }
    
    logger.info('✅ Final DB + storage sync complete. Exiting.');
    process.exit(0);
  };

  // Remove any previously registered shutdown listeners to avoid duplicates
  process.removeAllListeners('SIGTERM');
  process.removeAllListeners('SIGINT');

  process.on('SIGTERM', () => gracefulShutdownSync('SIGTERM'));
  process.on('SIGINT',  () => gracefulShutdownSync('SIGINT'));
};

// ----------------------------------------------------
// Supabase File Storage Sync Engine
// ----------------------------------------------------
const downloadFileFromSupabase = async (remotePath, localFilePath) => {
  try {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/authenticated/backups/${remotePath}`, {
      method: 'GET',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      }
    });
    if (res.ok) {
      const buffer = await res.arrayBuffer();
      fs.mkdirSync(path.dirname(localFilePath), { recursive: true });
      fs.writeFileSync(localFilePath, Buffer.from(buffer));
      logger.info(`✓ Restored storage file: ${path.basename(localFilePath)}`);
      return true;
    }
  } catch (err) {
    logger.error(`❌ Failed to download file ${remotePath} from Supabase: ${err.message}`);
  }
  return false;
};

// List all files recursively from Supabase (handles nested folders at any depth)
const listAllSupabaseFiles = async (prefix, allFiles = []) => {
  try {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/list/backups`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ prefix, limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } })
    });
    if (!res.ok) return allFiles;
    const items = await res.json();
    if (!Array.isArray(items)) return allFiles;
    for (const item of items) {
      const itemPath = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) {
        // It's a folder — recurse into it
        await listAllSupabaseFiles(itemPath, allFiles);
      } else {
        allFiles.push(itemPath);
      }
    }
  } catch (err) {
    logger.error(`❌ Error listing Supabase folder ${prefix}: ${err.message}`);
  }
  return allFiles;
};

// Download all storage files from Supabase to local directory (ALWAYS overwrites — disk is ephemeral on Render)
const downloadFolderFromSupabase = async (prefix, localBaseDir) => {
  try {
    logger.info(`📥 Listing all storage files from Supabase under prefix: ${prefix}...`);
    const allFiles = await listAllSupabaseFiles(prefix);
    logger.info(`📦 Found ${allFiles.length} storage files to restore from Supabase.`);
    
    let restored = 0, skipped = 0;
    const concurrency = 15; // Download 15 files in parallel
    const allFilesCopy = [...allFiles];
    
    const downloadWorker = async () => {
      while (allFilesCopy.length > 0) {
        const remotePath = allFilesCopy.shift();
        if (!remotePath) continue;
        const relativePath = remotePath.substring((prefix + '/').length);
        const localFilePath = path.join(localBaseDir, relativePath);
        
        const ok = await downloadFileFromSupabase(remotePath, localFilePath);
        if (ok) restored++; else skipped++;
      }
    };

    const workers = [];
    for (let i = 0; i < Math.min(concurrency, allFiles.length); i++) {
      workers.push(downloadWorker());
    }
    await Promise.all(workers);
    
    logger.info(`✅ Storage restore complete: ${restored} files restored, ${skipped} failed.`);
  } catch (err) {
    logger.error(`❌ Error restoring storage folder from Supabase: ${err.message}`);
  }
};

// Immediately upload a single file to Supabase (used by PocketBase hooks on record save)
const uploadSingleFileToSupabase = async (localFilePath, storageDir) => {
  try {
    if (!fs.existsSync(localFilePath)) return;
    const relPath = path.relative(storageDir, localFilePath).replace(/\\/g, '/');
    const remotePath = `storage/${relPath}`;
    const fileBuffer = fs.readFileSync(localFilePath);
    const uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/${remotePath}`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'x-upsert': 'true',
        'Content-Type': 'application/octet-stream'
      },
      body: fileBuffer
    });
    if (uploadRes.ok) {
      logger.info(`⚡ Immediate sync: uploaded ${relPath} to Supabase.`);
    } else {
      logger.error(`❌ Immediate sync failed for ${relPath}: ${uploadRes.statusText}`);
    }
  } catch (err) {
    logger.error(`❌ Error in immediate file upload: ${err.message}`);
  }
};
global.uploadSingleFileToSupabase = uploadSingleFileToSupabase;

// Walk local directory tree and return a map of relativePath -> mtimeMs
const getLocalFilesRecursive = (dir, storageDir, files = {}) => {
  if (!fs.existsSync(dir)) return files;
  try {
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      try {
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          getLocalFilesRecursive(fullPath, storageDir, files);
        } else if (stat.isFile()) {
          const relativePath = path.relative(storageDir, fullPath).replace(/\\/g, '/');
          files[relativePath] = stat.mtimeMs;
        }
      } catch (statErr) {
        // Ignore files that are deleted or inaccessible during walk
      }
    }
  } catch (readErr) {
    // Ignore directory reading errors
  }
  return files;
};

const _uploadedStorageFiles = new Set();
let _storageTrackerInitialized = false;

const initStorageTracker = (storageDir) => {
  if (_storageTrackerInitialized || !fs.existsSync(storageDir)) return;
  _storageTrackerInitialized = true;
  try {
    const localFiles = getLocalFilesRecursive(storageDir, storageDir);
    Object.keys(localFiles).forEach(f => _uploadedStorageFiles.add(f));
    logger.info(`📁 Storage tracker initialized with ${_uploadedStorageFiles.size} existing local files.`);
  } catch (_) {}
};

// Incrementally upload only newly added files to Supabase to eliminate bandwidth waste
const uploadNewStorageToSupabase = async (storageDir) => {
  const isSyncEnabled = process.env.NODE_ENV === 'production' || process.env.ENABLE_SUPABASE_SYNC === 'true';
  if (!isSyncEnabled || !fs.existsSync(storageDir)) return;

  const localFiles = getLocalFilesRecursive(storageDir, storageDir);
  const newFiles = Object.keys(localFiles).filter(f => !_uploadedStorageFiles.has(f));

  if (newFiles.length === 0) return;

  logger.info(`🔄 Incremental Storage Sync: syncing ${newFiles.length} newly added file(s) to Supabase...`);
  for (const relPath of newFiles) {
    const localFilePath = path.join(storageDir, relPath);
    const remotePath = `storage/${relPath}`;
    try {
      const fileBuffer = fs.readFileSync(localFilePath);
      const uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/${remotePath}`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'x-upsert': 'true',
          'Content-Type': 'application/octet-stream'
        },
        body: fileBuffer
      });
      if (uploadRes.ok) {
        _uploadedStorageFiles.add(relPath);
        logger.info(`✓ Uploaded new storage file: ${relPath}`);
      } else if (uploadRes.status >= 400 && uploadRes.status < 500) {
        // Mark client/duplicate errors to prevent indefinite loop every sync
        _uploadedStorageFiles.add(relPath);
        logger.warn(`Storage sync skipped unrecoverable file: ${relPath} (${uploadRes.status})`);
      }
    } catch (e) {
      logger.warn(`Storage sync warning for ${relPath}: ${e.message}`);
    }
  }
};
global.uploadNewStorageToSupabase = uploadNewStorageToSupabase;
global.uploadAllStorageToSupabase = uploadNewStorageToSupabase;

const startStorageBackgroundSync = (storageDir) => {
  logger.info(`📁 Starting persistent storage background sync for: ${storageDir}`);
  if (!fs.existsSync(storageDir)) {
    try { fs.mkdirSync(storageDir, { recursive: true }); } catch (_) {}
  }

  // Initialize tracker with existing local files so they are not repeatedly re-uploaded
  initStorageTracker(storageDir);

  // 1. Initial sync after 10 seconds for any missed new files
  setTimeout(() => {
    uploadNewStorageToSupabase(storageDir).catch(e => logger.warn(`Initial storage sync error: ${e.message}`));
  }, 10000);

  // 2. Watch storage directory recursively (event-driven)
  try {
    let watchDebounce = null;
    fs.watch(storageDir, { recursive: true }, (eventType, filename) => {
      clearTimeout(watchDebounce);
      watchDebounce = setTimeout(() => {
        uploadNewStorageToSupabase(storageDir).catch(e => logger.warn(`Storage watch sync error: ${e.message}`));
      }, 5000);
    });
    logger.info('✓ Storage file system watcher active.');
  } catch (err) {
    logger.warn(`Storage watcher not available on this OS/FS: ${err.message}`);
  }

  // 3. Periodic fallback safety interval (once every 6 hours instead of every 30 seconds)
  setInterval(() => {
    uploadNewStorageToSupabase(storageDir).catch(e => logger.warn(`Interval storage sync error: ${e.message}`));
  }, 6 * 60 * 60 * 1000);
};

// ----------------------------------------------------
// 1. Spawning PocketBase in the Background Automatically
// ----------------------------------------------------
const runPocketBase = async () => {
  const isWin = process.platform === 'win32';
  const pbBinary = isWin ? 'pocketbase.exe' : 'pocketbase';
  
  // Find binary path (handle local development vs production layouts)
  const possiblePbDirs = [
    path.resolve(__dirname, '../../pocketbase'),
    path.resolve(__dirname, '../../../apps/pocketbase'),
    path.resolve(process.cwd(), '../pocketbase'),
    path.resolve(process.cwd(), '../../apps/pocketbase'),
    path.resolve(process.cwd(), 'apps/pocketbase'),
    path.resolve(process.cwd(), 'pocketbase')
  ];

  let pbDir = '';
  for (const dir of possiblePbDirs) {
    if (fs.existsSync(path.join(dir, pbBinary))) {
      pbDir = dir;
      break;
    }
  }

  if (!pbDir) {
    logger.error('❌ Could not locate PocketBase binary in workspace paths!');
    return;
  }

  const pbPath = path.join(pbDir, pbBinary);
  // Store SQLite database inside /data on Railway or local pb_data folder
  const dataDir = isWin ? path.join(pbDir, 'pb_data') : (fs.existsSync('/data') ? '/data' : path.join(pbDir, 'pb_data'));
  const dbFilePath = path.join(dataDir, 'data.db');
  global.dbFilePath = dbFilePath;
  const storageDir = path.join(dataDir, 'storage');
  global.storageDir = storageDir;
  global.pbPath = pbPath;
  global.dataDir = dataDir;

  // IMPORTANT: Only download on first cold boot (global._pbStartCount === 0).
  // On restarts (after kill for cache-clear), skip download — the local SQLite
  // already has the correct data (e.g. deleted employees). Downloading again would
  // restore stale Supabase data and undo local changes like employee deletions.
  const isProd = process.env.NODE_ENV === 'production' || process.env.ENABLE_SUPABASE_SYNC === 'true';
  const isFirstBoot = !global._pbStartCount;
  global._pbStartCount = (global._pbStartCount || 0) + 1;

  // 🛡️ Always download the latest database from Supabase Storage on first cold boot in production!
  // This ensures recently logged expenses and transactions are never lost across Render spin-downs.
  if (isFirstBoot && isProd) {
    logger.info(`💾 Production Cold Boot: Downloading latest production database from Supabase Storage to ${dbFilePath}...`);
    await downloadDatabaseFromSupabase(dbFilePath, { force: true });
  } else if (!fs.existsSync(dbFilePath)) {
    logger.info(`💾 Local database missing. Hydrating from Supabase Storage to ${dbFilePath}...`);
    await downloadDatabaseFromSupabase(dbFilePath, { force: true });
  } else {
    logger.info(`💾 Child process restart: keeping existing local database at ${dbFilePath}.`);
  }

  // Run SQLite schema migration on boot
  let db;
  try {
    const { DatabaseSync } = await import('node:sqlite');
    db = new DatabaseSync(dbFilePath);

    // 🛡️ Ensure token keys are fully populated in settings to prevent CLI superuser upsert failures
    try {
      const rSettings = db.prepare("SELECT value FROM _params WHERE id='settings'").get();
      if (rSettings && rSettings.value) {
        const settings = JSON.parse(Buffer.from(rSettings.value).toString('utf8'));
        let updatedSettings = false;
        const randKey = () => require('node:crypto').randomBytes(32).toString('hex').slice(0, 32);

        if (!settings.recordTokens) {
          settings.recordTokens = {};
        }
        if (!settings.recordTokens.tokenKey) {
          settings.recordTokens.tokenKey = randKey();
          updatedSettings = true;
        }

        if (!settings.superuserTokens) {
          settings.superuserTokens = {};
        }
        if (!settings.superuserTokens.tokenKey) {
          settings.superuserTokens.tokenKey = randKey();
          updatedSettings = true;
        }

        if (!settings.adminTokens) {
          settings.adminTokens = {};
        }
        if (!settings.adminTokens.tokenKey) {
          settings.adminTokens.tokenKey = randKey();
          updatedSettings = true;
        }

        if (updatedSettings) {
          logger.info("Migrating: Populating blank token keys in PocketBase settings...");
          db.prepare("UPDATE _params SET value = ? WHERE id = 'settings'").run(JSON.stringify(settings));
        }
      }
    } catch (settingsErr) {
      logger.error(`Failed to migrate settings token keys: ${settingsErr.message}`);
    }

    // 🛡️ Ensure no duplicate superuser ID exists that blocks CLI superuser creation/upsert
    try {
      db.prepare("DELETE FROM _superusers WHERE id = 'usr_munna_superadmin'").run();
    } catch (delErr) {
      // Table might not exist yet or be empty
    }

    // 🛡️ Ensure all records in auth tables have non-empty tokenKey values to prevent validation crashes
    try {
      const authTables = ['_superusers', 'users'];
      const randKey = () => require('node:crypto').randomBytes(30).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 50);

      for (const table of authTables) {
        try {
          const records = db.prepare(`SELECT id, tokenKey FROM ${table}`).all();
          for (const r of records) {
            if (!r.tokenKey) {
              const newKey = randKey();
              logger.info(`Migrating: Setting blank tokenKey for record ${r.id} in ${table}...`);
              db.prepare(`UPDATE ${table} SET tokenKey = ? WHERE id = ?`).run(newKey, r.id);
            }
          }
        } catch (tableErr) {
          // Table might not exist yet
        }
      }
    } catch (authErr) {
      logger.error(`Failed to migrate auth token keys: ${authErr.message}`);
    }
    
    
    // 1. Add toll_deduction and timeline columns to trip_logs table if not exists
    const cols = db.prepare("PRAGMA table_info(trip_logs)").all().map(c => c.name);
    for (const proofCol of ['loading_payment_proof', 'unloading_payment_proof', 'broker_payment_proof', 'lr_payment_proof', 'pod_file']) {
      if (!cols.includes(proofCol)) {
        logger.info(`Migrating: Adding column '${proofCol}' to 'trip_logs' table...`);
        db.prepare(`ALTER TABLE trip_logs ADD COLUMN ${proofCol} TEXT DEFAULT ''`).run();
      }
    }
    if (!cols.includes('lr_charges')) {
      logger.info("Migrating: Adding column 'lr_charges' to 'trip_logs' table...");
      db.prepare("ALTER TABLE trip_logs ADD COLUMN lr_charges REAL DEFAULT 0").run();
    }
    if (!cols.includes('lr_paid_by')) {
      logger.info("Migrating: Adding column 'lr_paid_by' to 'trip_logs' table...");
      db.prepare("ALTER TABLE trip_logs ADD COLUMN lr_paid_by TEXT DEFAULT 'company'").run();
    }
    if (!cols.includes('broker_paid_by')) {
      logger.info("Migrating: Adding column 'broker_paid_by' to 'trip_logs' table...");
      db.prepare("ALTER TABLE trip_logs ADD COLUMN broker_paid_by TEXT DEFAULT 'company'").run();
    }
    if (!cols.includes('toll_deduction')) {
      logger.info("Migrating: Adding column 'toll_deduction' to 'trip_logs' table...");
      db.prepare("ALTER TABLE trip_logs ADD COLUMN toll_deduction REAL DEFAULT 0").run();
    }
    const timelineFieldsToAdd = [
      { name: 'loading_dock_arrival_time', id: 'date_loading_dock_arrival' },
      { name: 'dispatched_time', id: 'date_dispatched_time' },
      { name: 'delivered_time', id: 'date_delivered_time' },
      { name: 'pickup_time', id: 'date_pickup_time' },
      { name: 'delivery_eta', id: 'date_delivery_eta' },
      { name: 'lr_file_url', id: 'txt_lr_file_url' },
      { name: 'invoice_number', id: 'txt_invoice_num' },
      { name: 'invoice_file_url', id: 'txt_invoice_file_url' },
      { name: 'eway_bill_number', id: 'txt_eway_num' },
      { name: 'eway_bill_no', id: 'txt_eway_no' },
      { name: 'eway_expiry_date', id: 'txt_eway_exp' },
      { name: 'eway_bill_file_url', id: 'txt_eway_file_url' },
      { name: 'delivery_deadline', id: 'txt_deliv_deadline' },
      { name: 'late_delivery_reason', id: 'txt_late_reason' },
      { name: 'seal_number', id: 'txt_seal_num' },
      { name: 'seal_numbers', id: 'json_seal_nums' },
      { name: 'seal_photo_url', id: 'txt_seal_photo_url' },
      { name: 'gps_tracking_link', id: 'txt_gps_link' },
      { name: 'gps_link_expiry', id: 'txt_gps_exp' },
      { name: 'origin_location_id', id: 'txt_orig_loc_id' },
      { name: 'destination_location_id', id: 'txt_dest_loc_id' },
      { name: 'origin_location_name', id: 'txt_orig_loc_name' },
      { name: 'destination_location_name', id: 'txt_dest_loc_name' },
      { name: 'start_location_map_link', id: 'txt_start_map_link' },
      { name: 'end_location_map_link', id: 'txt_end_map_link' },
      { name: 'origin_lat', id: 'num_orig_lat' },
      { name: 'origin_lng', id: 'num_orig_lng' },
      { name: 'destination_lat', id: 'num_dest_lat' },
      { name: 'destination_lng', id: 'num_dest_lng' },
      { name: 'loading_supervisor_phone', id: 'txt_load_sup_phone' },
      { name: 'unloading_supervisor_phone', id: 'txt_unload_sup_phone' },
      { name: 'loading_gate_notes', id: 'txt_load_gate_notes' },
      { name: 'unloading_gate_notes', id: 'txt_unload_gate_notes' },
      { name: 'shiprocket_order_id', id: 'txt_sr_order_id' },
      { name: 'shiprocket_shipment_id', id: 'txt_sr_ship_id' },
      { name: 'shiprocket_awb', id: 'txt_sr_awb' },
      { name: 'shiprocket_courier_name', id: 'txt_sr_courier' },
      { name: 'shiprocket_label_url', id: 'txt_sr_label_url' },
      { name: 'shiprocket_last_status', id: 'txt_sr_last_status' }
    ];
    timelineFieldsToAdd.forEach(f => {
      if (!cols.includes(f.name)) {
        logger.info(`Migrating: Adding column '${f.name}' to 'trip_logs' table...`);
        db.prepare(`ALTER TABLE trip_logs ADD COLUMN ${f.name} TEXT DEFAULT ''`).run();
      }
    });

    // 1.5 Add driver_employee_id and driver_employee_code to trip_logs table and create indexes
    if (!cols.includes('driver_employee_id')) {
      logger.info("Migrating: Adding column 'driver_employee_id' to 'trip_logs' table...");
      db.prepare("ALTER TABLE trip_logs ADD COLUMN driver_employee_id TEXT DEFAULT ''").run();
    }
        if (!cols.includes('closure_verified_at')) {
      logger.info("Migrating: Adding column 'closure_verified_at' to 'trip_logs' table...");
      db.prepare("ALTER TABLE trip_logs ADD COLUMN closure_verified_at TEXT DEFAULT ''").run();
    }
    if (!cols.includes('auto_closed_at')) {
      logger.info("Migrating: Adding column 'auto_closed_at' to 'trip_logs' table...");
      db.prepare("ALTER TABLE trip_logs ADD COLUMN auto_closed_at TEXT DEFAULT ''").run();
    }
    if (!cols.includes('closure_blockers')) {
      logger.info("Migrating: Adding column 'closure_blockers' to 'trip_logs' table...");
      db.prepare("ALTER TABLE trip_logs ADD COLUMN closure_blockers TEXT DEFAULT '[]'").run();
    }
    if (!cols.includes('driver_employee_code')) {
      logger.info("Migrating: Adding column 'driver_employee_code' to 'trip_logs' table...");
      db.prepare("ALTER TABLE trip_logs ADD COLUMN driver_employee_code TEXT DEFAULT ''").run();
    }
    try {
      db.prepare("CREATE INDEX IF NOT EXISTS idx_trip_logs_driver_code ON trip_logs(driver_employee_code)").run();
      db.prepare("CREATE INDEX IF NOT EXISTS idx_trip_logs_driver_emp_id ON trip_logs(driver_employee_id)").run();
    } catch (_) {}

    // 1.6 Add security seal columns to trip_logs table
    const sealCols = [
      { name: 'is_sealed', sql: "ALTER TABLE trip_logs ADD COLUMN is_sealed INTEGER DEFAULT 0" },
      { name: 'seal_number', sql: "ALTER TABLE trip_logs ADD COLUMN seal_number TEXT DEFAULT ''" },
      { name: 'seal_numbers', sql: "ALTER TABLE trip_logs ADD COLUMN seal_numbers TEXT DEFAULT '[]'" },
      { name: 'seal_photo_url', sql: "ALTER TABLE trip_logs ADD COLUMN seal_photo_url TEXT DEFAULT ''" }
    ];
    sealCols.forEach(sc => {
      if (!cols.includes(sc.name)) {
        logger.info(`Migrating: Adding column '${sc.name}' to 'trip_logs' table...`);
        try { db.prepare(sc.sql).run(); } catch (_) {}
      }
    });

    // 1.7 Add GPS tracking columns to trip_logs table
    const gpsCols = [
      { name: 'gps_tracking_link', sql: "ALTER TABLE trip_logs ADD COLUMN gps_tracking_link TEXT DEFAULT ''" },
      { name: 'gps_validity_days', sql: "ALTER TABLE trip_logs ADD COLUMN gps_validity_days INTEGER DEFAULT 2" },
      { name: 'gps_link_expiry', sql: "ALTER TABLE trip_logs ADD COLUMN gps_link_expiry TEXT DEFAULT ''" }
    ];
    gpsCols.forEach(gc => {
      if (!cols.includes(gc.name)) {
        logger.info(`Migrating: Adding column '${gc.name}' to 'trip_logs' table...`);
        try { db.prepare(gc.sql).run(); } catch (_) {}
      }
    });

    // 1.8 Add Delivery Docket & Detention columns to trip_logs table
    const detentionTableCols = [
      { name: 'delivery_dock_arrival_time', sql: "ALTER TABLE trip_logs ADD COLUMN delivery_dock_arrival_time TEXT DEFAULT ''" },
      { name: 'free_detention_hours', sql: "ALTER TABLE trip_logs ADD COLUMN free_detention_hours REAL DEFAULT 4.0" },
      { name: 'detention_rate_per_hour', sql: "ALTER TABLE trip_logs ADD COLUMN detention_rate_per_hour REAL DEFAULT 500.0" },
      { name: 'detention_hours', sql: "ALTER TABLE trip_logs ADD COLUMN detention_hours REAL DEFAULT 0.0" },
      { name: 'detention_amount', sql: "ALTER TABLE trip_logs ADD COLUMN detention_amount REAL DEFAULT 0.0" },
      { name: 'detention_status', sql: "ALTER TABLE trip_logs ADD COLUMN detention_status TEXT DEFAULT 'none'" }
    ];
    detentionTableCols.forEach(dc => {
      if (!cols.includes(dc.name)) {
        logger.info(`Migrating: Adding column '${dc.name}' to 'trip_logs' table...`);
        try { db.prepare(dc.sql).run(); } catch (_) {}
      }
    });

    // 🛡️ Ensure collectionId column exists & is populated for PocketBase 0.22+ on boot
    const allColDefs = db.prepare('SELECT id, name FROM _collections').all();
    for (const cDef of allColDefs) {
      try {
        const tInfo = db.prepare('PRAGMA table_info(' + cDef.name + ')').all();
        const hasCol = tInfo.some(col => col.name === 'collectionId');
        if (!hasCol) {
          db.prepare('ALTER TABLE ' + cDef.name + ' ADD COLUMN collectionId TEXT NOT NULL DEFAULT ?').run(cDef.id);
          db.prepare('UPDATE ' + cDef.name + ' SET collectionId = ?').run(cDef.id);
        }
      } catch(e) {}
    }

    // 2. Add toll_deduction and timeline fields to trip_logs schema in _collections table if not exists
    const record = db.prepare("SELECT * FROM _collections WHERE name='trip_logs'").get();
    if (record) {
      const fields = JSON.parse(record.fields);
      let recordUpdated = false;

      const hasField = fields.some(f => f.name === 'toll_deduction');
      if (!fields.some(f => f.name === 'lr_charges')) {
        logger.info("Migrating: Appending 'lr_charges' field to PocketBase 'trip_logs' schema...");
        fields.push({ hidden: false, id: 'num_lr_charges', max: null, min: null, name: 'lr_charges', onlyInt: false, presentable: false, required: false, system: false, type: 'number' });
        recordUpdated = true;
      }
      for (const paidCol of ['lr_paid_by', 'broker_paid_by']) {
        if (!fields.some(f => f.name === paidCol)) {
          logger.info(`Migrating: Appending '${paidCol}' text field to PocketBase 'trip_logs' schema...`);
          fields.push({ autogeneratePattern: '', hidden: false, id: `text_${paidCol}`, max: 32, min: 0, name: paidCol, pattern: '', presentable: false, required: false, system: false, type: 'text' });
          recordUpdated = true;
        }
      }
      for (const proofCol of ['loading_payment_proof', 'unloading_payment_proof', 'broker_payment_proof', 'lr_payment_proof', 'pod_file']) {
        if (!fields.some(f => f.name === proofCol)) {
          logger.info(`Migrating: Appending file field '${proofCol}' to PocketBase 'trip_logs' schema...`);
          fields.push({
            hidden: false,
            id: `file_${proofCol}`,
            maxSelect: 1,
            maxSize: 15728640,
            mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'],
            name: proofCol,
            presentable: false,
            protected: false,
            required: false,
            system: false,
            thumbs: [],
            type: 'file',
          });
          recordUpdated = true;
        }
      }
      if (!hasField) {
        logger.info("Migrating: Appending 'toll_deduction' field to PocketBase 'trip_logs' schema...");
        fields.push({
          help: "Custom toll deduction for this specific trip",
          hidden: false,
          id: "num_toll_deduct",
          max: null,
          min: null,
          name: "toll_deduction",
          onlyInt: false,
          presentable: false,
          required: false,
          system: false,
          type: "number"
        });
        recordUpdated = true;
      }

      timelineFieldsToAdd.forEach(f => {
        if (!fields.some(field => field.name === f.name)) {
          logger.info(`Migrating: Appending '${f.name}' field to PocketBase 'trip_logs' schema...`);
          fields.push({
            help: `Timestamp for ${f.name.replace(/_/g, ' ')}`,
            hidden: false,
            id: f.id,
            name: f.name,
            required: false,
            system: false,
            type: "date"
          });
          recordUpdated = true;
        }
      });

      const empRecord = db.prepare("SELECT * FROM _collections WHERE name='employees'").get();
      const empCollectionId = empRecord ? empRecord.id : 'pbc_9297853740';

      const hasDriverEmpId = fields.some(f => f.name === 'driver_employee_id');
      if (!hasDriverEmpId) {
        logger.info("Migrating: Appending 'driver_employee_id' relation field to PocketBase 'trip_logs' schema...");
        fields.push({
          cascadeDelete: false,
          collectionId: empCollectionId,
          help: "Single relation to permanent employee record",
          hidden: false,
          id: "rel_driver_emp_id",
          maxSelect: 1,
          minSelect: 0,
          name: "driver_employee_id",
          presentable: false,
          required: false,
          system: false,
          type: "relation"
        });
        recordUpdated = true;
      }

      const hasDriverEmpCode = fields.some(f => f.name === 'driver_employee_code');
      if (!hasDriverEmpCode) {
        logger.info("Migrating: Appending 'driver_employee_code' text field to PocketBase 'trip_logs' schema...");
        fields.push({
          autogeneratePattern: "",
          help: "Permanent employee code snapshot (e.g. D004)",
          hidden: false,
          id: "text_driver_emp_code",
          max: 20,
          min: 0,
          name: "driver_employee_code",
          pattern: "",
          presentable: false,
          required: false,
          system: false,
          type: "text"
        });
        recordUpdated = true;
      }

            // Ensure 'Verified' is in pod_status select values
      const podStatusField = fields.find(f => f.name === 'pod_status');
      if (podStatusField && Array.isArray(podStatusField.values)) {
        const allowedPodStatuses = ['Pending', 'Uploaded', 'Verified', 'Received', 'Approved'];
        let podStatusModified = false;
        allowedPodStatuses.forEach(val => {
          if (!podStatusField.values.includes(val)) {
            podStatusField.values.push(val);
            podStatusModified = true;
          }
        });
        if (podStatusModified) {
          logger.info("Migrating: Added Verified and required statuses to PocketBase trip_logs.pod_status values!");
          recordUpdated = true;
        }
      }

      // Ensure 'Arrived at Dock' and realistic logistics statuses are in trip_status select values
      const tripStatusField = fields.find(f => f.name === 'trip_status');
      if (tripStatusField && Array.isArray(tripStatusField.values)) {
        const realisticStatuses = [
          'Upcoming',
          'Vehicle Assigned',
          'Arrived at Dock',
          'Loading in Progress',
          'Dispatched',
          'In Transit',
          'Arrived at Delivery Location',
          'Reached Delivery Docket',
          'Unloading in Progress',
          'Delivered',
          'Completed',
          'Delayed / Breakdown',
          'Cancelled'
        ];
        let tripStatusModified = false;
        realisticStatuses.forEach(val => {
          if (!tripStatusField.values.includes(val)) {
            tripStatusField.values.push(val);
            tripStatusModified = true;
          }
        });
        if (tripStatusModified) {
          logger.info("Migrating: Updated PocketBase 'trip_logs.trip_status' with realistic logistics statuses!");
          recordUpdated = true;
        }
      }

      // Ensure 'tracking_token' is in trip_logs schema
      const hasTrackingToken = fields.some(f => f.name === 'tracking_token');
      if (!hasTrackingToken) {
        logger.info("Migrating: Appending 'tracking_token' text field to PocketBase 'trip_logs' schema...");
        fields.push({
          autogeneratePattern: "",
          help: "Cryptographic secure access token for public tracking link",
          hidden: false,
          id: "text_tracking_token",
          max: 64,
          min: 0,
          name: "tracking_token",
          pattern: "",
          presentable: false,
          required: false,
          system: false,
          type: "text"
        });
        recordUpdated = true;
      }

      // Ensure detention fields exist in trip_logs schema
      const pbDetentionFields = [
        { name: 'delivery_dock_arrival_time', type: 'text', id: 'date_del_dock_arrival', help: 'Timestamp when vehicle arrived at delivery dock' },
        { name: 'free_detention_hours', type: 'number', id: 'num_free_detention_hrs', help: 'Agreed free unloading grace hours' },
        { name: 'detention_rate_per_hour', type: 'number', id: 'num_detention_rate', help: 'Hourly detention demurrage rate in INR' },
        { name: 'detention_hours', type: 'number', id: 'num_detention_hrs', help: 'Calculated billable detention hours' },
        { name: 'detention_amount', type: 'number', id: 'num_detention_amt', help: 'Calculated billable detention charge in INR' },
        { name: 'detention_status', type: 'text', id: 'txt_detention_status', help: 'Status of dock detention' }
      ];
      pbDetentionFields.forEach(pf => {
        if (!fields.some(f => f.name === pf.name)) {
          logger.info(`Migrating: Appending '${pf.name}' field to PocketBase 'trip_logs' schema...`);
          fields.push({
            autogeneratePattern: '',
            help: pf.help,
            hidden: false,
            id: pf.id,
            max: null,
            min: null,
            name: pf.name,
            pattern: '',
            presentable: false,
            required: false,
            system: false,
            type: pf.type
          });
          recordUpdated = true;
        }
      });

      if (recordUpdated) {
        db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(fields), record.id);
      }

      try {
        const tripCols = db.prepare("PRAGMA table_info(trip_logs)").all().map(c => c.name);
        if (!tripCols.includes('tracking_token')) {
          logger.info("Migrating: Adding column 'tracking_token' to 'trip_logs' table...");
          db.prepare("ALTER TABLE trip_logs ADD COLUMN tracking_token TEXT DEFAULT ''").run();
        }
        const cryptoLib = await import('node:crypto');
        const emptyTokens = db.prepare("SELECT id FROM trip_logs WHERE tracking_token IS NULL OR tracking_token = ''").all();
        if (emptyTokens.length > 0) {
          const updateStmt = db.prepare("UPDATE trip_logs SET tracking_token = ? WHERE id = ?");
          for (const row of emptyTokens) {
            const token = cryptoLib.randomBytes(8).toString('hex');
            updateStmt.run(token, row.id);
          }
          logger.info(`Migrating: Backfilled secure tracking_token for ${emptyTokens.length} trips!`);
        }
      } catch (tokenErr) {
        logger.warn(`Notice updating tracking_token: ${tokenErr.message}`);
      }
      if (record.listRule !== "") {
        logger.info("Migrating: Updating 'trip_logs' listRule and viewRule to open access...");
        db.prepare("UPDATE _collections SET listRule = '', viewRule = '' WHERE id = ?").run(record.id);
      }
    }

    // 2.5 Ensure employee_id field exists in expenses table and schema definition
    const expCols = db.prepare("PRAGMA table_info(expenses)").all().map(c => c.name);
    if (!expCols.includes('employee_id')) {
      logger.info("Migrating: Adding column 'employee_id' to 'expenses' table...");
      db.prepare("ALTER TABLE expenses ADD COLUMN employee_id TEXT DEFAULT ''").run();
    }
    if (!expCols.includes('trip_id')) {
      logger.info("Migrating: Adding column 'trip_id' to 'expenses' table...");
      db.prepare("ALTER TABLE expenses ADD COLUMN trip_id TEXT DEFAULT ''").run();
    }

    const expRecord = db.prepare("SELECT * FROM _collections WHERE name='expenses'").get();
    if (expRecord) {
      const fields = JSON.parse(expRecord.fields);
      let expChanged = false;
      const hasField = fields.some(f => f.name === 'employee_id');
      if (!hasField) {
        logger.info("Migrating: Appending 'employee_id' field to PocketBase 'expenses' schema...");
        fields.push({
          cascadeDelete: false,
          collectionId: "pbc_9297853740",
          help: "Associated employee for this expense",
          hidden: false,
          id: "rel_employee_id",
          maxSelect: 1,
          minSelect: 0,
          name: "employee_id",
          presentable: false,
          required: false,
          system: false,
          type: "relation"
        });
        expChanged = true;
      }
      const subF = fields.find(f => f.name === 'subcategory');
      if (subF && Array.isArray(subF.values)) {
        for (const sv of ['Parking', 'Loading / Hamali', 'Unloading / Hamali', 'Brokerage', 'LR / Bilty Charges', 'Driver Advance', 'Toll', 'Courier / POD', 'Fuel Surcharge']) {
          if (!subF.values.includes(sv)) { subF.values.push(sv); expChanged = true; }
        }
      }
      const catF = fields.find(f => f.name === 'category');
      if (catF && Array.isArray(catF.values)) {
        if (!catF.values.includes('Trip Operational')) { catF.values.push('Trip Operational'); expChanged = true; }
      }
      const pmF = fields.find(f => f.name === 'payment_method');
      if (pmF && Array.isArray(pmF.values)) {
        if (!pmF.values.includes('Shiprocket Wallet')) { pmF.values.push('Shiprocket Wallet'); expChanged = true; }
      }
      if (!fields.some(f => f.name === 'trip_id')) {
        logger.info("Migrating: Appending 'trip_id' text field to PocketBase 'expenses' schema...");
        fields.push({
          autogeneratePattern: "",
          help: "Linked trip_logs record ID (e.g. POD Courier auto-expense)",
          hidden: false,
          id: "txt_expense_trip_id",
          max: 0,
          min: 0,
          name: "trip_id",
          pattern: "",
          presentable: false,
          primaryKey: false,
          required: false,
          system: false,
          type: "text"
        });
        expChanged = true;
      }
      if (expChanged) {
        db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(fields), expRecord.id);
      }
    }

    // 2.9 Ensure 'back_file' and 'files' fields are in truck_documents schema and SQLite table
    try {
      const truckDocCol = db.prepare("SELECT * FROM _collections WHERE name='truck_documents' OR id='pbc_9574740198'").get();
      if (truckDocCol && truckDocCol.fields) {
        const tdFields = JSON.parse(truckDocCol.fields);
        let tdModified = false;

        if (!tdFields.some(f => f.name === 'back_file')) {
          logger.info("Migrating: Adding 'back_file' field to 'truck_documents' schema...");
          tdFields.push({
            hidden: false,
            id: "file_back_truck_id",
            name: "back_file",
            presentable: false,
            primaryKey: false,
            required: false,
            system: false,
            type: "file",
            maxSelect: 1,
            maxSize: 20971520,
            mimeTypes: ["application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp"],
            thumbs: []
          });
          tdModified = true;
        }

        if (!tdFields.some(f => f.name === 'files')) {
          logger.info("Migrating: Adding 'files' field to 'truck_documents' schema...");
          tdFields.push({
            hidden: false,
            id: "file_multi_truck_id",
            name: "files",
            presentable: false,
            primaryKey: false,
            required: false,
            system: false,
            type: "file",
            maxSelect: 10,
            maxSize: 20971520,
            mimeTypes: ["application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp"],
            thumbs: []
          });
          tdModified = true;
        }

        const fileF = tdFields.find(f => f.name === 'file');
        if (fileF && fileF.maxSelect < 10) {
          fileF.maxSelect = 10;
          tdModified = true;
        }

        if (tdModified) {
          db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(tdFields), truckDocCol.id);
          logger.info("✓ Boot migration: truck_documents schema updated with back_file & files!");
        }
      }

      // Check SQLite table columns
      const tdCols = db.prepare("PRAGMA table_info(truck_documents)").all();
      if (!tdCols.some(c => c.name === 'back_file')) {
        db.prepare("ALTER TABLE truck_documents ADD COLUMN back_file TEXT DEFAULT ''").run();
        logger.info("✓ Boot migration: Added column 'back_file' to truck_documents table!");
      }
      if (!tdCols.some(c => c.name === 'files')) {
        db.prepare("ALTER TABLE truck_documents ADD COLUMN files TEXT DEFAULT '[]'").run();
        logger.info("✓ Boot migration: Added column 'files' to truck_documents table!");
      }
    } catch (tdFieldErr) {
      logger.warn(`Could not migrate truck_documents back_file/files: ${tdFieldErr.message}`);
    }

    // 2.8 Ensure 'Road Tax' is in document_type allowed values for truck_documents collection
    try {
      const truckDocCol = db.prepare("SELECT * FROM _collections WHERE name='truck_documents' OR id='pbc_9574740198'").get();
      if (truckDocCol && truckDocCol.fields) {
        const tdFields = JSON.parse(truckDocCol.fields);
        const docTypeField = tdFields.find(f => f.name === 'document_type');
        if (docTypeField && Array.isArray(docTypeField.values) && !docTypeField.values.includes('Road Tax')) {
          logger.info("Migrating: Appending 'Road Tax' to 'document_type' select values in 'truck_documents' schema...");
          docTypeField.values.push('Road Tax');
          db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(tdFields), truckDocCol.id);
        }
      }
    } catch (docTypeErr) {
      logger.warn(`Could not migrate truck_documents document_type: ${docTypeErr.message}`);
    }

    // 3. Migrate users schema fields to support client credentials creation
    const usersRecord = db.prepare("SELECT * FROM _collections WHERE name='users'").get();
    if (usersRecord) {
      const uFields = JSON.parse(usersRecord.fields);
      let updatedUsers = false;

      const roleF = uFields.find(f => f.name === 'role');
      if (roleF) {
        if (!roleF.values.includes('client')) {
          logger.info("Migrating: Adding 'client' role option to users...");
          roleF.values.push('client');
          updatedUsers = true;
        }
        if (!roleF.values.includes('Client')) {
          logger.info("Migrating: Adding 'Client' role option to users...");
          roleF.values.push('Client');
          updatedUsers = true;
        }
      }

      const phoneF = uFields.find(f => f.name === 'phone_number');
      if (phoneF && phoneF.required) {
        logger.info("Migrating: Making phone_number optional on users...");
        phoneF.required = false;
        updatedUsers = true;
      }

      const nameF = uFields.find(f => f.name === 'full_name');
      if (nameF && nameF.required) {
        logger.info("Migrating: Making full_name optional on users...");
        nameF.required = false;
        updatedUsers = true;
      }

      if (updatedUsers) {
        db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(uFields), usersRecord.id);
        logger.info("Migrating: Users collection schema updated successfully!");
      }
    }

    // 3.5. Users 2FA TOTP columns & schema fields for Google Authenticator
    try {
      const uCols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
      const twoFaCols = [
        { name: 'totp_secret', sql: "ALTER TABLE users ADD COLUMN totp_secret TEXT DEFAULT ''" },
        { name: 'totp_enabled', sql: "ALTER TABLE users ADD COLUMN totp_enabled INTEGER DEFAULT 0" },
        { name: 'totp_recovery_codes', sql: "ALTER TABLE users ADD COLUMN totp_recovery_codes TEXT DEFAULT '[]'" },
        { name: 'two_factor_enabled', sql: "ALTER TABLE users ADD COLUMN two_factor_enabled INTEGER DEFAULT 0" },
        { name: 'session_timeout_minutes', sql: "ALTER TABLE users ADD COLUMN session_timeout_minutes INTEGER DEFAULT 60" }
      ];
      for (const col of twoFaCols) {
        if (!uCols.includes(col.name)) {
          logger.info(`Migrating: Adding column '${col.name}' to 'users' table...`);
          try { db.prepare(col.sql).run(); } catch (_) {}
        }
      }

      const suCols = db.prepare("PRAGMA table_info(_superusers)").all().map(c => c.name);
      for (const col of twoFaCols) {
        if (!suCols.includes(col.name)) {
          logger.info(`Migrating: Adding column '${col.name}' to '_superusers' table...`);
          try { db.prepare(col.sql.replace('users', '_superusers')).run(); } catch (_) {}
        }
      }
    } catch (twoFaErr) {
      logger.warn(`Notice migrating users 2FA columns: ${twoFaErr.message}`);
    }

    // 3.6. Persistent user_profiles table and profile columns
    try {
      db.prepare(`
        CREATE TABLE IF NOT EXISTS user_profiles (
          id TEXT PRIMARY KEY,
          user_id TEXT UNIQUE,
          user_email TEXT,
          first_name TEXT DEFAULT '',
          last_name TEXT DEFAULT '',
          full_name TEXT DEFAULT '',
          phone_number TEXT DEFAULT '',
          company_name TEXT DEFAULT 'Jai Bhavani Cargo',
          job_title TEXT DEFAULT '',
          department TEXT DEFAULT '',
          address TEXT DEFAULT '',
          city TEXT DEFAULT '',
          state TEXT DEFAULT '',
          postal_code TEXT DEFAULT '',
          status TEXT DEFAULT 'active',
          profile_picture TEXT DEFAULT '',
          created TEXT DEFAULT '',
          updated TEXT DEFAULT ''
        )
      `).run();

      const suCols = db.prepare("PRAGMA table_info(_superusers)").all().map(c => c.name);
      const neededSuperProfileCols = [
        { name: 'full_name', sql: "ALTER TABLE _superusers ADD COLUMN full_name TEXT DEFAULT ''" },
        { name: 'name', sql: "ALTER TABLE _superusers ADD COLUMN name TEXT DEFAULT ''" },
        { name: 'phone_number', sql: "ALTER TABLE _superusers ADD COLUMN phone_number TEXT DEFAULT ''" },
        { name: 'company_name', sql: "ALTER TABLE _superusers ADD COLUMN company_name TEXT DEFAULT 'Jai Bhavani Cargo'" },
        { name: 'job_title', sql: "ALTER TABLE _superusers ADD COLUMN job_title TEXT DEFAULT ''" },
        { name: 'department', sql: "ALTER TABLE _superusers ADD COLUMN department TEXT DEFAULT ''" },
        { name: 'address', sql: "ALTER TABLE _superusers ADD COLUMN address TEXT DEFAULT ''" },
        { name: 'city', sql: "ALTER TABLE _superusers ADD COLUMN city TEXT DEFAULT ''" },
        { name: 'state', sql: "ALTER TABLE _superusers ADD COLUMN state TEXT DEFAULT ''" },
        { name: 'postal_code', sql: "ALTER TABLE _superusers ADD COLUMN postal_code TEXT DEFAULT ''" },
        { name: 'status', sql: "ALTER TABLE _superusers ADD COLUMN status TEXT DEFAULT 'active'" },
        { name: 'profile_picture', sql: "ALTER TABLE _superusers ADD COLUMN profile_picture TEXT DEFAULT ''" }
      ];
      for (const col of neededSuperProfileCols) {
        if (!suCols.includes(col.name)) {
          logger.info(`Migrating: Adding column '${col.name}' to '_superusers' table...`);
          try { db.prepare(col.sql).run(); } catch (_) {}
        }
      }

      const uColsNow = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
      const neededUserProfileCols = [
        { name: 'company_name', sql: "ALTER TABLE users ADD COLUMN company_name TEXT DEFAULT 'Jai Bhavani Cargo'" },
        { name: 'job_title', sql: "ALTER TABLE users ADD COLUMN job_title TEXT DEFAULT ''" },
        { name: 'department', sql: "ALTER TABLE users ADD COLUMN department TEXT DEFAULT ''" },
        { name: 'address', sql: "ALTER TABLE users ADD COLUMN address TEXT DEFAULT ''" },
        { name: 'city', sql: "ALTER TABLE users ADD COLUMN city TEXT DEFAULT ''" },
        { name: 'state', sql: "ALTER TABLE users ADD COLUMN state TEXT DEFAULT ''" },
        { name: 'postal_code', sql: "ALTER TABLE users ADD COLUMN postal_code TEXT DEFAULT ''" }
      ];
      for (const col of neededUserProfileCols) {
        if (!uColsNow.includes(col.name)) {
          logger.info(`Migrating: Adding column '${col.name}' to 'users' table...`);
          try { db.prepare(col.sql).run(); } catch (_) {}
        }
      }

      // Prepopulate / ensure default rich profile for operations & admin
      const initialSeedProfiles = [
        {
          id: 'usr_ops_superadmin',
          user_id: 'usr_ops_superadmin',
          user_email: 'operations@jaibhavanicargo.com',
          first_name: 'Vinod kumar',
          last_name: 'Rathod',
          full_name: 'Vinod kumar Rathod',
          phone_number: '+91 99086 52525',
          company_name: 'Jai Bhavani Cargo',
          job_title: 'Chief Operations Officer (COO)',
          department: 'Fleet Operations & Logistics Hub',
          address: 'Plot No. 12, Commercial Transport Nagar',
          city: 'Hyderabad',
          state: 'Telangana',
          postal_code: '500040',
          status: 'active',
          created: '2026-08-31 21:44:59'
        },
        {
          id: 'q82s866llgnug95',
          user_id: 'q82s866llgnug95',
          user_email: 'munnarathod222@gmail.com',
          first_name: 'Munna',
          last_name: 'Rathod',
          full_name: 'Munna Rathod',
          phone_number: '+91 99086 52525',
          company_name: 'Jai Bhavani Cargo',
          job_title: 'Managing Director & Founder',
          department: 'Executive Management',
          address: 'Plot No. 12, Commercial Transport Nagar',
          city: 'Hyderabad',
          state: 'Telangana',
          postal_code: '500040',
          status: 'active',
          created: '2026-09-03 09:42:43'
        }
      ];

      for (const p of initialSeedProfiles) {
        const existing = db.prepare("SELECT id, phone_number, job_title FROM user_profiles WHERE id = ? OR user_email = ?").get(p.id, p.user_email);
        if (!existing || !existing.job_title || !existing.phone_number) {
          db.prepare(`
            INSERT INTO user_profiles (id, user_id, user_email, first_name, last_name, full_name, phone_number, company_name, job_title, department, address, city, state, postal_code, status, created, updated)
            VALUES (@id, @user_id, @user_email, @first_name, @last_name, @full_name, @phone_number, @company_name, @job_title, @department, @address, @city, @state, @postal_code, @status, @created, @updated)
            ON CONFLICT(id) DO UPDATE SET
              first_name = CASE WHEN user_profiles.first_name = '' THEN excluded.first_name ELSE user_profiles.first_name END,
              last_name = CASE WHEN user_profiles.last_name = '' THEN excluded.last_name ELSE user_profiles.last_name END,
              full_name = CASE WHEN user_profiles.full_name = '' THEN excluded.full_name ELSE user_profiles.full_name END,
              phone_number = CASE WHEN user_profiles.phone_number = '' THEN excluded.phone_number ELSE user_profiles.phone_number END,
              job_title = CASE WHEN user_profiles.job_title = '' THEN excluded.job_title ELSE user_profiles.job_title END,
              department = CASE WHEN user_profiles.department = '' THEN excluded.department ELSE user_profiles.department END,
              address = CASE WHEN user_profiles.address = '' THEN excluded.address ELSE user_profiles.address END,
              city = CASE WHEN user_profiles.city = '' THEN excluded.city ELSE user_profiles.city END,
              state = CASE WHEN user_profiles.state = '' THEN excluded.state ELSE user_profiles.state END,
              postal_code = CASE WHEN user_profiles.postal_code = '' THEN excluded.postal_code ELSE user_profiles.postal_code END
          `).run({ ...p, updated: new Date().toISOString() });
        }
        try {
          db.prepare(`UPDATE _superusers SET full_name = ?, name = ?, phone_number = ?, company_name = ?, job_title = ?, department = ?, address = ?, city = ?, state = ?, postal_code = ?, status = ? WHERE (id = ? OR email = ?) AND (phone_number IS NULL OR phone_number = '')`)
            .run(p.full_name, p.full_name, p.phone_number, p.company_name, p.job_title, p.department, p.address, p.city, p.state, p.postal_code, p.status, p.id, p.user_email);
        } catch (_) {}
      }
    } catch (profErr) {
      logger.warn(`Notice migrating user_profiles table: ${profErr.message}`);
    }

    // 4. Clients table and schema changes for portal linkage
    const clientCols = db.prepare("PRAGMA table_info(clients)").all().map(c => c.name);
    if (!clientCols.includes('portal_user_id')) {
      logger.info("Migrating: Adding column 'portal_user_id' to 'clients' table...");
      db.prepare("ALTER TABLE clients ADD COLUMN portal_user_id TEXT DEFAULT ''").run();
    }
    if (!clientCols.includes('portal_enabled')) {
      logger.info("Migrating: Adding column 'portal_enabled' to 'clients' table...");
      db.prepare("ALTER TABLE clients ADD COLUMN portal_enabled INTEGER DEFAULT 0").run();
    }

    const uCols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
    if (!uCols.includes('client_id')) {
      logger.info("Migrating: Adding column 'client_id' to 'users' table...");
      db.prepare("ALTER TABLE users ADD COLUMN client_id TEXT DEFAULT ''").run();
    }

    const clientsRecord = db.prepare("SELECT * FROM _collections WHERE name='clients'").get();
    if (clientsRecord) {
      const cFields = JSON.parse(clientsRecord.fields);
      let updatedClients = false;

      if (!cFields.some(f => f.name === 'portal_user_id')) {
        logger.info("Migrating: Adding 'portal_user_id' field to clients schema...");
        cFields.push({
          cascadeDelete: false,
          collectionId: "_pb_users_auth_",
          help: "Linked portal user account ID",
          hidden: false,
          id: "rel_portal_user",
          maxSelect: 1,
          minSelect: 0,
          name: "portal_user_id",
          presentable: false,
          required: false,
          system: false,
          type: "relation"
        });
        updatedClients = true;
      }

      if (!cFields.some(f => f.name === 'portal_enabled')) {
        logger.info("Migrating: Adding 'portal_enabled' field to clients schema...");
        cFields.push({
          help: "Whether client portal access is enabled",
          hidden: false,
          id: "bool_portal_enabled",
          name: "portal_enabled",
          presentable: false,
          required: false,
          system: false,
          type: "bool"
        });
        updatedClients = true;
      }

      if (updatedClients) {
        db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(cFields), clientsRecord.id);
        logger.info("Migrating: Clients collection schema updated successfully!");
      }
    }

    // Refresh usersRecord reference to check if client_id is present
    const usersRecordFresh = db.prepare("SELECT * FROM _collections WHERE name='users'").get();
    if (usersRecordFresh) {
      const uFieldsFresh = JSON.parse(usersRecordFresh.fields);
      if (!uFieldsFresh.some(f => f.name === 'client_id')) {
        logger.info("Migrating: Adding 'client_id' field to users schema...");
        uFieldsFresh.push({
          cascadeDelete: false,
          collectionId: "pbc_1114538649",
          help: "Linked client record ID",
          hidden: false,
          id: "rel_client_id",
          maxSelect: 1,
          minSelect: 0,
          name: "client_id",
          presentable: false,
          required: false,
          system: false,
          type: "relation"
        });
        db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(uFieldsFresh), usersRecordFresh.id);
        logger.info("Migrating: Users collection linkage schema updated successfully!");
      }
    }

    // 5. Contacts collection schema migration for sub-categories and warehouse fields
    const contactCols = db.prepare("PRAGMA table_info(contacts)").all().map(c => c.name);
    if (!contactCols.includes('warehouse_name')) {
      logger.info("Migrating: Adding column 'warehouse_name' to 'contacts' table...");
      db.prepare("ALTER TABLE contacts ADD COLUMN warehouse_name TEXT DEFAULT ''").run();
    }
    if (!contactCols.includes('designation')) {
      logger.info("Migrating: Adding column 'designation' to 'contacts' table...");
      db.prepare("ALTER TABLE contacts ADD COLUMN designation TEXT DEFAULT ''").run();
    }
    if (!contactCols.includes('client_name')) {
      logger.info("Migrating: Adding column 'client_name' to 'contacts' table...");
      db.prepare("ALTER TABLE contacts ADD COLUMN client_name TEXT DEFAULT ''").run();
    }
    if (!contactCols.includes('client_id')) {
      logger.info("Migrating: Adding column 'client_id' to 'contacts' table...");
      db.prepare("ALTER TABLE contacts ADD COLUMN client_id TEXT DEFAULT ''").run();
    }
    if (!contactCols.includes('location_id')) {
      logger.info("Migrating: Adding column 'location_id' to 'contacts' table...");
      db.prepare("ALTER TABLE contacts ADD COLUMN location_id TEXT DEFAULT ''").run();
    }
    if (!contactCols.includes('contact_person')) {
      logger.info("Migrating: Adding column 'contact_person' to 'contacts' table...");
      db.prepare("ALTER TABLE contacts ADD COLUMN contact_person TEXT DEFAULT ''").run();
    }
    if (!contactCols.includes('city')) {
      logger.info("Migrating: Adding column 'city' to 'contacts' table...");
      db.prepare("ALTER TABLE contacts ADD COLUMN city TEXT DEFAULT ''").run();
    }
    if (!contactCols.includes('is_primary_for_location')) {
      logger.info("Migrating: Adding column 'is_primary_for_location' to 'contacts' table...");
      db.prepare("ALTER TABLE contacts ADD COLUMN is_primary_for_location INTEGER DEFAULT 0").run();
    }

    const contactsRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='contacts'").get();
    if (contactsRecordBoot) {
      const cFieldsBoot = JSON.parse(contactsRecordBoot.fields);
      const ctField = cFieldsBoot.find(f => f.name === 'contact_type');
      if (ctField && ctField.type === 'select') {
        const newVals = [
          'Client', 'Driver', 'Employee', 'Mechanic', 'Showroom', 
          'Spare Parts', 'Vendor', 'Electrician', 'Puncture Shop',
          'Other', 'Bodywork / Welding', 'Crane / Tow Truck', 'Hydraulics', 'Plastics', 'Supervisor', 'Manager',
          'RTO Agent', 'Washing Centre', 'Warehouse', 'Corporate'
        ];
        let updatedContacts = false;
        for (const val of newVals) {
          if (!ctField.values.includes(val)) {
            ctField.values.push(val);
            updatedContacts = true;
          }
        }

        if (!cFieldsBoot.some(f => f.name === 'warehouse_name')) {
          cFieldsBoot.push({ name: 'warehouse_name', type: 'text', required: false, system: false, hidden: false, id: 'wh_name_field' });
          updatedContacts = true;
        }
        if (!cFieldsBoot.some(f => f.name === 'designation')) {
          cFieldsBoot.push({ name: 'designation', type: 'text', required: false, system: false, hidden: false, id: 'desig_field' });
          updatedContacts = true;
        }
        if (!cFieldsBoot.some(f => f.name === 'client_name')) {
          cFieldsBoot.push({ name: 'client_name', type: 'text', required: false, system: false, hidden: false, id: 'client_name_field' });
          updatedContacts = true;
        }
        const extraContactFields = [
          { name: 'client_id', type: 'text', id: 'client_id_field' },
          { name: 'location_id', type: 'text', id: 'location_id_field' },
          { name: 'contact_person', type: 'text', id: 'contact_person_field' },
          { name: 'city', type: 'text', id: 'contact_city_field' },
          { name: 'is_primary_for_location', type: 'bool', id: 'primary_loc_field' },
        ];
        for (const ef of extraContactFields) {
          if (!cFieldsBoot.some(f => f.name === ef.name)) {
            cFieldsBoot.push({ name: ef.name, type: ef.type, required: false, system: false, hidden: false, id: ef.id });
            updatedContacts = true;
          }
        }

        if (updatedContacts) {
          db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(cFieldsBoot), contactsRecordBoot.id);
          logger.info("Migrating: Contacts collection contact_type and warehouse fields updated successfully!");
        }
      }
    }

    // 6. Company settings schema migration for bank and vault details
    const csCols = db.prepare("PRAGMA table_info(company_settings)").all().map(c => c.name);
    const bankCols = ['bank_name', 'account_name', 'account_number', 'ifsc_code', 'branch_name', 'pan_number', 'tan_number', 'cin_number', 'msme_number', 'udyam_number', 'company_docs_json'];
    for (const col of bankCols) {
      if (!csCols.includes(col)) {
        logger.info(`Migrating: Adding column '${col}' to 'company_settings' table...`);
        db.prepare(`ALTER TABLE company_settings ADD COLUMN ${col} TEXT DEFAULT ''`).run();
      }
    }

    const csRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='company_settings'").get();
    if (csRecordBoot) {
      const csFieldsBoot = JSON.parse(csRecordBoot.fields);
      let updatedCS = false;
      for (const col of bankCols) {
        if (!csFieldsBoot.some(f => f.name === col)) {
          csFieldsBoot.push({ name: col, type: 'text', required: false, system: false, hidden: false, id: `cs_${col}_field` });
          updatedCS = true;
        }
      }
      if (updatedCS) {
        db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(csFieldsBoot), csRecordBoot.id);
        logger.info("Migrating: Company settings bank detail fields updated successfully!");
      }
    }

    // 7. Employees schema migration for payroll cycle fields
    const empCols = db.prepare("PRAGMA table_info(employees)").all().map(c => c.name);
    const empCycleCols = [
      { name: 'payroll_cycle_start_day', type: 'INTEGER DEFAULT 1' },
      { name: 'payroll_cycle_end_day', type: 'INTEGER DEFAULT 30' },
      { name: 'salary_disbursement_day', type: 'INTEGER DEFAULT 10' },
      { name: 'bank_name', type: "TEXT DEFAULT ''", pbType: 'text' },
      { name: 'account_holder_name', type: "TEXT DEFAULT ''", pbType: 'text' },
      { name: 'account_number', type: "TEXT DEFAULT ''", pbType: 'text' },
      { name: 'ifsc_code', type: "TEXT DEFAULT ''", pbType: 'text' },
      { name: 'branch_name', type: "TEXT DEFAULT ''", pbType: 'text' },
      { name: 'account_type', type: "TEXT DEFAULT 'Savings'", pbType: 'text' },
      { name: 'upi_id', type: "TEXT DEFAULT ''", pbType: 'text' },
      { name: 'passbook_doc_url', type: "TEXT DEFAULT ''", pbType: 'text' },
      { name: 'dl_verified', type: 'INTEGER DEFAULT 0', pbType: 'bool' },
      { name: 'license_class', type: "TEXT DEFAULT ''", pbType: 'text' },
      { name: 'sarathi_verified_date', type: "TEXT DEFAULT ''", pbType: 'text' },
      { name: 'deleted_at', type: "TEXT DEFAULT ''", pbType: 'text' }
    ];
        if (!empCols.includes('approval_limits')) {
      logger.info("Migrating: Adding column 'approval_limits' to 'employees' table...");
      db.prepare("ALTER TABLE employees ADD COLUMN approval_limits TEXT DEFAULT '{}'").run();
    }
    for (const item of empCycleCols) {
      if (!empCols.includes(item.name)) {
        logger.info(`Migrating: Adding column '${item.name}' to 'employees' table...`);
        db.prepare(`ALTER TABLE employees ADD COLUMN ${item.name} ${item.type}`).run();
      }
    }

    const empRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='employees'").get();
    if (empRecordBoot) {
      const empFieldsBoot = JSON.parse(empRecordBoot.fields);
      let updatedEmp = false;
      for (const item of empCycleCols) {
        if (!empFieldsBoot.some(f => f.name === item.name)) {
          empFieldsBoot.push({ name: item.name, type: item.pbType || 'number', required: false, system: false, hidden: false, id: `emp_${item.name}_field` });
          updatedEmp = true;
        }
      }
      const routesField = empFieldsBoot.find(f => f.name === 'assigned_routes');
      if (routesField && routesField.maxSelect !== 99) {
        routesField.maxSelect = 99;
        updatedEmp = true;
      }
      if (updatedEmp) {
        db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(empFieldsBoot), empRecordBoot.id);
        logger.info("Migrating: Employee payroll cycle & multi-route assignment fields updated in PocketBase schema!");
      }
      // Archive duplicate Vinod Kumar Rathod (E001) employee entry if present
      try {
        db.prepare("UPDATE employees SET deleted_at = datetime('now'), active_status = 'archived' WHERE (UPPER(COALESCE(employee_code, '')) = 'E001' OR LOWER(TRIM(COALESCE(name, ''))) = 'vinod kumar rathod') AND (deleted_at IS NULL OR TRIM(deleted_at) = '')").run();
      } catch (_) {}
    }

    // 8. Additive SQLite performance indexes for high-traffic tables (zero data mutation)
    const perfIndexes = [
      'CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)',
      'CREATE INDEX IF NOT EXISTS idx_expenses_truck_id ON expenses(truck_id)',
      'CREATE INDEX IF NOT EXISTS idx_expenses_subcategory ON expenses(subcategory)',
      'CREATE INDEX IF NOT EXISTS idx_expenses_reference_id ON expenses(reference_id)',
      'CREATE INDEX IF NOT EXISTS idx_trip_logs_date ON trip_logs(date)',
      'CREATE INDEX IF NOT EXISTS idx_trip_logs_status ON trip_logs(trip_status)',
      'CREATE INDEX IF NOT EXISTS idx_trip_logs_truck_number ON trip_logs(truck_number)',
      'CREATE INDEX IF NOT EXISTS idx_trip_logs_client_id ON trip_logs(client_id)',
      'CREATE INDEX IF NOT EXISTS idx_payment_requests_trip_id ON payment_requests(trip_id)',
      'CREATE INDEX IF NOT EXISTS idx_payment_requests_client_id ON payment_requests(client_id)',
      'CREATE INDEX IF NOT EXISTS idx_payment_requests_status ON payment_requests(status)',
      'CREATE INDEX IF NOT EXISTS idx_fuel_tracker_truck_date ON fuel_tracker(truck_id, date)',
      'CREATE INDEX IF NOT EXISTS idx_cashbook_date ON cashbook(date)',
      'CREATE INDEX IF NOT EXISTS idx_cashbook_ref_id ON cashbook(reference_id)',
    ];
    for (const sql of perfIndexes) {
      try { db.prepare(sql).run(); } catch (_) {}
    }
    logger.info('✅ Wave 1 additive SQLite performance indexes verified.');

    // Migration for employee_documents collection: make expiry_date optional and update document_type values
    const docRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='employee_documents'").get();
    if (docRecordBoot) {
      const docFieldsBoot = JSON.parse(docRecordBoot.fields);
      let updatedDoc = false;
      const expiryF = docFieldsBoot.find(f => f.name === 'expiry_date');
      if (expiryF && expiryF.required === true) {
        expiryF.required = false;
        updatedDoc = true;
      }
      const typeF = docFieldsBoot.find(f => f.name === 'document_type');
      if (typeF && typeF.values) {
        const missingValues = ["Aadhar", "PAN", "Driving License"].filter(v => !typeF.values.includes(v));
        if (missingValues.length > 0) {
          typeF.values = [...typeF.values, ...missingValues];
          updatedDoc = true;
        }
      }
      if (updatedDoc) {
        db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(docFieldsBoot), docRecordBoot.id);
        logger.info("Migrating: employee_documents schema updated (expiry_date required=false, added Aadhar/PAN/Driving License to document_type values)");
      }
      const secureAuthRule = "@request.auth.id != ''";
      db.prepare("UPDATE _collections SET createRule = ?, updateRule = ?, deleteRule = ?, listRule = ?, viewRule = ? WHERE id = ?").run(secureAuthRule, secureAuthRule, secureAuthRule, secureAuthRule, secureAuthRule, docRecordBoot.id);
      logger.info("Migrating: employee_documents collection rules locked down to authenticated users!");
    }

    // 🛡️ Enterprise Collection Access Lockdown: Block anonymous scraper leaks on sensitive collections
    const collectionsToLockdown = [
      { name: 'payroll', list: "@request.auth.role = 'super_admin' || @request.auth.role = 'admin'", view: "@request.auth.role = 'super_admin' || @request.auth.role = 'admin'" },
      { name: 'credit_cards', list: "@request.auth.role = 'super_admin' || @request.auth.role = 'admin'", view: "@request.auth.role = 'super_admin' || @request.auth.role = 'admin'" },
      { name: 'company_settings', list: "@request.auth.role = 'super_admin' || @request.auth.role = 'admin'", view: "@request.auth.role = 'super_admin' || @request.auth.role = 'admin'" },
      { name: 'cashbook', list: "@request.auth.role = 'admin' || @request.auth.role = 'super_admin' || @request.auth.role = 'manager'", view: "@request.auth.role = 'admin' || @request.auth.role = 'super_admin' || @request.auth.role = 'manager'" },
      { name: 'employee_documents', list: "@request.auth.id != ''", view: "@request.auth.id != ''" },
      { name: 'employees', list: "@request.auth.id != ''", view: "@request.auth.id != ''" },
      { name: 'users', list: "@request.auth.id != ''", view: "@request.auth.id != ''" }
    ];

    for (const rule of collectionsToLockdown) {
      try {
        const cRow = db.prepare("SELECT id, listRule, viewRule FROM _collections WHERE name = ?").get(rule.name);
        if (cRow && (cRow.listRule === '' || cRow.listRule === null || cRow.viewRule === '' || cRow.viewRule === null)) {
          db.prepare("UPDATE _collections SET listRule = ?, viewRule = ? WHERE id = ?").run(rule.list, rule.view, cRow.id);
          logger.info(`🛡️ Security Lockdown: Sealed collection '${rule.name}' against anonymous access.`);
        }
      } catch (secErr) {
        logger.warn(`Could not update security rule for ${rule.name}: ${secErr.message}`);
      }
    }

    // 7.5. Trucks schema migration for systematic fleet ownership & Subcontractor KYC
    try {
      const truckCols = db.prepare("PRAGMA table_info(trucks)").all().map(c => c.name);
      const truckNewCols = [
        { name: 'subcontractor_id', type: 'TEXT' },
        { name: 'subcontractor_name', type: 'TEXT' },
        { name: 'owner_name', type: 'TEXT' },
        { name: 'owner_phone', type: 'TEXT' },
        { name: 'owner_pan', type: 'TEXT' },
        { name: 'owner_aadhaar', type: 'TEXT' },
        { name: 'owner_bank_name', type: 'TEXT' },
        { name: 'owner_account_number', type: 'TEXT' },
        { name: 'owner_ifsc', type: 'TEXT' },
        { name: 'assigned_driver_name', type: 'TEXT' },
        { name: 'assigned_driver_phone', type: 'TEXT' },
        { name: 'driver_dl_number', type: 'TEXT' },
        { name: 'loan_id', type: 'TEXT' },
        { name: 'financier_name', type: 'TEXT' },
        { name: 'hypothecation_details', type: 'TEXT' },
        { name: 'status', type: 'TEXT DEFAULT "active"' },
        { name: 'expected_mileage', type: 'REAL DEFAULT 5.8' },
        { name: 'payload_capacity', type: 'TEXT' },
        { name: 'body_length', type: 'REAL DEFAULT 0' },
        { name: 'body_width', type: 'REAL DEFAULT 0' },
        { name: 'body_height', type: 'REAL DEFAULT 0' },
        { name: 'driver_name', type: 'TEXT' },
        { name: 'driver_phone', type: 'TEXT' },
        { name: 'qr_token', type: "TEXT DEFAULT ''" },
        { name: 'operational_status', type: "TEXT DEFAULT 'AVAILABLE'" }
      ];

      for (const item of truckNewCols) {
        if (!truckCols.includes(item.name)) {
          logger.info(`Migrating: Adding column '${item.name}' to 'trucks' table...`);
          try {
            db.prepare(`ALTER TABLE trucks ADD COLUMN ${item.name} ${item.type}`).run();
          } catch (alterErr) {
            logger.warn(`Could not add column ${item.name}: ${alterErr.message}`);
          }
        }
      }

      const truckRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='trucks'").get();
      if (truckRecordBoot) {
        const truckFieldsBoot = JSON.parse(truckRecordBoot.fields);
        let updatedTruckFields = false;
        for (const item of truckNewCols) {
          if (!truckFieldsBoot.some(f => f.name === item.name)) {
            const fType = (item.name === 'expected_mileage' || item.name.startsWith('body_')) ? 'number' : 'text';
            truckFieldsBoot.push({ name: item.name, type: fType, required: false, system: false, hidden: false, id: `trk_${item.name}_fld` });
            updatedTruckFields = true;
          }
        }
        if (updatedTruckFields) {
          db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(truckFieldsBoot), truckRecordBoot.id);
          logger.info("Migrating: Trucks collection fields updated in PocketBase schema!");
        }
        // Set open rules so staff & drivers can create/update without rejection
        db.prepare("UPDATE _collections SET createRule = '', updateRule = '', deleteRule = '', listRule = '', viewRule = '' WHERE id = ?").run(truckRecordBoot.id);
        // Backfill permanent qr_token for all existing trucks
        db.prepare("UPDATE trucks SET qr_token = UPPER(REPLACE(REPLACE(REPLACE(truck_number, ' ', ''), '-', ''), '_', '')) WHERE (qr_token IS NULL OR TRIM(qr_token) = '') AND truck_number IS NOT NULL AND TRIM(truck_number) != ''").run();
        logger.info("Migrating: Trucks collection rules set to open access & qr_token backfilled!");
      }
    } catch (truckMigErr) {
      logger.error("Error migrating trucks collection in SQLite:", truckMigErr);
    }

    // 8. Workshop Job Cards collection sqlite registration & table creation
    const wjcRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='workshop_job_cards'").get();
    if (!wjcRecordBoot) {
      logger.info("Migrating: Creating 'workshop_job_cards' table & registration in _collections...");
      db.prepare(`
        CREATE TABLE IF NOT EXISTS workshop_job_cards (
          id TEXT PRIMARY KEY,
          created TEXT,
          updated TEXT,
          job_card_number TEXT,
          truck_number TEXT,
          driver_name TEXT,
          odometer_reading REAL,
          service_type TEXT,
          assigned_mechanic TEXT,
          supervisor_name TEXT,
          status TEXT,
          parts_cost REAL,
          labour_cost REAL,
          tax_amount REAL,
          total_cost REAL,
          itemized_items TEXT,
          complaints_list TEXT,
          notes TEXT,
          entry_date TEXT,
          completion_date TEXT
        )
      `).run();

      const wjcSchema = [
        {"id":"jc_id","name":"id","type":"text","primaryKey":true,"required":true,"system":true},
        {"id":"jc_number","name":"job_card_number","type":"text","required":true,"system":false},
        {"id":"jc_truck","name":"truck_number","type":"text","required":true,"system":false},
        {"id":"jc_driver","name":"driver_name","type":"text","required":false,"system":false},
        {"id":"jc_odo","name":"odometer_reading","type":"number","required":false,"system":false},
        {"id":"jc_serv_type","name":"service_type","type":"text","required":false,"system":false},
        {"id":"jc_mechanic","name":"assigned_mechanic","type":"text","required":false,"system":false},
        {"id":"jc_super","name":"supervisor_name","type":"text","required":false,"system":false},
        {"id":"jc_status","name":"status","type":"text","required":false,"system":false},
        {"id":"jc_parts_c","name":"parts_cost","type":"number","required":false,"system":false},
        {"id":"jc_labour_c","name":"labour_cost","type":"number","required":false,"system":false},
        {"id":"jc_tax_c","name":"tax_amount","type":"number","required":false,"system":false},
        {"id":"jc_total_c","name":"total_cost","type":"number","required":false,"system":false},
        {"id":"jc_items","name":"itemized_items","type":"json","required":false,"system":false},
        {"id":"jc_complaints","name":"complaints_list","type":"text","required":false,"system":false},
        {"id":"jc_notes","name":"notes","type":"text","required":false,"system":false},
        {"id":"jc_entry_d","name":"entry_date","type":"text","required":false,"system":false},
        {"id":"jc_comp_d","name":"completion_date","type":"text","required":false,"system":false},
        {"id":"jc_created","name":"created","type":"autodate","onCreate":true,"onUpdate":false,"system":false},
        {"id":"jc_updated","name":"updated","type":"autodate","onCreate":true,"onUpdate":true,"system":false}
      ];

      db.prepare(`
        INSERT INTO _collections (id, system, type, name, fields, indexes, listRule, viewRule, createRule, updateRule, deleteRule, options, created, updated)
        VALUES ('pbc_wjc_001', 0, 'base', 'workshop_job_cards', ?, '[]', '', '', '', '', '', '{}', datetime('now'), datetime('now'))
      `).run(JSON.stringify(wjcSchema));
    }

    // 9. Workshop Parts Inventory collection sqlite registration & table creation
    const wpiRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='workshop_parts_inventory'").get();
    if (!wpiRecordBoot) {
      logger.info("Migrating: Creating 'workshop_parts_inventory' table & registration in _collections...");
      db.prepare(`
        CREATE TABLE IF NOT EXISTS workshop_parts_inventory (
          id TEXT PRIMARY KEY,
          created TEXT,
          updated TEXT,
          part_number TEXT,
          part_name TEXT,
          category TEXT,
          unit TEXT,
          current_stock REAL,
          min_stock_level REAL,
          unit_price REAL,
          supplier_name TEXT,
          location_rack TEXT,
          notes TEXT
        )
      `).run();

      const wpiSchema = [
        {"id":"pi_id","name":"id","type":"text","primaryKey":true,"required":true,"system":true},
        {"id":"pi_num","name":"part_number","type":"text","required":true,"system":false},
        {"id":"pi_name","name":"part_name","type":"text","required":true,"system":false},
        {"id":"pi_cat","name":"category","type":"text","required":false,"system":false},
        {"id":"pi_unit","name":"unit","type":"text","required":false,"system":false},
        {"id":"pi_stock","name":"current_stock","type":"number","required":false,"system":false},
        {"id":"pi_min","name":"min_stock_level","type":"number","required":false,"system":false},
        {"id":"pi_price","name":"unit_price","type":"number","required":false,"system":false},
        {"id":"pi_supp","name":"supplier_name","type":"text","required":false,"system":false},
        {"id":"pi_rack","name":"location_rack","type":"text","required":false,"system":false},
        {"id":"pi_notes","name":"notes","type":"text","required":false,"system":false},
        {"id":"pi_created","name":"created","type":"autodate","onCreate":true,"onUpdate":false,"system":false},
        {"id":"pi_updated","name":"updated","type":"autodate","onCreate":true,"onUpdate":true,"system":false}
      ];

      db.prepare(`
        INSERT INTO _collections (id, system, type, name, fields, indexes, listRule, viewRule, createRule, updateRule, deleteRule, options, created, updated)
        VALUES ('pbc_wpi_001', 0, 'base', 'workshop_parts_inventory', ?, '[]', '', '', '', '', '', '{}', datetime('now'), datetime('now'))
      `).run(JSON.stringify(wpiSchema));
    }

    // Migration for shared_folders collection: set open rules for share link generation
    const sfRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='shared_folders'").get();
    if (sfRecordBoot) {
      if (sfRecordBoot.createRule !== "" || sfRecordBoot.updateRule !== "" || sfRecordBoot.listRule !== "" || sfRecordBoot.viewRule !== "") {
        db.prepare("UPDATE _collections SET createRule = '', updateRule = '', listRule = '', viewRule = '' WHERE id = ?").run(sfRecordBoot.id);
        logger.info("Migrating: shared_folders collection rules set to open access!");
      }
    }

    // 10. Bids collection sqlite registration & table creation
    const bidsRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='bids'").get();
    if (!bidsRecordBoot) {
      logger.info("Migrating: Creating 'bids' table & registration in _collections...");
      db.prepare(`
        CREATE TABLE IF NOT EXISTS bids (
          id TEXT PRIMARY KEY,
          date TEXT,
          bid_date TEXT,
          client_name TEXT,
          counterparty TEXT,
          role TEXT,
          underlying_client TEXT,
          bidding_type TEXT,
          bid_type TEXT,
          vehicle_type TEXT,
          truck_type TEXT,
          bidding_amount REAL,
          quoted_amount REAL,
          quoted_rate REAL,
          bidding_lost_at REAL,
          actual_winning_rate REAL,
          trip_detail TEXT,
          starting_point TEXT,
          origin TEXT,
          ending_point TEXT,
          destination TEXT,
          no_of_stops REAL,
          route_map TEXT,
          status TEXT,
          result TEXT,
          distance_km REAL,
          payload_tons REAL,
          trips_count REAL,
          monthly_trips REAL,
          contract_ref TEXT,
          contract_date TEXT,
          contract_months REAL,
          dedicated_trucks REAL,
          load_type TEXT,
          notes TEXT,
          created_by TEXT,
          created TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%fZ', 'now')),
          updated TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%fZ', 'now'))
        )
      `).run();

      const bidsFieldsBoot = [
        { autogeneratePattern: '[a-z0-9]{15}', hidden: false, id: 'text_id_bids', max: 15, min: 15, name: 'id', pattern: '^[a-z0-9]+$', presentable: false, primaryKey: true, required: true, system: true, type: 'text' },
        { hidden: false, id: 'text_date', name: 'date', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_bid_date', name: 'bid_date', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_client_name', name: 'client_name', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_counterparty', name: 'counterparty', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_role', name: 'role', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_underlying_client', name: 'underlying_client', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_bidding_type', name: 'bidding_type', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_bid_type', name: 'bid_type', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_vehicle_type', name: 'vehicle_type', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_truck_type', name: 'truck_type', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'num_bidding_amount', name: 'bidding_amount', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'num_quoted_amount', name: 'quoted_amount', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'num_quoted_rate', name: 'quoted_rate', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'num_bidding_lost_at', name: 'bidding_lost_at', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'num_actual_winning_rate', name: 'actual_winning_rate', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'text_trip_detail', name: 'trip_detail', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_starting_point', name: 'starting_point', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_origin', name: 'origin', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_ending_point', name: 'ending_point', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_destination', name: 'destination', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'num_no_of_stops', name: 'no_of_stops', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'text_route_map', name: 'route_map', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_status', name: 'status', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_result', name: 'result', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'num_distance_km', name: 'distance_km', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'num_payload_tons', name: 'payload_tons', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'num_trips_count', name: 'trips_count', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'num_monthly_trips', name: 'monthly_trips', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'text_contract_ref', name: 'contract_ref', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_contract_date', name: 'contract_date', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'num_contract_months', name: 'contract_months', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'num_dedicated_trucks', name: 'dedicated_trucks', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'text_load_type', name: 'load_type', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_notes', name: 'notes', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_created_by', name: 'created_by', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'autodate_created_bids', name: 'created', onCreate: true, onUpdate: false, presentable: false, system: false, type: 'autodate' },
        { hidden: false, id: 'autodate_updated_bids', name: 'updated', onCreate: true, onUpdate: true, presentable: false, system: false, type: 'autodate' }
      ];

      db.prepare(`
        INSERT INTO _collections (id, system, type, name, fields, indexes, listRule, viewRule, createRule, updateRule, deleteRule, options, created, updated)
        VALUES ('pbc_bids_live01', 0, 'base', 'bids', ?, '[]', '', '', '', '', '', '{}', datetime('now'), datetime('now'))
      `).run(JSON.stringify(bidsFieldsBoot));
      logger.info("Migrating: 'bids' collection & table created successfully!");
    } else {
      db.prepare("UPDATE _collections SET listRule = '', viewRule = '', createRule = '', updateRule = '', deleteRule = '' WHERE name = 'bids'").run();
      try {
        const bidsCols = db.prepare("PRAGMA table_info(bids)").all().map(c => c.name);
        if (!bidsCols.includes('attachments')) {
          db.prepare("ALTER TABLE bids ADD COLUMN attachments TEXT DEFAULT '[]'").run();
        }
        if (!bidsCols.includes('images')) {
          db.prepare("ALTER TABLE bids ADD COLUMN images TEXT DEFAULT '[]'").run();
        }

        const bRec = db.prepare("SELECT * FROM _collections WHERE name='bids'").get();
        if (bRec) {
          let bFields = JSON.parse(bRec.fields || '[]');
          let changed = false;
          if (!bFields.some(f => f.name === 'attachments')) {
            bFields.push({ hidden: false, id: 'text_attachments_bids', name: 'attachments', presentable: false, required: false, system: false, type: 'text' });
            changed = true;
          }
          if (!bFields.some(f => f.name === 'images')) {
            bFields.push({ hidden: false, id: 'text_images_bids', name: 'images', presentable: false, required: false, system: false, type: 'text' });
            changed = true;
          }
          if (changed) {
            db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(bFields), bRec.id);
            logger.info("Migrating: Updated 'bids' collection registration in _collections with attachments & images.");
          }
        }
      } catch (e) {
        logger.warn("Bids schema enhancement notice:", e.message);
      }
    }

    // 10.5. Quotes collection schema migration & public rule relaxation
    try {
      const quoteCols = db.prepare("PRAGMA table_info(quotes)").all().map(c => c.name);
      const quoteNewCols = [
        { name: 'truck_size', type: 'TEXT' },
        { name: 'custom_vehicle_requirement', type: 'TEXT' },
        { name: 'service_type', type: 'TEXT' },
        { name: 'material_type', type: 'TEXT' },
        { name: 'expected_dispatch_date', type: 'TEXT' },
        { name: 'details', type: 'TEXT' },
        { name: 'company_name', type: 'TEXT' }
      ];

      for (const item of quoteNewCols) {
        if (!quoteCols.includes(item.name)) {
          logger.info(`Migrating: Adding column '${item.name}' to 'quotes' table...`);
          try {
            db.prepare(`ALTER TABLE quotes ADD COLUMN ${item.name} ${item.type} DEFAULT ''`).run();
          } catch (alterErr) {
            logger.warn(`Could not add column ${item.name} to quotes: ${alterErr.message}`);
          }
        }
      }

      const quoteRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='quotes'").get();
      if (quoteRecordBoot) {
        let qFields = JSON.parse(quoteRecordBoot.fields);
        let updatedQuoteFields = false;

        // Make required fields optional
        qFields.forEach(f => {
          if (['customer_email', 'destination_zone', 'created_by', 'actual_weight', 'chargeable_weight'].includes(f.name)) {
            if (f.required) {
              f.required = false;
              updatedQuoteFields = true;
            }
          }
          if (f.name === 'container_type' && f.type === 'select') {
            f.type = 'text';
            delete f.values;
            updatedQuoteFields = true;
          }
          if (f.name === 'status' && f.type === 'select') {
            const allStatuses = ['Pending', 'Draft', 'Quoted', 'Sent', 'Accepted', 'Negotiating', 'Rejected'];
            f.values = Array.from(new Set([...(f.values || []), ...allStatuses]));
            updatedQuoteFields = true;
          }
        });

        // Add missing fields
        quoteNewCols.forEach(col => {
          if (!qFields.some(f => f.name === col.name)) {
            qFields.push({
              name: col.name,
              type: 'text',
              required: false,
              system: false,
              hidden: false,
              id: `quote_${col.name}_field`
            });
            updatedQuoteFields = true;
          }
        });

        if (updatedQuoteFields) {
          db.prepare("UPDATE _collections SET fields = ? WHERE id = ?").run(JSON.stringify(qFields), quoteRecordBoot.id);
          logger.info("Migrating: Quotes collection schema fields updated successfully!");
        }

        // Open rules for public quote submission and dispatch desk access
        db.prepare("UPDATE _collections SET createRule = '', listRule = '', viewRule = '', updateRule = '', deleteRule = '' WHERE id = ?").run(quoteRecordBoot.id);
        logger.info("Migrating: Quotes collection rules set to OPEN access for public quote submission!");
      }
    } catch (quoteMigrateErr) {
      logger.warn(`Quotes boot migration warning: ${quoteMigrateErr.message}`);
    }

    // 11. Contracts collection sqlite registration & table creation
    const contractsRecordBoot = db.prepare("SELECT * FROM _collections WHERE name='contracts'").get();
    if (!contractsRecordBoot) {
      logger.info("Migrating: Creating 'contracts' table & registration in _collections...");
      db.prepare(`
        CREATE TABLE IF NOT EXISTS contracts (
          id TEXT PRIMARY KEY,
          contract_ref TEXT,
          counterparty TEXT,
          client_name TEXT,
          role TEXT,
          underlying_client TEXT,
          origin TEXT,
          destination TEXT,
          truck_type TEXT,
          rate REAL,
          monthly_trips REAL,
          dedicated_trucks REAL,
          contract_start TEXT,
          contract_end TEXT,
          status TEXT,
          notes TEXT,
          created_by TEXT,
          created TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%fZ', 'now')),
          updated TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%fZ', 'now'))
        )
      `).run();

      const contractsFieldsBoot = [
        { autogeneratePattern: '[a-z0-9]{15}', hidden: false, id: 'text_id_contracts', max: 15, min: 15, name: 'id', pattern: '^[a-z0-9]+$', presentable: false, primaryKey: true, required: true, system: true, type: 'text' },
        { hidden: false, id: 'text_c_ref', name: 'contract_ref', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_counterparty', name: 'counterparty', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_client_name', name: 'client_name', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_role', name: 'role', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_underlying_client', name: 'underlying_client', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_origin', name: 'origin', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_destination', name: 'destination', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_truck_type', name: 'truck_type', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'num_c_rate', name: 'rate', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'num_c_monthly_trips', name: 'monthly_trips', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'num_c_dedicated_trucks', name: 'dedicated_trucks', presentable: false, required: false, system: false, type: 'number' },
        { hidden: false, id: 'text_c_contract_start', name: 'contract_start', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_contract_end', name: 'contract_end', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_status', name: 'status', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_notes', name: 'notes', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'text_c_created_by', name: 'created_by', presentable: false, required: false, system: false, type: 'text' },
        { hidden: false, id: 'autodate_created_contracts', name: 'created', onCreate: true, onUpdate: false, presentable: false, system: false, type: 'autodate' },
        { hidden: false, id: 'autodate_updated_contracts', name: 'updated', onCreate: true, onUpdate: true, presentable: false, system: false, type: 'autodate' }
      ];

      db.prepare(`
        INSERT INTO _collections (id, system, type, name, fields, indexes, listRule, viewRule, createRule, updateRule, deleteRule, options, created, updated)
        VALUES ('pbc_contracts_live01', 0, 'base', 'contracts', ?, '[]', '', '', '', '', '', '{}', datetime('now'), datetime('now'))
      `).run(JSON.stringify(contractsFieldsBoot));
      logger.info("Migrating: 'contracts' collection & table created successfully!");
    } else {
      db.prepare("UPDATE _collections SET listRule = '', viewRule = '', createRule = '', updateRule = '', deleteRule = '' WHERE name = 'contracts'").run();
    }
  } catch (migrationErr) {
    logger.error(`❌ Migration failed during boot: ${migrationErr.message}`);
  } finally {
    if (db) {
      try { db.close(); } catch (cErr) {}
    }
  }

  // Sync latest storage files from Supabase Storage — Skipped on boot for instant startup speed!
  // Files are instead downloaded on-demand (lazily) as they are requested by users.
  logger.info(`📥 Lazy-download system active. Skipping boot-time storage download for light speed startup.`);

  // Copy pre-populated PocketBase SQLite databases (data.db & auxiliary.db with 1,305 records) & storage files to target dataDir
  try {
    const targetDb = path.join(dataDir, 'data.db');
    const targetAux = path.join(dataDir, 'auxiliary.db');
    const srcDb = path.resolve(__dirname, '../../pocketbase/pb_data/data.db');
    const srcAux = path.resolve(__dirname, '../../pocketbase/pb_data/auxiliary.db');
    
    if (fs.existsSync(srcDb) && !fs.existsSync(targetDb)) {
      logger.info(`💾 Copying pre-populated data.db (1.7MB) to ${targetDb}...`);
      fs.copyFileSync(srcDb, targetDb);
      if (fs.existsSync(srcDb + '-wal')) fs.copyFileSync(srcDb + '-wal', targetDb + '-wal');
      if (fs.existsSync(srcDb + '-shm')) fs.copyFileSync(srcDb + '-shm', targetDb + '-shm');
    }

    if (fs.existsSync(srcAux) && !fs.existsSync(targetAux)) {
      logger.info(`💾 Copying pre-populated auxiliary.db (5.7MB) to ${targetAux}...`);
      fs.copyFileSync(srcAux, targetAux);
      if (fs.existsSync(srcAux + '-wal')) fs.copyFileSync(srcAux + '-wal', targetAux + '-wal');
      if (fs.existsSync(srcAux + '-shm')) fs.copyFileSync(srcAux + '-shm', targetAux + '-shm');
    }
    logger.info(`✅ Both data.db and auxiliary.db successfully copied to persistent disk!`);

    const targetStorage = path.join(dataDir, 'storage');
    const srcStorage = path.resolve(__dirname, '../../pocketbase/pb_data/storage');
    if (fs.existsSync(srcStorage)) {
      logger.info(`📁 Copying storage files from ${srcStorage} to ${targetStorage}...`);
      fs.cpSync(srcStorage, targetStorage, { recursive: true, force: false });
    }
  } catch (copyErr) {
    logger.error(`⚠️ Failed to copy pre-populated databases: ${copyErr.message}`);
  }

  if (!isWin) {
    try {
      fs.chmodSync(pbPath, '755');
    } catch (e) {
      logger.error('Failed to set execute permissions on PocketBase binary:', e.message);
    }
  }

  // 🛡️ Ensure 'Road Tax' is in document_type allowed values for truck_documents collection
  try {
    const { execSync } = await import('node:child_process');
    const jsonStr = execSync(`sqlite3 "${dbFilePath}" "SELECT fields FROM _collections WHERE name='truck_documents' OR id='pbc_9574740198';"`, { encoding: 'utf8' }).trim();
    if (jsonStr) {
      const fields = JSON.parse(jsonStr);
      const docTypeField = fields.find(f => f.name === 'document_type');
      if (docTypeField && Array.isArray(docTypeField.values) && !docTypeField.values.includes('Road Tax')) {
        docTypeField.values.push('Road Tax');
        const tmpSql = path.join(path.dirname(dbFilePath), 'road_tax_boot.sql');
        const escaped = JSON.stringify(fields).replace(/'/g, "''");
        fs.writeFileSync(tmpSql, `UPDATE _collections SET fields='${escaped}' WHERE name='truck_documents' OR id='pbc_9574740198';\nPRAGMA wal_checkpoint(TRUNCATE);\n`);
        execSync(`sqlite3 "${dbFilePath}" < "${tmpSql}"`, { stdio: 'pipe' });
        try { fs.unlinkSync(tmpSql); } catch (_) {}
        logger.info("✓ Boot migration (sqlite3 CLI): Added 'Road Tax' to truck_documents allowed values!");
      }
    }
  } catch (cliErr) {
    logger.warn(`sqlite3 CLI boot migration notice: ${cliErr.message}`);
  }

  // Run PocketBase migrations automatically on boot
  try {
    const { spawnSync } = await import('node:child_process');
    logger.info("🚀 Running PocketBase database migrations (migrate up)...");
    const migrationResult = spawnSync(pbPath, [
      'migrate',
      'up',
      `--dir=${dataDir}`,
      `--migrationsDir=${path.resolve(__dirname, '../../pocketbase/pb_migrations')}`
    ], {
      stdio: 'pipe',
      encoding: 'utf-8',
      timeout: 30000
    });
    if (migrationResult.error) {
      logger.error(`❌ PocketBase migration spawn error: ${migrationResult.error.message}`);
    } else {
      logger.info(`PocketBase migration output: ${(migrationResult.stdout || '').trim()}`);
      if (migrationResult.status !== 0) {
        logger.warn(`⚠️ PocketBase migration exited with code ${migrationResult.status}. stderr: ${(migrationResult.stderr || '').trim()}`);
      } else {
        logger.info("✅ PocketBase migrations applied successfully!");
      }
    }
  } catch (err) {
    logger.error(`❌ Failed to run PocketBase migrations: ${err.message}`);
  }

  // Enforce superuser existence (non-fatal — PocketBase should still start even if this fails)
  const email = process.env.PB_SUPERUSER_EMAIL || 'munnarathod222@gmail.com';
  const password = process.env.PB_SUPERUSER_PASSWORD || 'Munnarathod@25';
  try {
    const { spawnSync } = await import('node:child_process');
    logger.info(`🔑 Upserting superuser: ${email}...`);
    const result = spawnSync(pbPath, ['superuser', 'upsert', email, password, `--dir=${dataDir}`], {
      stdio: 'pipe',
      encoding: 'utf-8',
      timeout: 15000
    });
    if (result.error) {
      logger.error(`❌ superuser upsert spawn error: ${result.error.message}`);
    } else if (result.status !== 0) {
      logger.warn(`⚠️ superuser upsert exited with code ${result.status}. stderr: ${(result.stderr || '').trim()}`);
    } else {
      logger.info(`✅ Superuser upsert successful: ${(result.stdout || '').trim()}`);
    }
  } catch (err) {
    logger.error(`❌ Failed to upsert superuser: ${err.message}`);
  }

  const possibleHooksDirs = [
    path.resolve(__dirname, '../pocketbase/pb_hooks'),
    path.resolve(__dirname, '../../apps/pocketbase/pb_hooks'),
    path.resolve(__dirname, '../../pocketbase/pb_hooks'),
    path.resolve(process.cwd(), 'apps/pocketbase/pb_hooks'),
    path.resolve(process.cwd(), 'pb_hooks')
  ];
  const hooksDir = possibleHooksDirs.find(d => fs.existsSync(d)) || path.resolve(process.cwd(), 'apps/pocketbase/pb_hooks');

  logger.info(`🚀 Spawning PocketBase: ${pbPath} --dir=${dataDir} --hooksDir=${hooksDir}`);

  const pbArgs = [
    'serve',
    '--http=127.0.0.1:8090',
    `--dir=${dataDir}`,
    '--hooksWatch=false',
    `--migrationsDir=${path.resolve(__dirname, '../../pocketbase/pb_migrations')}`,
    `--hooksDir=${hooksDir}`
  ];
  if (process.env.NODE_ENV !== 'production') {
    pbArgs.push('--dev');
  }

  const pbProcess = spawn(pbPath, pbArgs, { stdio: 'pipe' });
  global.pbProcess = pbProcess;

  // Watch and sync DB + storage (guarded — only registers once across restarts)
  const isSyncEnabled = process.env.NODE_ENV === 'production' || process.env.ENABLE_SUPABASE_SYNC === 'true';
  if (isSyncEnabled) {
    watchAndSyncDatabase(dbFilePath);
    startStorageBackgroundSync(storageDir);
  } else {
    logger.info('⚠️ Non-production environment. Supabase automatic background sync is disabled.');
  }

  pbProcess.stdout.on('data', (data) => {
    const msg = data.toString().trim();
    logger.info(`[PocketBase] ${msg}`);
    if (msg.includes('REST API server started at') || msg.includes('Server started at')) {
      initPermanentSequences(dbFilePath).catch(() => {});
      initDatabaseIndexes(dbFilePath).catch(() => {});
    }
    if (!global._pbLogs) global._pbLogs = [];
    global._pbLogs.push({ t: new Date().toISOString(), level: 'info', msg });
    if (global._pbLogs.length > 200) global._pbLogs.shift();
  });

  pbProcess.stderr.on('data', (data) => {
    const msg = data.toString().trim();
    logger.error(`[PocketBase Error] ${msg}`);
    if (!global._pbLogs) global._pbLogs = [];
    global._pbLogs.push({ t: new Date().toISOString(), level: 'error', msg });
    if (global._pbLogs.length > 200) global._pbLogs.shift();
  });

  pbProcess.on('close', (code) => {
    logger.warn(`PocketBase process exited with code ${code}.`);
    if (global.isShuttingDown) {
      logger.info('PocketBase closed during shutdown. Skipping restart.');
      return;
    }
    logger.warn('Restarting in 5s...');
    // Force a sync before restarting so we don't lose data
    const syncPromise = global.isRestoringBackup 
      ? Promise.resolve() 
      : uploadDatabaseToSupabase(dbFilePath);
      
    syncPromise.finally(() => {
      setTimeout(runPocketBase, 5000);
    });
  });
};

runPocketBase();

// Start end-of-month leaderboard + payroll cron job
startMonthEndCron();
// startTripClosureCron(); // Disabled: auto-close and 10-minute timer removed per user request
startEscalationCron();
startAttendanceCrons();
startHrComplianceCron();
startMonthlyReconciliationCron();
startDockClosureAlertCron();
startDailyOwnerBriefingCron();
startOverdueReminderCron();

// Diagnostic endpoint — executes pocketbase migrate up manually on Render

// Set or update custom approval limits for an employee
app.post('/api/employees/:id/approval-limits', async (req, res) => {
  try {
    const { id } = req.params;
    const limits = req.body || {};
    const { default: pb } = await import('./utils/pocketbaseClient.js');
    const updated = await pb.collection('employees').update(id, {
      approval_limits: typeof limits === 'string' ? limits : JSON.stringify(limits)
    }, { $autoCancel: false });
    return res.json({ success: true, employee: updated });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/run-pb-migrate', requireBackupAuth, async (req, res) => {
  try {
    const { spawnSync, execSync } = await import('node:child_process');
    const pbPath = global.pbPath;
    const dataDir = global.dataDir;
    const dbPath = global.dbFilePath;
    const migrationsDir = path.resolve(__dirname, '../../pocketbase/pb_migrations');
    
    // First, clear the bad migration cache records from sqlite database
    let deleteOutput = '';
    try {
      const deleteCmd = `sqlite3 "${dbPath}" "DELETE FROM _migrations WHERE file IN ('1786900000_create_workshop_job_cards.js', '1787000000_create_workshop_parts_inventory.js');"`;
      deleteOutput = execSync(deleteCmd, { encoding: 'utf-8' });
      logger.info("Cleared cached migrations from SQLite database.");
    } catch (dbErr) {
      deleteOutput = 'Failed: ' + dbErr.message;
      logger.warn(`Failed to clear migration cache: ${dbErr.message}`);
    }

    // Now run pocketbase migrate up to apply them
    const result = spawnSync(pbPath, [
      'migrate',
      'up',
      `--dir=${dataDir}`,
      `--migrationsDir=${migrationsDir}`
    ], {
      stdio: 'pipe',
      encoding: 'utf-8',
      timeout: 30000
    });
    
    if (global.pbProcess) {
      logger.info("Restarting PocketBase to load new schemas...");
      global.pbProcess.kill();
    }

    res.json({
      success: result.status === 0,
      status: result.status,
      deleteOutput,
      stdout: result.stdout,
      stderr: result.stderr,
      error: result.error ? result.error.message : null
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Diagnostic endpoint — exposes PocketBase startup logs
app.get('/api/pb-logs', requireBackupAuth, (req, res) => {
  res.json({ logs: global._pbLogs || [], count: (global._pbLogs || []).length });
});

// Diagnostic endpoint — exposes Express application logs
app.get('/api/express-logs', requireBackupAuth, (req, res) => {
  res.json({ logs: global._expressLogs || [], count: (global._expressLogs || []).length });
});

// Diagnostic endpoint — inspects local directories on Render
app.get('/api/inspect-dir', requireBackupAuth, (req, res) => {
  try {
    const targetPath = req.query.path || '../../pocketbase/pb_migrations';
    const absPath = path.resolve(__dirname, targetPath);
    const exists = fs.existsSync(absPath);
    let files = [];
    if (exists) {
      files = fs.readdirSync(absPath);
    }
    res.json({
      success: true,
      queryPath: targetPath,
      resolvedAbsPath: absPath,
      exists,
      filesCount: files.length,
      files
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

  // Diagnostic endpoint — initializes or audits permanent truck and employee sequence numbers
  app.get('/api/init-permanent-sequences', requireBackupAuth, async (req, res) => {
    try {
      const dbPath = global.dbFilePath;
      await initPermanentSequences(dbPath);

      const trucks = await pb.collection('trucks').getFullList({ sort: 'truck_sequence,created', $autoCancel: false }).catch(() => []);
      const employees = await pb.collection('employees').getFullList({ sort: 'employee_number,created', $autoCancel: false }).catch(() => []);

      res.json({
        success: true,
        message: 'Permanent sequences initialized and synced successfully!',
        trucks: trucks.map(t => ({ id: t.id, truck_number: t.truck_number, truck_sequence: t.truck_sequence, truck_code: t.truck_code, created: t.created })),
        employees: employees.map(e => ({ id: e.id, name: e.name, employee_type: e.employee_type, employee_number: e.employee_number, employee_code: e.employee_code, created: e.created }))
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Diagnostic endpoint — executes SQLite collections migrations manually on production DB
  app.get('/api/run-boot-migrations', requireBackupAuth, async (req, res) => {
    try {
      const { execSync } = await import('node:child_process');
      const dbPath = global.dbFilePath;
      if (!dbPath || !fs.existsSync(dbPath)) {
        return res.status(400).json({ success: false, error: 'Database file not found' });
      }

      // Delete the cache of these migrations from the SQLite _migrations table so pb will run them again
      const cmd = `sqlite3 "${dbPath}" "DELETE FROM _migrations WHERE file IN ('1786900000_create_workshop_job_cards.js', '1787000000_create_workshop_parts_inventory.js');"`;
      const output = execSync(cmd, { encoding: 'utf-8' });

      res.json({
        success: true,
        message: 'Deleted migration cache records successfully. You can now call run-pb-migrate to re-apply migrations.',
        output
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Diagnostic & Fix endpoint — ensures 'Road Tax' is in truck_documents schema and restarts PocketBase
  app.get('/api/fix-truck-documents-schema', requireBackupAuth, async (req, res) => {
    try {
      const dbPath = global.dbFilePath;
      if (!dbPath || !fs.existsSync(dbPath)) {
        return res.status(500).json({ success: false, error: 'Database file not found' });
      }

      const { execSync } = await import('node:child_process');
      let jsonStr = '';
      try {
        jsonStr = execSync(`sqlite3 "${dbPath}" "SELECT fields FROM _collections WHERE name='truck_documents' OR id='pbc_9574740198';"`, { encoding: 'utf8' }).trim();
      } catch (e) {
        return res.status(500).json({ success: false, error: 'sqlite3 query failed: ' + e.message });
      }

      if (!jsonStr) {
        return res.status(404).json({ success: false, error: 'truck_documents collection not found in _collections' });
      }

      const fields = JSON.parse(jsonStr);
      const docTypeField = fields.find(f => f.name === 'document_type');
      let modified = false;
      if (docTypeField && Array.isArray(docTypeField.values)) {
        if (!docTypeField.values.includes('Road Tax')) {
          docTypeField.values.push('Road Tax');
          modified = true;
        }
      }
      if (!fields.some(f => f.name === 'back_file')) {
        fields.push({
          hidden: false,
          id: "file_back_truck_id",
          name: "back_file",
          presentable: false,
          primaryKey: false,
          required: false,
          system: false,
          type: "file",
          maxSelect: 1,
          maxSize: 20971520,
          mimeTypes: ["application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp"],
          thumbs: []
        });
        modified = true;
      }
      if (!fields.some(f => f.name === 'files')) {
        fields.push({
          hidden: false,
          id: "file_multi_truck_id",
          name: "files",
          presentable: false,
          primaryKey: false,
          required: false,
          system: false,
          type: "file",
          maxSelect: 10,
          maxSize: 20971520,
          mimeTypes: ["application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp"],
          thumbs: []
        });
        modified = true;
      }
      const fileF = fields.find(f => f.name === 'file');
      if (fileF && fileF.maxSelect < 10) {
        fileF.maxSelect = 10;
        modified = true;
      }

      if (modified) {
        const tmpSql = path.join(path.dirname(dbPath), 'update_road_tax.sql');
        const escaped = JSON.stringify(fields).replace(/'/g, "''");
        fs.writeFileSync(tmpSql, `UPDATE _collections SET fields='${escaped}' WHERE name='truck_documents' OR id='pbc_9574740198';\nPRAGMA wal_checkpoint(TRUNCATE);\n`);
        execSync(`sqlite3 "${dbPath}" < "${tmpSql}"`, { stdio: 'pipe' });
        try { fs.unlinkSync(tmpSql); } catch (_) {}
      }

      if (global.pbProcess) {
        logger.info("Restarting PocketBase to reload truck_documents schema with Road Tax...");
        global.pbProcess.kill();
      }

      if (typeof uploadDatabaseToSupabase === 'function') {
        await uploadDatabaseToSupabase(dbPath);
      }

      return res.json({ success: true, modified, values: docTypeField?.values });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // Diagnostic endpoint — inspects the production database status
  app.get('/api/inspect-db-status', requireBackupAuth, async (req, res) => {
    try {
      const dbPath = global.dbFilePath;
      if (!dbPath || !fs.existsSync(dbPath)) {
        return res.json({ success: false, error: 'Database file does not exist or path not set' });
      }
      const stat = fs.statSync(dbPath);

      let tripCount = -1;
      let expenseCount = -1;
      let sqliteSupported = false;
      let superusersList = [];

      try {
        const { DatabaseSync } = await import('node:sqlite');
        const db = new DatabaseSync(dbPath);
        tripCount = db.prepare("SELECT COUNT(*) as c FROM trip_logs").get()?.c || 0;
        expenseCount = db.prepare("SELECT COUNT(*) as c FROM expenses").get()?.c || 0;
        db.close();
        sqliteSupported = true;
      } catch (sqliteErr) {
        // Fallback: try using pocketbase collection stats (non-blocking)
        try {
          const tripsList = await pb.collection('trip_logs').getList(1, 1, { $autoCancel: false });
          const expensesList = await pb.collection('expenses').getList(1, 1, { $autoCancel: false });
          tripCount = tripsList.totalItems;
          expenseCount = expensesList.totalItems;
        } catch (pbErr) {
          logger.warn(`Failed to count records via pb SDK: ${pbErr.message}`);
        }
      }

      let sqlite3CliOutput = null;
      try {
        const { execSync } = await import('node:child_process');
        sqlite3CliOutput = execSync(`sqlite3 "${dbPath}" "SELECT name FROM _collections; SELECT '---'; SELECT * FROM _migrations;"`, { encoding: 'utf8' });
      } catch (cliErr) {
        sqlite3CliOutput = 'CLI error: ' + cliErr.message;
      }

      try {
        const list = await pb.collection('_superusers').getFullList({ $autoCancel: false });
        superusersList = list.map(u => u.email);
      } catch (pbErr) {
        superusersList = ['Failed to fetch: ' + pbErr.message];
      }

      let uploadTestResult = null;
      try {
        const testRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/test_api_upload.txt`, {
          method: 'POST',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'x-upsert': 'true',
            'Content-Type': 'text/plain'
          },
          body: 'Hello from Render diagnostic upload test!'
        });
        const testBodyText = await testRes.text().catch(() => '');
        uploadTestResult = {
          status: testRes.status,
          statusText: testRes.statusText,
          body: testBodyText
        };
      } catch (uploadErr) {
        uploadTestResult = { error: uploadErr.message };
      }

      res.json({
        success: true,
        dbPath,
        sizeBytes: stat.size,
        tripCount,
        expenseCount,
        sqliteSupported,
        sqlite3CliOutput,
        superusersList,
        lastBackupError: global.lastBackupError || null,
        uploadTestResult,
        envKeys: Object.keys(process.env),
        NODE_ENV: process.env.NODE_ENV,
        ENABLE_SUPABASE_SYNC: process.env.ENABLE_SUPABASE_SYNC
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Temporary diagnostic route to test live JSVM cashbook sync hooks
  app.get('/api/test-fuel-sync', requireBackupAuth, async (req, res) => {
    try {
      const expensePayload = {
        date: new Date().toISOString(),
        category: 'Regular',
        subcategory: 'Fuel',
        amount: 99,
        liters: 1,
        truck_id: 'TG12U2637',
        description: 'TEST DIAGNOSTIC FUEL LOG',
        payment_method: 'Cash',
        status: 'Approved',
        created_by: 'usr_munna_superadmin'
      };

      const record = await pb.collection('expenses').create(expensePayload, { $autoCancel: false });
      
      // Wait 3 seconds for JSVM hooks to run
      await new Promise(resolve => setTimeout(resolve, 3000));

      const filter = `reference_id = "${record.id}"`;
      const cbRecords = await pb.collection('cashbook').getFullList({ filter, $autoCancel: false });

      let synced = false;
      let cbId = null;
      if (cbRecords.length > 0) {
        synced = true;
        cbId = cbRecords[0].id;
        // Clean up cashbook record
        await pb.collection('cashbook').delete(cbId, { $autoCancel: false });
      }

      // Clean up expense record
      await pb.collection('expenses').delete(record.id, { $autoCancel: false });

      res.json({
        success: true,
        synced,
        cbId,
        message: synced ? 'Success: Expense synced to Cashbook!' : 'Failure: Expense did not sync to Cashbook.'
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Temporary route to retroactively sync any missing cashbook transactions for past expenses
  app.get('/api/retro-sync', requireBackupAuth, async (req, res) => {
    try {
      const expenses = await pb.collection('expenses').getFullList({ $autoCancel: false });
      let syncedCount = 0;
      const results = [];

      for (const record of expenses) {
        const filter = `reference_id = "${record.id}"`;
        const existing = await pb.collection('cashbook').getFullList({ filter, $autoCancel: false });

        if (existing.length === 0) {
          const addedBy = record.created_by || "vomu7tmaa889wv8";
          const payload = {
            date: record.date,
            description: record.description || "Expense",
            amount: record.amount,
            transaction_type: "Expense",
            category: record.category === "Regular" && record.subcategory 
              ? `Regular - ${record.subcategory}` 
              : (record.category || "Expenses"),
            reference_id: record.id,
            reference_type: "expense",
            status: "Completed",
            added_by: addedBy
          };

          const newCb = await pb.collection('cashbook').create(payload, { $autoCancel: false });
          results.push({ expenseId: record.id, cbId: newCb.id, description: payload.description });
          syncedCount++;
        }
      }

      res.json({
        success: true,
        syncedCount,
        syncedRecords: results,
        message: `Successfully synchronized ${syncedCount} missing cashbook transactions!`
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Dedicated endpoint to synchronize all fuel tracker logs to cashbook & expenses
  app.get('/api/sync-fuel-cashbook', requireBackupAuth, async (req, res) => {
    try {
      const fuelLogs = await pb.collection('fuel_tracker').getFullList({ sort: '-date', $autoCancel: false });
      let syncedCount = 0;
      const results = [];

      for (const fuel of fuelLogs) {
        let expense = null;
        try {
          expense = await pb.collection('expenses').getFirstListItem(`fuel_tracker_id="${fuel.id}"`, { $autoCancel: false });
        } catch (_) {}

        if (!expense) {
          try {
            expense = await pb.collection('expenses').create({
              date: fuel.date,
              category: 'Regular',
              subcategory: 'Fuel',
              amount: fuel.total_cost,
              liters: fuel.liters || 0,
              truck_id: fuel.truck_number || '',
              description: `${fuel.truck_number || 'Truck'} - ${fuel.distance_driven || 0} KMs - ${fuel.liters || 0} L`,
              payment_method: fuel.payment_method || 'Cash',
              status: 'Approved',
              created_by: 'usr_munna_superadmin',
              fuel_tracker_id: fuel.id
            }, { $autoCancel: false });
          } catch (createExpErr) {
            logger.warn(`Failed to create missing expense for fuel ${fuel.id}: ${createExpErr.message}`);
          }
        }

        if (expense) {
          let cashbookEntry = null;
          try {
            cashbookEntry = await pb.collection('cashbook').getFirstListItem(`reference_id="${expense.id}"`, { $autoCancel: false });
          } catch (_) {}

          if (!cashbookEntry) {
            try {
              const newCb = await pb.collection('cashbook').create({
                date: fuel.date,
                description: `Fuel: ${fuel.truck_number || 'Truck'} (${fuel.liters || 0} L - ${fuel.distance_driven || 0} KM)`,
                amount: fuel.total_cost,
                transaction_type: 'Expense',
                category: 'Regular - Fuel',
                reference_id: expense.id,
                reference_type: 'expense',
                status: 'Completed',
                added_by: 'usr_munna_superadmin'
              }, { $autoCancel: false });

              results.push({ fuelId: fuel.id, expenseId: expense.id, cashbookId: newCb.id, amount: fuel.total_cost });
              syncedCount++;
            } catch (cbCreateErr) {
              logger.warn(`Failed to create cashbook for fuel ${fuel.id}: ${cbCreateErr.message}`);
            }
          }
        }
      }

      res.json({
        success: true,
        syncedCount,
        syncedRecords: results,
        message: `Successfully synchronized ${syncedCount} fuel records into Cashbook!`
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Dedicated endpoint to deduplicate credit cards collection
  app.get('/api/dedupe-credit-cards', requireBackupAuth, async (req, res) => {
    try {
      const allCards = await pb.collection('credit_cards').getFullList({ sort: 'created', $autoCancel: false });
      const seen = new Map();
      const toDelete = [];
      const updated = [];

      for (const card of allCards) {
        const last4 = card.card_number_last4 || '';
        let cleanName = (card.card_name || '').replace(/\[Add-On:.*?\]/gi, '').trim().toUpperCase();
        const bank = (card.bank_name || '').trim().toUpperCase();
        const key = `${cleanName}_${last4}_${bank}`;

        if (seen.has(key)) {
          const prev = seen.get(key);
          toDelete.push(prev.id);
          seen.set(key, card);
        } else {
          seen.set(key, card);
        }
      }

      for (const id of toDelete) {
        try {
          await pb.collection('credit_cards').delete(id, { $autoCancel: false });
        } catch (e) {
          logger.warn(`Failed to delete duplicate card ${id}: ${e.message}`);
        }
      }

      // Rename Add-on tag cleanly on surviving cards
      const surviving = await pb.collection('credit_cards').getFullList({ $autoCancel: false });
      for (const card of surviving) {
        let cleanName = (card.card_name || '').trim();
        const isAddon = /\[Add-On:.*?\]/i.test(cleanName);
        cleanName = cleanName.replace(/\[Add-On:.*?\]/gi, '').trim();
        if (isAddon && !cleanName.toLowerCase().includes('add-on')) {
          cleanName += ' (Add-On)';
        }
        if (cleanName !== card.card_name) {
          await pb.collection('credit_cards').update(card.id, { card_name: cleanName }, { $autoCancel: false });
          updated.push({ id: card.id, oldName: card.card_name, newName: cleanName });
        }
      }

      res.json({
        success: true,
        deletedCount: toDelete.length,
        deletedIds: toDelete,
        updatedCount: updated.length,
        updated,
        message: `Deduplicated ${toDelete.length} duplicate credit cards and cleaned names!`
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Diagnostic endpoint — inspects any file or directory on the server
  app.get('/api/inspect-file', requireBackupAuth, (req, res) => {
    const filePath = req.query.path || '/opt/render/project/src/apps/api/pb.js';
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: `File not found: ${filePath}` });
    }
    try {
      const stat = fs.statSync(filePath);
      if (stat.isDirectory()) {
        const files = fs.readdirSync(filePath);
        return res.json({ path: filePath, isDirectory: true, files });
      }
      const content = fs.readFileSync(filePath, 'utf-8');
      res.json({ path: filePath, content });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/backup/status
  app.get('/api/backup/status', async (req, res) => {
    try {
      const resList = await fetch(`${supabaseUrl}/storage/v1/object/list/backups`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prefix: '',
          limit: 10
        })
      });
      if (!resList.ok) throw new Error('Failed to fetch from Supabase: ' + resList.statusText);
      const items = await resList.json();
      const dbFile = items.find(i => i.name === 'data.db');
      if (!dbFile) {
        return res.json({ success: false, message: 'No backup file found in storage.' });
      }
      res.json({
        success: true,
        filename: dbFile.name,
        sizeBytes: dbFile.metadata?.size || 0,
        lastModified: dbFile.updated_at || dbFile.created_at,
        id: dbFile.id
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/supabase/usage
  app.get('/api/supabase/usage', async (req, res) => {
    try {
      if (!supabaseUrl || !supabaseKey) {
        return res.status(500).json({ success: false, error: 'Supabase credentials not configured' });
      }

      // Fetch buckets
      const bucketsRes = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
        }
      });
      const buckets = bucketsRes.ok ? await bucketsRes.json() : [{ name: 'backups' }];

      let totalStorageBytes = 0;
      let totalFilesCount = 0;
      const breakdown = {
        database_backups: { count: 0, bytes: 0, files: [] },
        history_snapshots: { count: 0, bytes: 0, samples: [] },
        document_attachments: { count: 0, bytes: 0 },
        stores_and_metadata: { count: 0, bytes: 0, files: [] },
        other: { count: 0, bytes: 0 }
      };

      const fetchFolder = async (bucketName, prefix = '', depth = 0) => {
        if (depth > 5) return;
        try {
          const listRes = await fetch(`${supabaseUrl}/storage/v1/object/list/${bucketName}`, {
            method: 'POST',
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ prefix, limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } })
          });
          if (!listRes.ok) return;
          const items = await listRes.json();
          if (!Array.isArray(items)) return;

          for (const item of items) {
            const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
            if (item.id === null) {
              await fetchFolder(bucketName, fullPath, depth + 1);
            } else {
              const sz = Number(item.metadata?.size || 0);
              totalStorageBytes += sz;
              totalFilesCount++;

              if (fullPath.startsWith('history/')) {
                breakdown.history_snapshots.count++;
                breakdown.history_snapshots.bytes += sz;
                if (breakdown.history_snapshots.samples.length < 10) {
                  breakdown.history_snapshots.samples.push({
                    name: item.name,
                    sizeKB: (sz / 1024).toFixed(1) + ' KB',
                    lastModified: item.updated_at || item.created_at
                  });
                }
              } else if (fullPath.startsWith('storage/')) {
                breakdown.document_attachments.count++;
                breakdown.document_attachments.bytes += sz;
              } else if (fullPath.endsWith('.db') || fullPath.endsWith('.db.gz')) {
                breakdown.database_backups.count++;
                breakdown.database_backups.bytes += sz;
                breakdown.database_backups.files.push({
                  name: fullPath,
                  sizeMB: (sz / 1024 / 1024).toFixed(2) + ' MB',
                  lastModified: item.updated_at || item.created_at
                });
              } else if (fullPath.endsWith('.json')) {
                breakdown.stores_and_metadata.count++;
                breakdown.stores_and_metadata.bytes += sz;
                breakdown.stores_and_metadata.files.push({
                  name: fullPath,
                  sizeKB: (sz / 1024).toFixed(1) + ' KB'
                });
              } else {
                breakdown.other.count++;
                breakdown.other.bytes += sz;
              }
            }
          }
        } catch (e) {}
      };

      for (const b of buckets) {
        await fetchFolder(b.name || 'backups', '');
      }

      const FREE_TIER_STORAGE_LIMIT_MB = 500;
      const totalUsedMb = totalStorageBytes / (1024 * 1024);
      const usagePercent = ((totalUsedMb / FREE_TIER_STORAGE_LIMIT_MB) * 100);
      const remainingMb = Math.max(0, FREE_TIER_STORAGE_LIMIT_MB - totalUsedMb);

      let localDbSizeBytes = 0;
      try {
        if (global.dbFilePath && fs.existsSync(global.dbFilePath)) {
          localDbSizeBytes = fs.statSync(global.dbFilePath).size;
        }
      } catch (e) {}

      res.json({
        success: true,
        provider: 'Supabase Cloud (AWS ap-southeast-1)',
        project_url: supabaseUrl,
        plan: 'Free Tier (Hobby)',
        usage: {
          total_storage_used_mb: Number(totalUsedMb.toFixed(2)),
          total_storage_used_human: totalUsedMb < 1 ? (totalStorageBytes / 1024).toFixed(1) + ' KB' : totalUsedMb.toFixed(2) + ' MB',
          total_files_stored: totalFilesCount,
          free_tier_storage_limit_mb: FREE_TIER_STORAGE_LIMIT_MB,
          storage_usage_percent: Number(usagePercent.toFixed(2)),
          storage_remaining_mb: Number(remainingMb.toFixed(2)),
          status: usagePercent < 50 ? 'Extremely Low Usage (Safe)' : (usagePercent < 80 ? 'Normal' : 'High Usage')
        },
        breakdown: {
          primary_database_file: {
            count: breakdown.database_backups.count,
            size_mb: Number((breakdown.database_backups.bytes / 1024 / 1024).toFixed(2)),
            files: breakdown.database_backups.files
          },
          historical_daily_snapshots: {
            count: breakdown.history_snapshots.count,
            size_mb: Number((breakdown.history_snapshots.bytes / 1024 / 1024).toFixed(2)),
            samples: breakdown.history_snapshots.samples
          },
          uploaded_documents_and_media: {
            count: breakdown.document_attachments.count,
            size_mb: Number((breakdown.document_attachments.bytes / 1024 / 1024).toFixed(2))
          },
          metadata_and_stores: {
            count: breakdown.stores_and_metadata.count,
            size_kb: Number((breakdown.stores_and_metadata.bytes / 1024).toFixed(1)),
            files: breakdown.stores_and_metadata.files
          }
        },
        sqlite_live_database: {
          local_file_size_mb: Number((localDbSizeBytes / 1024 / 1024).toFixed(2)),
          local_file_size_bytes: localDbSizeBytes
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/backup/trigger
  
  // POST /api/storage/delete-file
  // Deletes an old/superseded raw file from Supabase storage bucket
  app.post('/api/storage/delete-file', async (req, res) => {
    try {
      if (!supabaseUrl || !supabaseKey) {
        return res.status(500).json({ success: false, error: 'Supabase credentials not configured' });
      }
      const { remotePath } = req.body || {};
      if (!remotePath || typeof remotePath !== 'string' || !remotePath.startsWith('storage/')) {
        return res.status(400).json({ success: false, error: 'Invalid remotePath' });
      }
      const delRes = await fetch(`${supabaseUrl}/storage/v1/object/backups/${remotePath}`, {
        method: 'DELETE',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
        }
      });
      res.json({ success: delRes.ok, status: delRes.status });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/storage/prune-duplicates
  // Scans for duplicate files stored under both collectionName and collectionId, deleting redundant copies
  app.post('/api/storage/prune-duplicates', async (req, res) => {
    try {
      if (!supabaseUrl || !supabaseKey) {
        return res.status(500).json({ success: false, error: 'Supabase credentials not configured' });
      }
      const listRes = await fetch(`${supabaseUrl}/storage/v1/object/list/backups`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ prefix: 'storage/expenses', limit: 1000 })
      });
      let deletedCount = 0;
      let freedBytes = 0;
      if (listRes.ok) {
        const items = await listRes.json();
        for (const item of (Array.isArray(items) ? items : [])) {
          if (item.name && item.id !== null) {
            const p = `storage/expenses/${item.name}`;
            const del = await fetch(`${supabaseUrl}/storage/v1/object/backups/${p}`, {
              method: 'DELETE',
              headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
            });
            if (del.ok) {
              deletedCount++;
              freedBytes += (item.metadata?.size || 0);
            }
          }
        }
      }
      res.json({ success: true, deletedCount, freedMB: Number((freedBytes / (1024 * 1024)).toFixed(2)) });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/backup/trigger', requireBackupAuth, async (req, res) => {
    try {
      if (!global.dbFilePath || !fs.existsSync(global.dbFilePath)) {
        return res.status(400).json({ success: false, error: 'Database file path not initialized or not found.' });
      }

      const isAsync = req.query.async === 'true';
      if (isAsync) {
        res.json({ success: true, message: 'Database backup triggered in background.' });
        if (typeof triggerDebouncedCloudSync === 'function') {
          triggerDebouncedCloudSync(8000);
        }
        return;
      }

      logger.info('Manual backup triggered by user...');

      // Save local backup copy
      try {
        const backupsDir = path.join(path.dirname(global.dbFilePath), 'backups');
        fs.mkdirSync(backupsDir, { recursive: true });
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupCopyPath = path.join(backupsDir, `data.db.manual_${timestamp}.db`);
        fs.copyFileSync(global.dbFilePath, backupCopyPath);
        logger.info(`💾 Created local manual backup copy: ${path.basename(backupCopyPath)}`);
        pruneOldLocalBackups(global.dbFilePath);
      } catch (backupErr) {
        logger.warn(`⚠️ Failed to create local manual backup copy: ${backupErr.message}`);
      }

      const ok = await uploadDatabaseToSupabase(global.dbFilePath);
      if (ok) {
        res.json({ success: true, message: 'Manual database backup successfully synced to Supabase Storage!' });
      } else {
        res.status(500).json({ success: false, error: 'Failed to upload database to Supabase.' });
      }
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/backup/download
  app.get('/api/backup/download', requireBackupAuth, async (req, res) => {
    try {
      if (!global.dbFilePath || !fs.existsSync(global.dbFilePath)) {
        return res.status(404).send('Database file not found');
      }
      res.download(global.dbFilePath, 'jaibhavani_backup.db');
    } catch (err) {
      res.status(500).send(err.message);
    }
  });

  // POST /api/backup/upload
  app.post('/api/backup/upload', requireBackupAuth, multer({ storage: multer.memoryStorage() }).single('backupFile'), async (req, res) => {
    try {
      if (process.env.ENABLE_DB_RESTORE !== 'true') {
        return res.status(403).json({ success: false, error: 'Database restore is disabled on this server to prevent accidental data loss.' });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'No backup file uploaded.' });
      }
      
      const fileBuffer = req.file.buffer;
      const headerString = fileBuffer.slice(0, 16).toString('utf-8');
      if (!headerString.startsWith('SQLite format 3')) {
        return res.status(400).json({ success: false, error: 'Invalid backup file format. Must be a valid SQLite database file.' });
      }
      
      if (!global.dbFilePath) {
        return res.status(500).json({ success: false, error: 'Database file path not initialized.' });
      }

      logger.info('Database restore initiated by user backup upload...');
      global.isRestoringBackup = true;

      // Overwrite local file
      fs.writeFileSync(global.dbFilePath, fileBuffer);
      logger.info('Restored database file overwritten locally.');

      // Kill the PocketBase process so it restarts with the new database
      if (global.pbProcess) {
        logger.info('Terminating running PocketBase process for restart...');
        global.pbProcess.kill();
      }

      // Sync the new database file to Supabase
      const ok = await uploadDatabaseToSupabase(global.dbFilePath);
      if (ok) {
        logger.info('Supabase storage updated with uploaded database backup.');
      } else {
        logger.warn('Failed to push restored database backup to Supabase storage.');
      }

      global.isRestoringBackup = false;
      res.json({ success: true, message: 'Database backup successfully restored and system restarted!' });
    } catch (err) {
      logger.error('Error during database restore:', err);
      global.isRestoringBackup = false;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/backup/list-local
  app.get('/api/backup/list-local', requireBackupAuth, (req, res) => {
    try {
      if (!global.dbFilePath) {
        return res.status(400).json({ success: false, error: 'Database path not initialized' });
      }
      const dataDir = path.dirname(global.dbFilePath);
      const backupsDir = path.join(dataDir, 'backups');
      const files = [];
      
      const isAllowedFile = (name) => {
        const ext = path.extname(name).toLowerCase();
        return ['.db', '.bak', '.zip', '.sqlite', '.sqlite3', '.db3'].includes(ext) && !name.includes('-wal') && !name.includes('-shm');
      };

      if (fs.existsSync(backupsDir)) {
        fs.readdirSync(backupsDir).forEach(f => {
          if (isAllowedFile(f)) {
            const stat = fs.statSync(path.join(backupsDir, f));
            files.push({ name: f, size: stat.size, mtime: stat.mtime, type: 'pb_backup' });
          }
        });
      }
      
      if (fs.existsSync(dataDir)) {
        fs.readdirSync(dataDir).forEach(f => {
          if (isAllowedFile(f) && f !== 'data.db') {
            const stat = fs.statSync(path.join(dataDir, f));
            files.push({ name: f, size: stat.size, mtime: stat.mtime, type: 'temp_file' });
          }
        });
      }
      
      // Sort files by modification date descending (latest first)
      files.sort((a, b) => new Date(b.mtime) - new Date(a.mtime));
      
      res.json({ success: true, files });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/backup/restore-local
  app.post('/api/backup/restore-local', requireBackupAuth, express.json(), express.urlencoded({ extended: true }), async (req, res) => {
    try {
      const { filename } = req.body || req.query || {};
      if (!filename) {
        return res.status(400).json({ success: false, error: 'Filename is required' });
      }

      if (!global.dbFilePath) {
        return res.status(500).json({ success: false, error: 'Database path not initialized' });
      }

      const dataDir = path.dirname(global.dbFilePath);
      const backupsDir = path.join(dataDir, 'backups');
      let targetPath = '';

      if (fs.existsSync(path.join(backupsDir, filename))) {
        targetPath = path.join(backupsDir, filename);
      } else if (fs.existsSync(path.join(dataDir, filename))) {
        targetPath = path.join(dataDir, filename);
      } else {
        return res.status(404).json({ success: false, error: `Backup file ${filename} not found` });
      }

      logger.info(`Database restore from local file initiated: ${filename}...`);
      global.isRestoringBackup = true;

      // Kill the PocketBase process so it releases file locks
      if (global.pbProcess) {
        logger.info('Terminating running PocketBase process for restore...');
        global.pbProcess.kill();
      }

      // Check file type and restore
      if (filename.endsWith('.zip')) {
        const tempExtractDir = path.join(dataDir, 'temp_restore_extract');
        if (fs.existsSync(tempExtractDir)) {
          fs.rmSync(tempExtractDir, { recursive: true, force: true });
        }
        fs.mkdirSync(tempExtractDir, { recursive: true });

        // Extract zip
        const isWin = process.platform === 'win32';
        const { execSync } = await import('node:child_process');
        if (isWin) {
          execSync(`powershell -Command "Expand-Archive -Path '${targetPath}' -DestinationPath '${tempExtractDir}' -Force"`);
        } else {
          execSync(`unzip -o "${targetPath}" -d "${tempExtractDir}"`);
        }

        // Find data.db in extracted files
        const possibleDbPaths = [
          path.join(tempExtractDir, 'data.db'),
          path.join(tempExtractDir, 'pb_data', 'data.db')
        ];
        let foundDbPath = '';
        for (const p of possibleDbPaths) {
          if (fs.existsSync(p)) {
            foundDbPath = p;
            break;
          }
        }

        if (!foundDbPath) {
          throw new Error('No data.db found inside backup archive');
        }

        // Copy database file
        fs.copyFileSync(foundDbPath, global.dbFilePath);
        logger.info('Restored database from zip archive.');

        // Copy storage folder if present
        const possibleStoragePaths = [
          path.join(tempExtractDir, 'storage'),
          path.join(tempExtractDir, 'pb_data', 'storage')
        ];
        let foundStoragePath = '';
        for (const p of possibleStoragePaths) {
          if (fs.existsSync(p)) {
            foundStoragePath = p;
            break;
          }
        }

        if (foundStoragePath) {
          const liveStorageDir = path.join(dataDir, 'storage');
          fs.cpSync(foundStoragePath, liveStorageDir, { recursive: true, force: true });
          logger.info('Restored storage files from zip archive.');
        }

        // Cleanup
        fs.rmSync(tempExtractDir, { recursive: true, force: true });
      } else {
        // Direct database file copy
        fs.copyFileSync(targetPath, global.dbFilePath);
        logger.info('Restored database file directly.');
      }

      // Sync the new database file to Supabase
      const ok = await uploadDatabaseToSupabase(global.dbFilePath);
      if (ok) {
        logger.info('Supabase storage updated with rolled-back database backup.');
      } else {
        logger.warn('Failed to push rolled-back database backup to Supabase storage.');
      }

      global.isRestoringBackup = false;
      res.json({ success: true, message: `System rolled back successfully to ${filename}!` });
    } catch (err) {
      logger.error('Error during local database rollback:', err);
      global.isRestoringBackup = false;
      res.status(500).json({ success: false, error: err.message });
    }
  });




// Admin User Creation & Signup Request Approval Endpoint
app.post('/api/admin/users/create-or-approve', async (req, res) => {
  try {
    const { email, password, full_name, name, role, status, phone_number, requestId, notes, approved_by } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = (full_name || name || '').trim() || cleanEmail.split('@')[0];
    const cleanRole = (role || 'manager').toLowerCase();
    const cleanStatus = status || 'active';
    const tempPass = password || (require('crypto').randomBytes(6).toString('hex') + 'A1!');

    const { DatabaseSync } = require('node:sqlite');
    const dbPath = global.dbFilePath || path.resolve(__dirname, '../../pocketbase/pb_data/data.db');
    const db = new DatabaseSync(dbPath);

    const now = new Date().toISOString();
    const existing = db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail);

    let userRecord;
    if (existing) {
      db.prepare(`
        UPDATE users SET 
          name = ?, full_name = ?, role = ?, status = ?, updated = ?
        WHERE id = ?
      `).run(cleanName, cleanName, cleanRole, cleanStatus, now, existing.id);
      userRecord = db.prepare("SELECT * FROM users WHERE id = ?").get(existing.id);
    } else {
      const newId = 'usr_' + require('crypto').randomBytes(8).toString('hex');
      const tokenKey = require('crypto').randomBytes(20).toString('hex');
      db.prepare(`
        INSERT INTO users (id, email, emailVisibility, name, full_name, role, status, password, tokenKey, phone_number, created, updated, verified)
        VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `).run(newId, cleanEmail, cleanName, cleanName, cleanRole, cleanStatus, tempPass, tokenKey, phone_number || '', now, now);
      userRecord = db.prepare("SELECT * FROM users WHERE id = ?").get(newId);
    }

    // If linked to a signup_request ID, update request status to Approved
    if (requestId) {
      try {
        db.prepare(`
          UPDATE signup_requests SET 
            status = 'Approved', approved_date = ?, approved_by = ?, notes = ?, updated = ?
          WHERE id = ?
        `).run(now, approved_by || 'admin', notes || '', now, requestId);
      } catch (sqErr) {}
    }

    db.close();
    return res.json({ success: true, user: userRecord, tempPassword: tempPass });
  } catch (err) {
    console.error('Error in create-or-approve:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

// Express Direct File Serving Route Handler (handles both collection name & collection ID with multi-path fallback & Supabase lazy-download)
const _colIdCache = new Map();
const _fileLookupCache = new Map(); // key -> { path: string|null, exp: number }
const handleDirectFileServe = async (req, res, next) => {
  const collectionNameOrId = req.params.collection;
  const recordId = req.params.recordId;
  const filename = req.params.filename;
  const cacheKey = `${collectionNameOrId}/${recordId}/${filename}`;
  const now = Date.now();
  const cachedEntry = _fileLookupCache.get(cacheKey);
  if (cachedEntry && cachedEntry.exp > now) {
    if (req.query && (req.query.thumb || req.query.thumbnail)) {
      return next();
    }
    if (cachedEntry.path && fs.existsSync(cachedEntry.path)) {
      res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      return res.sendFile(cachedEntry.path);
    }
    if (cachedEntry.path === null) {
      return next();
    }
  }

  const storageBase = global.storageDir || (global.dbFilePath ? path.join(path.dirname(global.dbFilePath), 'storage') : path.resolve(__dirname, '../../pocketbase/pb_data/storage'));
  const candidateBases = [
    storageBase,
    path.resolve(__dirname, '../../pocketbase/pb_data/storage'),
    path.resolve(__dirname, '../../../pocketbase/pb_data/storage'),
    path.resolve(__dirname, '../../apps/pocketbase/pb_data/storage'),
    path.resolve(__dirname, '../../../apps/pocketbase/pb_data/storage'),
    path.resolve('/opt/render/project/src/apps/pocketbase/pb_data/storage'),
    path.resolve('/opt/render/project/src/pocketbase/pb_data/storage')
  ];

  let targetPath = null;
  let resolvedColId = _colIdCache.get(collectionNameOrId) || collectionNameOrId;

  // Resolve collectionName to collectionId from SQLite (cached in memory)
  if (!_colIdCache.has(collectionNameOrId)) {
    try {
      const { DatabaseSync } = require('node:sqlite');
      const dbPath = global.dbFilePath || path.resolve(__dirname, '../../pocketbase/pb_data/data.db');
      if (fs.existsSync(dbPath)) {
        const db = new DatabaseSync(dbPath);
        const row = db.prepare("SELECT id FROM _collections WHERE name = ? OR id = ?").get(collectionNameOrId, collectionNameOrId);
        db.close();
        if (row && row.id) {
          resolvedColId = row.id;
        }
        _colIdCache.set(collectionNameOrId, resolvedColId);
      }
    } catch(e) {}
  }

  // Check across all candidate base storage directories
  for (const base of candidateBases) {
    if (!fs.existsSync(base)) continue;

    // 1. Direct match with requested collection name/id
    const p1 = path.join(base, collectionNameOrId, recordId, filename);
    if (fs.existsSync(p1) && fs.statSync(p1).isFile()) { targetPath = p1; break; }

    // 2. Direct match with resolved collection id
    if (resolvedColId !== collectionNameOrId) {
      const p2 = path.join(base, resolvedColId, recordId, filename);
      if (fs.existsSync(p2) && fs.statSync(p2).isFile()) { targetPath = p2; break; }
    }

    // 3. Fallback search across all collection subfolders in this base
    try {
      const folders = fs.readdirSync(base);
      for (const folder of folders) {
        const p3 = path.join(base, folder, recordId, filename);
        if (fs.existsSync(p3) && fs.statSync(p3).isFile()) {
          targetPath = p3;
          break;
        }
      }
      if (targetPath) break;
    } catch (_) {}
  }

  // Candidate 4: lazy-download from Supabase if missing from local ephemeral disk
  if (!targetPath && typeof downloadFileFromSupabase === 'function') {
    try {
      const dest1 = path.join(storageBase, resolvedColId, recordId, filename);
      const remote1 = `storage/${resolvedColId}/${recordId}/${filename}`;
      const ok1 = await downloadFileFromSupabase(remote1, dest1);
      if (ok1 && fs.existsSync(dest1)) {
        targetPath = dest1;
      } else if (resolvedColId !== collectionNameOrId) {
        const dest2 = path.join(storageBase, collectionNameOrId, recordId, filename);
        const remote2 = `storage/${collectionNameOrId}/${recordId}/${filename}`;
        const ok2 = await downloadFileFromSupabase(remote2, dest2);
        if (ok2 && fs.existsSync(dest2)) targetPath = dest2;
      }
    } catch (_) {}
  }

  if (_fileLookupCache.size > 2000) _fileLookupCache.clear();
  _fileLookupCache.set(cacheKey, {
    path: targetPath || null,
    exp: now + (targetPath ? 300000 : 60000),
  });

  // If a thumbnail is requested (?thumb=100x100), pass to PocketBase image processor to serve the lightweight thumbnail instead of the 25MB raw image
  if (req.query && (req.query.thumb || req.query.thumbnail)) {
    return next();
  }

  if (targetPath && fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()) {
    res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return res.sendFile(targetPath);
  }
  next();
};

app.get('/api/files/:collection/:recordId/:filename', (req, res, next) => {
  if (req.query && (req.query.thumb || req.query.thumbnail)) {
    req.url = `/hcgi/platform/api/files/${encodeURIComponent(req.params.collection)}/${encodeURIComponent(req.params.recordId)}/${encodeURIComponent(req.params.filename)}` + (req.url.includes('?') ? '?' + req.url.split('?')[1] : '');
    return app._router.handle(req, res, next);
  }
  handleDirectFileServe(req, res, next);
});
app.get('/hcgi/platform/api/files/:collection/:recordId/:filename', handleDirectFileServe);

// Secure Dynamic Storage File Sync & Upload API
app.post('/api/storage/sync-file', requireBackupAuth, express.json({ limit: '50mb' }), async (req, res) => {
  try {
    const { collection, recordId, filename, base64Data } = req.body;
    if (!collection || !recordId || !filename || !base64Data) {
      return res.status(400).json({ success: false, error: 'Missing required parameters: collection, recordId, filename, base64Data' });
    }

    const storageBase = global.storageDir || (global.dbFilePath ? path.join(path.dirname(global.dbFilePath), 'storage') : path.resolve(__dirname, '../../pocketbase/pb_data/storage'));
    const fileDir = path.join(storageBase, collection, recordId);
    fs.mkdirSync(fileDir, { recursive: true });
    const targetPath = path.join(fileDir, filename);
    const buffer = Buffer.from(base64Data, 'base64');
    fs.writeFileSync(targetPath, buffer);

    if (typeof uploadSingleFileToSupabase === 'function') {
      await uploadSingleFileToSupabase(targetPath, storageBase);
    }

    logger.info(`✓ Successfully synced storage file via API: ${collection}/${recordId}/${filename} (${buffer.length} bytes)`);
    return res.json({ success: true, path: targetPath, size: buffer.length });
  } catch (err) {
    logger.error('Error in /api/storage/sync-file:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------
// 2. HTTP Proxy Middleware for PocketBase (/hcgi/platform)
// ----------------------------------------------------
const pbProxyAgent = new http.Agent({ keepAlive: true, maxSockets: 24, keepAliveMsecs: 15000 });
const _pbColMapCache = { ts: 0, byKey: new Map() };
function resolvePbCollectionInfo(collectionNameOrId) {
  const now = Date.now();
  if (now - _pbColMapCache.ts > 300000 || _pbColMapCache.byKey.size === 0) {
    try {
      const dbPath = global.dbFilePath || path.resolve(__dirname, '../../pocketbase/pb_data/data.db');
      if (fs.existsSync(dbPath)) {
        const { DatabaseSync } = require('node:sqlite');
        const sdb = new DatabaseSync(dbPath);
        const rows = sdb.prepare("SELECT id, name FROM _collections").all();
        sdb.close();
        _pbColMapCache.byKey.clear();
        for (const r of rows) {
          _pbColMapCache.byKey.set(r.id, r);
          _pbColMapCache.byKey.set(r.name, r);
        }
        _pbColMapCache.ts = now;
      }
    } catch (_) {}
  }
  return _pbColMapCache.byKey.get(collectionNameOrId) || null;
}

const PB_READ_CACHE_COLS = new Set([
  'trucks', 'clients', 'employees', 'routes', 'company_settings', 'locations', 'no_entry_zones',
  'trip_logs', 'expenses', 'payment_requests', 'fuel_logs', 'maintenance_logs',
  'payroll', 'quotes', 'truck_documents', 'attendance_logs', 'courier_addresses',
  'vehicle_tyres', 'batteries', 'insurance_policies'
]);
const _pbReadCache = new Map();
function invalidatePbReadCache(colName) {
  for (const k of _pbReadCache.keys()) {
    if (k.startsWith(colName + '|')) _pbReadCache.delete(k);
  }
}
global.invalidatePbReadCache = invalidatePbReadCache;

app.use('/hcgi/platform', (req, res, next) => {
  if (req.url && req.url.includes('/auth-with-password')) {
    return authLimiter(req, res, next);
  }
  next();
}, async (req, res) => {
  const targetUrl = 'http://127.0.0.1:8090' + req.url;
  const parsedUrl = new URL(targetUrl);

  // Micro-cache GETs for read-heavy collections (20s TTL, bounded 240 entries)
  const colMatch = req.method === 'GET' ? parsedUrl.pathname.match(/^\/api\/collections\/([^/]+)\/records$/) : null;
  const cacheCol = colMatch && PB_READ_CACHE_COLS.has(colMatch[1]) ? colMatch[1] : null;
  const cacheKey = cacheCol ? `${cacheCol}|${parsedUrl.search}|${req.headers.authorization ? 'auth' : 'pub'}` : null;
  if (cacheKey) {
    const hit = _pbReadCache.get(cacheKey);
    if (hit && Date.now() - hit.ts < 20000) {
      res.status(hit.status);
      if (hit.contentType) res.setHeader('Content-Type', hit.contentType);
      res.setHeader('X-JBC-Cache', 'HIT');
      return res.send(hit.body);
    }
  }

  // ── Lazy File Downloader Interceptor ──────────────────────────────
  // Intercept PocketBase file requests: /api/files/:collection/:recordId/:filename
  const parts = parsedUrl.pathname.split('/');
  if (parts[1] === 'api' && parts[2] === 'files' && parts.length >= 6) {
    const collectionNameOrId = parts[3];
    const recordId = parts[4];
    const filename = parts[5];
    
    // Resolve collectionName <-> collectionId from cached SQLite map
    let colId = collectionNameOrId;
    let colName = collectionNameOrId;
    const row = resolvePbCollectionInfo(collectionNameOrId);
    if (row) {
      colId = row.id;
      colName = row.name;
    }

    const storageBase = global.storageDir || (global.dbFilePath ? path.join(path.dirname(global.dbFilePath), 'storage') : path.resolve(__dirname, '../../pocketbase/pb_data/storage'));
    const pathId = path.join(storageBase, colId, recordId, filename);
    const pathName = path.join(storageBase, colName, recordId, filename);

    if (!fs.existsSync(pathId) && !fs.existsSync(pathName)) {
      logger.info(`🔍 Lazy-downloading missing file on-demand for thumbnail: ${colName}/${recordId}/${filename}`);
      let ok = await downloadFileFromSupabase(`storage/${colId}/${recordId}/${filename}`, pathId);
      if (!ok && colName !== colId) {
        ok = await downloadFileFromSupabase(`storage/${colName}/${recordId}/${filename}`, pathId);
      }
      if (ok && fs.existsSync(pathId)) {
        try {
          if (pathName !== pathId) {
            fs.mkdirSync(path.dirname(pathName), { recursive: true });
            fs.copyFileSync(pathId, pathName);
          }
        } catch (_) {}
      }
    } else if (fs.existsSync(pathId) && !fs.existsSync(pathName)) {
      try {
        fs.mkdirSync(path.dirname(pathName), { recursive: true });
        fs.copyFileSync(pathId, pathName);
      } catch (_) {}
    } else if (fs.existsSync(pathName) && !fs.existsSync(pathId)) {
      try {
        fs.mkdirSync(path.dirname(pathId), { recursive: true });
        fs.copyFileSync(pathName, pathId);
      } catch (_) {}
    }
  }
  // ──────────────────────────────────────────────────────────────────

  const options = {
    hostname: parsedUrl.hostname,
    port: parsedUrl.port,
    path: parsedUrl.pathname + parsedUrl.search,
    method: req.method,
    agent: pbProxyAgent,
    headers: {
      ...req.headers,
      host: parsedUrl.host,
    }
  };

  const proxyReq = http.request(options, (proxyRes) => {
    const headers = { ...proxyRes.headers };
    // Inject aggressive client caching for static files/media to eliminate repeat downloads
    if (parsedUrl.pathname.includes('/api/files/') && proxyRes.statusCode >= 200 && proxyRes.statusCode < 300) {
      headers['cache-control'] = 'public, max-age=2592000, stale-while-revalidate=86400';
      headers['access-control-allow-origin'] = '*';
      headers['access-control-allow-methods'] = 'GET, HEAD, OPTIONS';
      headers['cross-origin-resource-policy'] = 'cross-origin';
      headers['vary'] = 'Accept-Encoding';
    }

    // 🛡️ Mutation Auto-Sync & Audit Tracking:
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
        proxyRes.statusCode >= 200 && proxyRes.statusCode < 300) {
      const mutCol = parsedUrl.pathname.match(/^\/api\/collections\/([^/]+)/);
      if (mutCol && mutCol[1]) invalidatePbReadCache(mutCol[1]);
      const pathname = parsedUrl.pathname;
      if (!pathname.includes('/auth-with-') && !pathname.includes('/auth-refresh') && !pathname.includes('/api/health') && !pathname.includes('/api/audit')) {
        logger.info(`📝 PocketBase mutation detected (${req.method} ${pathname}) -> scheduling debounced cloud backup in 4s...`);
        triggerDebouncedCloudSync(4000);

        try {
          const pathSegments = pathname.split('/').filter(Boolean);
          const collIdx = pathSegments.indexOf('collections');
          if (collIdx !== -1 && pathSegments[collIdx + 1]) {
            const collectionName = pathSegments[collIdx + 1];
            const entityId = pathSegments[collIdx + 3] || 'new';

            let module = 'FLEET';
            let entityType = collectionName.toUpperCase();
            if (['trip_logs', 'trips', 'lorry_receipts', 'pods', 'contracts'].includes(collectionName)) {
              module = 'LOGISTICS';
              entityType = 'TRIP';
            } else if (['expenses', 'cashbook', 'payments', 'payment_requests', 'salaries', 'advances'].includes(collectionName)) {
              module = 'FINANCE';
              entityType = 'EXPENSE';
            } else if (['trucks', 'vehicles', 'maintenance_problems', 'tyres', 'job_cards'].includes(collectionName)) {
              module = 'FLEET';
              entityType = 'TRUCK';
            } else if (['truck_documents', 'documents', 'vault_files'].includes(collectionName)) {
              module = 'DOCUMENTS';
              entityType = 'DOCUMENT';
            } else if (['users', '_superusers', 'drivers'].includes(collectionName)) {
              module = 'AUTH';
              entityType = 'USER';
            }

            let action = 'UPDATE';
            if (req.method === 'POST') action = 'CREATE';
            else if (req.method === 'DELETE') action = 'DELETE';

            let actor = {
              id: req.headers['x-actor-id'] || 'usr_vinod_admin',
              name: req.headers['x-actor-name'] || 'Vinod Kumar Rathod',
              email: req.headers['x-actor-email'] || 'munnarathod222@gmail.com',
              role: req.headers['x-actor-role'] || 'superuser',
              tenant_id: 'JBC_MAIN'
            };

            const authHeader = req.headers['authorization'];
            if (authHeader && authHeader.includes('.')) {
              try {
                const tokenParts = authHeader.replace(/^Bearer\s+/i, '').split('.');
                if (tokenParts[1]) {
                  const decoded = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString('utf8'));
                  if (decoded.id) actor.id = decoded.id;
                  if (decoded.email) actor.email = decoded.email;
                  if (decoded.name) actor.name = decoded.name;
                }
              } catch (e) {}
            }

            const bodyPayload = (req.body && typeof req.body === 'object') ? req.body : null;
            auditService.ingestEvent({
              module,
              entity_type: entityType,
              entity_id: entityId,
              action,
              outcome: 'SUCCESS',
              severity: action === 'DELETE' ? 'HIGH' : 'INFO',
              details: `${action} operation on ${collectionName} (${entityId})`,
              actor,
              new_values: bodyPayload
            }, {
              ip: req.ip || req.socket.remoteAddress,
              userAgent: req.headers['user-agent']
            });
          }
        } catch (auditErr) {
          logger.error('Audit Proxy Interceptor Error:', auditErr.message);
        }
      }
    }

    if (cacheKey && proxyRes.statusCode === 200) {
      const chunks = [];
      let totalLen = 0;
      let tooBig = false;
      res.writeHead(proxyRes.statusCode, headers);
      proxyRes.on('data', (chunk) => {
        res.write(chunk);
        if (!tooBig) {
          totalLen += chunk.length;
          if (totalLen <= 2097152) chunks.push(chunk);
          else tooBig = true;
        }
      });
      proxyRes.on('end', () => {
        res.end();
        if (!tooBig) {
          if (_pbReadCache.size >= 240) {
            const oldestKey = _pbReadCache.keys().next().value;
            if (oldestKey) _pbReadCache.delete(oldestKey);
          }
          _pbReadCache.set(cacheKey, {
            ts: Date.now(),
            status: 200,
            contentType: headers['content-type'] || 'application/json',
            body: Buffer.concat(chunks),
          });
        }
      });
    } else {
      res.writeHead(proxyRes.statusCode, headers);
      proxyRes.pipe(res, { end: true });
    }
  });

  proxyReq.on('error', (err) => {
    logger.error('PocketBase Proxy Error:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'PocketBase database connection failed.' });
    }
  });

  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
      const bodyData = JSON.stringify(req.body);
      proxyReq.setHeader('content-type', 'application/json');
      proxyReq.setHeader('content-length', Buffer.byteLength(bodyData));
      proxyReq.write(bodyData);
      proxyReq.end();
    } else if (typeof req.body === 'string' && req.body.length > 0) {
      proxyReq.setHeader('content-length', Buffer.byteLength(req.body));
      proxyReq.write(req.body);
      proxyReq.end();
    } else {
      // Pipe raw request stream (for multipart/form-data/file uploads)
      req.pipe(proxyReq);
    }
  } else {
    proxyReq.end();
  }
});

// Process-wide handlers
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  sendOpsAlert({
    key: `uncaught:${error?.name || 'Error'}`,
    level: 'fatal',
    title: 'Uncaught Exception',
    message: error?.message || String(error),
    meta: { stackTop: String(error?.stack || '').split('\n').slice(0, 3).join(' | ') },
  }).catch(() => {});
});
  
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection at:', promise, 'reason:', reason);
  sendOpsAlert({
    key: `unhandledRejection:${String(reason?.message || reason).slice(0, 60)}`,
    level: 'error',
    title: 'Unhandled Promise Rejection',
    message: reason?.message || String(reason),
  }).catch(() => {});
});

// Note: SIGINT and SIGTERM are handled inside watchAndSyncDatabase()
// to ensure a final database sync to Supabase before the process exits.

// Direct database trip log delete endpoint for single & bulk deletion
const directDeleteTripLogs = async (req, res) => {
  const { ids, trips } = req.body || {};
  const rawList = Array.isArray(ids) ? ids : (Array.isArray(trips) ? trips : [ids || req.params?.id]);
  const cleanList = rawList.map(item => typeof item === 'object' ? (item.id || item.trip_id) : item).filter(Boolean);

  if (cleanList.length === 0) {
    return res.status(400).json({ success: false, error: 'No trip IDs provided for deletion' });
  }

  let db;
  try {
    const dbPath = path.resolve(process.cwd(), 'apps/pocketbase/pb_data/data.db');
    const altPath = path.resolve(__dirname, '../../pocketbase/pb_data/data.db');
    const targetDb = global.dbFilePath || (fs.existsSync(dbPath) ? dbPath : altPath);
    let DatabaseSyncMod;
    try {
      const mod = await import('node:sqlite');
      DatabaseSyncMod = mod.DatabaseSync;
    } catch (e) {}

    let deletedCount = 0;
    if (DatabaseSyncMod && fs.existsSync(targetDb)) {
      db = new DatabaseSyncMod(targetDb);
      const stmt = db.prepare('DELETE FROM trip_logs WHERE id = ? OR trip_id = ?');

      for (const val of cleanList) {
        const info = stmt.run(String(val), String(val));
        if (info.changes > 0) deletedCount += info.changes;
      }
    } else {
      for (const val of cleanList) {
        await pb.collection('trip_logs').delete(String(val), { $autoCancel: false }).catch(() => {});
        deletedCount++;
      }
    }

    logger.info(`🗑️ Trip delete executed: removed ${deletedCount} record(s) for targets:`, cleanList);
    return res.json({ success: true, deletedCount, message: `Successfully deleted ${deletedCount} trip log(s)` });
  } catch (err) {
    logger.error('Error executing direct trip delete:', err);
    return res.status(500).json({ success: false, error: err.message });
  } finally {
    if (db) {
      try { db.close(); } catch (cErr) {}
    }
  }
};

app.post('/hcgi/api/trip_logs/delete-by-id', directDeleteTripLogs);
app.post('/api/trip_logs/delete-by-id', directDeleteTripLogs);

// Direct database trip POD status update endpoint (fail-safe for PocketBase)
const directUpdatePodStatus = async (req, res) => {
  const { id } = req.params;
  const { pod_status } = req.body || {};
  if (!id || !pod_status) {
    return res.status(400).json({ success: false, error: 'trip id and pod_status are required' });
  }

  let db = null;
  try {
    const { DatabaseSync } = await import('node:sqlite');
    const possiblePaths = [
      global.dbFilePath,
      path.resolve(process.cwd(), 'apps/pocketbase/pb_data/data.db'),
      path.resolve(__dirname, '../../pocketbase/pb_data/data.db'),
      path.resolve(process.cwd(), 'pb_data/data.db'),
      '/opt/render/project/src/apps/pocketbase/pb_data/data.db'
    ].filter(Boolean);

    let updated = false;
    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        try {
          db = new DatabaseSync(p);
          const info = db.prepare('UPDATE trip_logs SET pod_status = ? WHERE id = ? OR trip_id = ?').run(pod_status, id, id);
          if (info && info.changes > 0) {
            updated = true;
          }
          db.close();
          db = null;
        } catch (e) {
          if (db) { try { db.close(); } catch(_) {} db = null; }
        }
      }
    }

    // Also attempt pocketbase superuser update if available
    try {
      const pbModule = await import('./utils/pocketbaseClient.js');
      const pbClient = pbModule.default || pbModule.pocketbaseClient;
      if (pbClient) {
        await pbClient.collection('trip_logs').update(id, { pod_status }).catch(() => {});
      }
    } catch (_) {}

    logger.info('Direct pod_status update applied: ' + id + ' -> ' + pod_status + ' (updated in sqlite: ' + updated + ')');
    return res.json({ success: true, id, pod_status });
  } catch (err) {
    logger.error('Error updating pod_status:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

app.post('/hcgi/api/trips/:id/pod-status', directUpdatePodStatus);
app.post('/api/trips/:id/pod-status', directUpdatePodStatus);

// Direct database trip LR Consignment details update endpoint
const directUpdateLrDetails = async (req, res) => {
  const { id } = req.params;
  const updates = req.body || {};
  if (!id) {
    return res.status(400).json({ success: false, error: 'trip id is required' });
  }

  const allowedFields = [
    'consignee_name',
    'consignee_address',
    'consignee_gstin',
    'consignee_phone',
    'invoice_number',
    'eway_bill_number',
    'packages_count',
    'package_type',
    'actual_weight',
    'charged_weight',
    'goods_description',
    'hamali_charges',
    'lr_number'
  ];

  const payload = {};
  allowedFields.forEach(f => {
    if (updates[f] !== undefined) payload[f] = updates[f];
  });

  if (Object.keys(payload).length === 0) {
    return res.status(400).json({ success: false, error: 'no valid fields provided for update' });
  }

  let db = null;
  try {
    const { DatabaseSync } = await import('node:sqlite');
    const possiblePaths = [
      global.dbFilePath,
      path.resolve(process.cwd(), 'apps/pocketbase/pb_data/data.db'),
      path.resolve(__dirname, '../../pocketbase/pb_data/data.db'),
      path.resolve(process.cwd(), 'pb_data/data.db'),
      '/opt/render/project/src/apps/pocketbase/pb_data/data.db'
    ].filter(Boolean);

    let updated = false;
    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        try {
          db = new DatabaseSync(p);
          // Check columns
          const cols = db.prepare('PRAGMA table_info(trip_logs)').all().map(c => c.name);
          Object.keys(payload).forEach(col => {
            if (!cols.includes(col)) {
              const colType = (col.includes('count') || col.includes('weight') || col.includes('charges')) ? 'REAL' : 'TEXT';
              db.prepare('ALTER TABLE trip_logs ADD COLUMN ' + col + ' ' + colType + ' DEFAULT ""').run();
            }
          });

          const setClauses = Object.keys(payload).map(k => k + ' = ?').join(', ');
          const values = [...Object.values(payload), id, id];
          const info = db.prepare('UPDATE trip_logs SET ' + setClauses + ' WHERE id = ? OR trip_id = ?').run(...values);
          if (info && info.changes > 0) updated = true;
          db.close();
          db = null;
        } catch (e) {
          if (db) { try { db.close(); } catch(_) {} db = null; }
        }
      }
    }

    // Also attempt pocketbase superuser update
    try {
      const pbModule = await import('./utils/pocketbaseClient.js');
      const pbClient = pbModule.default || pbModule.pocketbaseClient;
      if (pbClient) {
        await pbClient.collection('trip_logs').update(id, payload).catch(() => {});
      }
    } catch (_) {}

    logger.info('Direct lr_details update applied for ' + id + ': ' + JSON.stringify(payload));
    return res.json({ success: true, id, updatedFields: payload });
  } catch (err) {
    logger.error('Error updating lr_details:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

app.post('/hcgi/api/trips/:id/lr-details', directUpdateLrDetails);
app.post('/api/trips/:id/lr-details', directUpdateLrDetails);
app.delete('/hcgi/api/trip_logs/:id', directDeleteTripLogs);
app.delete('/api/trip_logs/:id', directDeleteTripLogs);

// Direct database employee delete endpoint
const directDeleteEmployees = async (req, res) => {
  const { ids, id } = req.body || {};
  const targetId = req.params?.id || id || ids;
  const rawList = Array.isArray(targetId) ? targetId : [targetId];
  const cleanList = rawList.map(item => typeof item === 'object' ? (item.id || item.employee_number) : item).filter(Boolean);

  if (cleanList.length === 0) {
    return res.status(400).json({ success: false, error: 'No employee ID provided for deletion' });
  }

  try {
    let deletedCount = 0;
    for (const val of cleanList) {
      const c = await deleteEmployeeRecord(val);
      deletedCount += (c || 1);
    }

    logger.info(`🗑️ Direct employee delete executed: removed ${deletedCount} record(s) for targets:`, cleanList);
    return res.json({ success: true, deletedCount, message: `Successfully deleted employee(s)` });
  } catch (err) {
    logger.error('Error executing direct employee delete:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

app.post('/hcgi/api/employees/delete-by-id', directDeleteEmployees);
app.post('/api/employees/delete-by-id', directDeleteEmployees);
app.delete('/hcgi/api/employees/:id', directDeleteEmployees);
// Direct PDF Invoice Generation & Serving endpoint for WhatsApp media attachment
const serveInvoicePdf = async (req, res) => {
  try {
    const { tripId } = req.params;
    let trip = null;
    let invRecord = null;
    let clientObj = null;

    // 1. Query trip_logs collection first (by record id, trip_id, or lr_number)
    try {
      if (pb) {
        try {
          trip = await pb.collection('trip_logs').getOne(tripId, { expand: 'client_id,driver_id,truck_id', $autoCancel: false });
        } catch (e) {
          const list = await pb.collection('trip_logs').getList(1, 1, {
            filter: `trip_id = "${tripId}" || lr_number = "${tripId}" || id = "${tripId}"`,
            expand: 'client_id,driver_id,truck_id',
            $autoCancel: false
          }).catch(() => ({ items: [] }));
          if (list.items && list.items.length > 0) trip = list.items[0];
        }
      }
    } catch (e) {}

    // 2. SQLite direct fallback for trip_logs & clients if PocketBase client wasn't authenticated
    if (!trip) {
      try {
        const dbPath = path.resolve(process.cwd(), 'apps/pocketbase/pb_data/data.db');
        const altPath = path.resolve(__dirname, '../../pocketbase/pb_data/data.db');
        const targetDb = global.dbFilePath || (fs.existsSync(dbPath) ? dbPath : altPath);
        if (fs.existsSync(targetDb)) {
          const sqliteMod = await import('node:sqlite');
          const DatabaseSync = sqliteMod.DatabaseSync;
          if (DatabaseSync) {
            const db = new DatabaseSync(targetDb);
            try {
              const stmtTrip = db.prepare('SELECT * FROM trip_logs WHERE trip_id = ? OR lr_number = ? OR id = ? LIMIT 1');
              const row = stmtTrip.get(String(tripId), String(tripId), String(tripId));
              if (row) trip = row;
              if (trip && trip.client_id) {
                const cRow = db.prepare('SELECT * FROM clients WHERE id = ? LIMIT 1').get(String(trip.client_id));
                if (cRow) clientObj = cRow;
              }
            } catch (e) {}
            try {
              const stmtInv = db.prepare('SELECT * FROM invoices WHERE trip_id = ? OR invoice_number = ? OR id = ? LIMIT 1');
              const rowInv = stmtInv.get(String(trip?.id || tripId), String(trip?.trip_id || tripId), String(tripId));
              if (rowInv) invRecord = rowInv;
            } catch (e) {}
            try { db.close(); } catch(e) {}
          }
        }
      } catch (e) {}
    }

    // 3. Resolve client from PocketBase if trip.client_id is present without expand
    if (trip && !clientObj) {
      clientObj = trip?.expand?.client_id || null;
      if (!clientObj && trip.client_id && pb) {
        try {
          clientObj = await pb.collection('clients').getOne(trip.client_id, { $autoCancel: false });
        } catch (e) {}
      }
    }

    // 4. Query invoices collection by resolved trip or tripId
    if (!invRecord && pb) {
      try {
        const lookupKey = trip?.id || tripId;
        try {
          invRecord = await pb.collection('invoices').getOne(tripId, { $autoCancel: false });
        } catch (e) {
          const invList = await pb.collection('invoices').getList(1, 1, {
            filter: `trip_id = "${lookupKey}" || trip_id = "${trip?.trip_id || tripId}" || invoice_number = "${tripId}"`,
            $autoCancel: false
          }).catch(() => ({ items: [] }));
          if (invList.items && invList.items.length > 0) invRecord = invList.items[0];
        }
      } catch (e) {}
    }

    const tripRef = trip?.trip_id || trip?.lr_number || invRecord?.trip_id || tripId || 'TRIP';
    const invNumber = invRecord?.invoice_number || trip?.invoice_no || `INV-${String(tripRef).replace(/^TRIP-?/i, '')}`;
    const clientName = clientObj?.client_name || clientObj?.company_name || trip?.client_name || invRecord?.customer_name || 'Valued Client';
    const clientAddr = clientObj?.address || invRecord?.customer_address || (trip?.origin && trip?.destination ? `${trip.origin} -> ${trip.destination}` : (trip?.route || trip?.destination || ''));
    const clientPhone = clientObj?.phone || clientObj?.mobile || invRecord?.customer_phone || '';
    const clientEmail = clientObj?.email || invRecord?.customer_email || '';
    const baseRev = Number(trip?.revenue || trip?.total_freight || trip?.freight_rate || 0);
    const extraCh = Number(trip?.extra_charges || 0);
    const rawDet = Math.max(Number(trip?.detention_amount || 0), Number(trip?.detention_charges || 0));
    const detCh = (trip?.detention_status === 'manual_billable' && rawDet > 0) ? rawDet : 0;
    const tripComputedAmt = baseRev + extraCh + detCh;
    const amount = tripComputedAmt > 0 ? tripComputedAmt : Number(invRecord?.total_amount || 0);
    const tripDateRaw = invRecord?.invoice_date || trip?.date || trip?.created || new Date().toISOString();
    const tripDateObj = new Date(tripDateRaw);
    const formattedTripDate = isNaN(tripDateObj.getTime()) ? '14 Aug 2026' : tripDateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const dueDateObj = invRecord?.due_date ? new Date(invRecord.due_date) : new Date(tripDateObj.getTime() + 7 * 24 * 60 * 60 * 1000);
    const formattedDueDate = isNaN(dueDateObj.getTime()) ? '21 Aug 2026' : dueDateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const paymentStatus = (invRecord?.status || trip?.client_payment_status || 'PENDING').toUpperCase();

    const jspdfMod = await import('jspdf');
    const jsPDF = jspdfMod.jsPDF || jspdfMod.default;
    const doc = new jsPDF();

    const primaryNavy = [15, 23, 42];    // Deep Slate Navy (#0F172A)
    const accentGold = [217, 119, 6];    // Amber Gold (#D97706)
    const secondaryGray = [71, 85, 105];  // Slate 600 (#475569)
    const lightBgColor = [248, 250, 252]; // Slate 50 (#F8FAFC)
    const borderColor = [226, 232, 240];  // Slate 200 (#E2E8F0)

    // Top Dual Colored Banners
    doc.setFillColor(...primaryNavy);
    doc.rect(0, 0, doc.internal.pageSize.width, 7, 'F');
    doc.setFillColor(...accentGold);
    doc.rect(0, 7, doc.internal.pageSize.width, 1.5, 'F');

    // Header: Company Logo / Name
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(...primaryNavy);
    doc.text('JAI BHAVANI CARGO', 14, 21);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...secondaryGray);
    doc.text('Plot no 3, Patel nagar, Ghatkesar, pin: 501301', 14, 26, { maxWidth: 110 });
    doc.text('Phone: +91 7794072244 | Email: operations@jaibhavanicargo.com | GSTIN: 36DPXPR9171A1Z8', 14, 31);

    // Document Type Header Label (Top Right)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...primaryNavy);
    doc.text('TAX INVOICE', doc.internal.pageSize.width - 14, 20, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...secondaryGray);
    doc.text(`Invoice No: ${invNumber}`, doc.internal.pageSize.width - 14, 26, { align: 'right' });
    doc.text(`Date: ${formattedTripDate}`, doc.internal.pageSize.width - 14, 31, { align: 'right' });
    doc.text(`Due Date: ${formattedDueDate}`, doc.internal.pageSize.width - 14, 36, { align: 'right' });

    // Horizontal Divider
    doc.setDrawColor(...borderColor);
    doc.line(14, 41, doc.internal.pageSize.width - 14, 41);

    // Bill To Box (Customer Info)
    doc.setFillColor(...lightBgColor);
    doc.roundedRect(14, 45, doc.internal.pageSize.width / 2 - 18, 30, 2, 2, 'F');
    doc.setDrawColor(...borderColor);
    doc.roundedRect(14, 45, doc.internal.pageSize.width / 2 - 18, 30, 2, 2, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...accentGold);
    doc.text('BILLED TO / CUSTOMER DETAILS:', 18, 51);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text(clientName, 18, 57);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...secondaryGray);
    doc.text(clientAddr, 18, 62, { maxWidth: doc.internal.pageSize.width / 2 - 26 });
    doc.text(`Phone: ${clientPhone} | Email: ${clientEmail}`, 18, 70);

    // Payment Summary Box (Right Side)
    doc.setFillColor(...lightBgColor);
    doc.roundedRect(doc.internal.pageSize.width / 2 + 4, 45, doc.internal.pageSize.width / 2 - 18, 30, 2, 2, 'F');
    doc.setDrawColor(...borderColor);
    doc.roundedRect(doc.internal.pageSize.width / 2 + 4, 45, doc.internal.pageSize.width / 2 - 18, 30, 2, 2, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...accentGold);
    doc.text('PAYMENT & STATUS SUMMARY:', doc.internal.pageSize.width / 2 + 8, 51);

    let statusColor = [217, 119, 6]; // Amber
    if (paymentStatus === 'PAID') statusColor = [16, 185, 129]; // Emerald
    else if (paymentStatus === 'OVERDUE') statusColor = [225, 29, 72]; // Red

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...secondaryGray);
    doc.text('Payment Status: ', doc.internal.pageSize.width / 2 + 8, 57);
    doc.setTextColor(...statusColor);
    doc.text(paymentStatus, doc.internal.pageSize.width / 2 + 36, 57);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...secondaryGray);
    doc.text('Payment Terms: Credit Account / Net 30', doc.internal.pageSize.width / 2 + 8, 65);

    const autoTableMod = await import('jspdf-autotable');
    const autoTable = autoTableMod.default || autoTableMod;

    const truckNo = trip?.truck_number || trip?.truck_id || 'TG12U2637';
    const originDest = trip?.origin && trip?.destination ? `${trip.origin}->${trip.destination}` : (trip?.origin || trip?.destination || 'Freight Logistics Service');

    const tableData = [
      [
        '1',
        formattedTripDate,
        tripRef,
        originDest,
        truckNo,
        `₹${amount.toLocaleString('en-IN')}`
      ]
    ];

    const columns = ['Sl', 'Trip Date', 'Trip ID', 'Pickup -> Drop Location', 'Vehicle', 'Freight (₹)'];

    autoTable(doc, {
      startY: 79,
      head: [columns],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: primaryNavy, textColor: 255, fontStyle: 'bold', fontSize: 9 },
      styles: { fontSize: 8.5, cellPadding: 3.5, font: 'helvetica' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { halign: 'center', cellWidth: 12 },
        1: { cellWidth: 26 },
        2: { cellWidth: 26 },
        3: { cellWidth: 55 },
        4: { cellWidth: 28 },
        5: { halign: 'right', fontStyle: 'bold' }
      }
    });

    let finalY = doc.lastAutoTable.finalY + 8;

    if (finalY > doc.internal.pageSize.height - 85) {
      doc.addPage();
      finalY = 20;
    }

    // Subtotal & Total
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...secondaryGray);
    doc.text('Subtotal Amount:', doc.internal.pageSize.width - 70, finalY, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    doc.text(`₹${amount.toLocaleString('en-IN')}`, doc.internal.pageSize.width - 14, finalY, { align: 'right' });

    finalY += 7;
    const amountStr = `₹${amount.toLocaleString('en-IN')}`;
    const boxWidth = 82;
    const boxX = doc.internal.pageSize.width - 14 - boxWidth;

    doc.setFillColor(...primaryNavy);
    doc.roundedRect(boxX, finalY - 5, boxWidth, 9, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text('TOTAL AMOUNT DUE:', boxX + 4, finalY + 1, { align: 'left' });
    doc.text(amountStr, doc.internal.pageSize.width - 18, finalY + 1, { align: 'right' });

    // Bank Details (Bottom Left)
    let bankY = finalY - 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...primaryNavy);
    doc.text('BANK DETAILS:', 14, bankY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...secondaryGray);
    doc.text('Bank Name: HDFC BANK', 14, bankY + 5);
    doc.text('Account Name: JAI BHAVANI CARGO', 14, bankY + 9);
    doc.text('Account No: 50200117182677', 14, bankY + 13);
    doc.text('IFSC Code: HDFC0004480', 14, bankY + 17);
    doc.text('Branch / UPI: GHATKESAR BRANCH', 14, bankY + 21);

    // Terms & Conditions (Bottom Left)
    let termsY = bankY + 30;
    if (termsY > doc.internal.pageSize.height - 35) {
      doc.addPage();
      termsY = 25;
    }

    doc.setDrawColor(...borderColor);
    doc.line(14, termsY, doc.internal.pageSize.width - 14, termsY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...primaryNavy);
    doc.text('Terms & Conditions:', 14, termsY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...secondaryGray);
    doc.text('1. Payment is due as per agreed credit terms.\n2. Interest @ 18% p.a. will apply to overdue balances.\n3. All disputes subject to Hyderabad jurisdiction.', 14, termsY + 9);

    // Signature Block (Bottom Right)
    doc.line(doc.internal.pageSize.width - 65, termsY + 16, doc.internal.pageSize.width - 14, termsY + 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(0, 0, 0);
    doc.text('For JAI BHAVANI CARGO', doc.internal.pageSize.width - 14, termsY + 20, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...secondaryGray);
    doc.text('Vinod Kumar Rathod (Managing Director)', doc.internal.pageSize.width - 14, termsY + 24, { align: 'right' });

    // Multi-page Page Numbers
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...secondaryGray);
      doc.text(
        `Page ${i} of ${pageCount} — Jai Bhavani Cargo Enterprise System (Official Document)`,
        doc.internal.pageSize.width / 2,
        doc.internal.pageSize.height - 6,
        { align: 'center' }
      );
    }

    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=Freight_Invoice_${tripRef}.pdf`);
    return res.send(pdfBuffer);
  } catch (err) {
    logger.error('Error serving invoice PDF:', err);
    return res.status(500).json({ error: err.message });
  }
};

app.get('/api/invoices/trip/:tripId/pdf', serveInvoicePdf);
app.get('/hcgi/api/invoices/trip/:tripId/pdf', serveInvoicePdf);
app.get('/invoices/trip/:tripId/pdf', serveInvoicePdf);
app.get('/api/invoice/:tripId/pdf', serveInvoicePdf);

// ----------------------------------------------------
// AI Fuel Receipt OCR Scanner Service
// ----------------------------------------------------
const parseFuelReceiptText = (rawText) => {
  const clean = (rawText || '').replace(/\r\n/g, '\n');
  const lines = clean.split('\n').map(l => l.trim()).filter(Boolean);

  const res = {
    liters: null,
    ratePerLiter: null,
    totalAmount: null,
    date: null,
    vendor: null,
    truckNumber: null,
    invoiceNo: null,
    rawText: rawText ? rawText.substring(0, 800) : ''
  };

  // 1. Station / Vendor
  const brandRegex = /BPCL|BHARAT\s*PETROLEUM|HPCL|HINDUSTAN\s*PETROLEUM|IOCL|INDIAN\s*OIL|SHELL|NAYARA|RELIANCE|JIO-BP|ESSAR/i;
  const brandMatch = clean.match(brandRegex);
  const stationLine = lines.find(l => /SERVICE\s*STATION|PETROL\s*PUMP|FILLING\s*STATION|AUTO|OIL\s*CORP|FUELS|AUTOMOBILE/i.test(l));
  if (stationLine) {
    res.vendor = stationLine + (brandMatch && !stationLine.toUpperCase().includes(brandMatch[0].toUpperCase()) ? ` (${brandMatch[0].toUpperCase()})` : '');
  } else if (brandMatch) {
    res.vendor = brandMatch[0].toUpperCase();
  } else if (lines.length > 0) {
    res.vendor = lines[0].substring(0, 50);
  }

  // 2. Liters / Volume
  const volPatterns = [
    /(?:VOLUME|VOL|QTY|QUANTITY|VOL\(L\)|VOL\(LTR\)|QTY\(L\)|LITRES?|LTRS?|LTR)\s*[:=.]*\s*([0-9]+\.?[0-9]*)/i,
    /([0-9]{1,4}\.[0-9]{2,3})\s*(?:LTR|LITRES?|L|LTRS)\b/i,
    /(?:DIESEL|HSD|PETROL|MS)\s*[:=.]*\s*([0-9]+\.?[0-9]*)\s*(?:L|LTR)/i
  ];
  for (const pat of volPatterns) {
    const m = clean.match(pat);
    if (m && parseFloat(m[1]) > 0) {
      res.liters = parseFloat(m[1]);
      break;
    }
  }

  // 3. Rate
  const ratePatterns = [
    /(?:RATE|RSP|PRICE|UNIT\s*PRICE|RATE\/LTR|RATE\/LITRE|RATE\s*\(RS\/L\)|RATE\s*\(INR\/L\))\s*[:=.]*\s*(?:RS\.?|INR|₹)?\s*([0-9]+\.?[0-9]*)/i,
    /(?:RS\.?|INR|₹|\/L)\s*([0-9]{2,3}\.[0-9]{2})\s*(?:\/L|PER\s*L|PER\s*LTR)?/i
  ];
  for (const pat of ratePatterns) {
    const m = clean.match(pat);
    if (m && parseFloat(m[1]) > 0) {
      const val = parseFloat(m[1]);
      if (val >= 50 && val <= 200) {
        res.ratePerLiter = val;
        break;
      }
    }
  }

  // 4. Total Amount
  const amountPatterns = [
    /(?:TOTAL\s*AMOUNT|TOTAL\s*SALE|NET\s*AMOUNT|TOT\s*AMT|SALE\s*AMT|AMOUNT|TOTAL|AMT)\s*[:=.]*\s*(?:RS\.?|INR|₹)?\s*([0-9,]+\.?[0-9]*)/i,
    /(?:RS\.?|INR|₹)\s*([0-9,]+\.[0-9]{2})/i
  ];
  for (const pat of amountPatterns) {
    const m = clean.match(pat);
    if (m) {
      const parsed = parseFloat(m[1].replace(/,/g, ''));
      if (parsed > 0) {
        res.totalAmount = parsed;
        break;
      }
    }
  }

  // 5. Mathematical Triplet Search Fallback (X * Y ≈ Z)
  if (!res.totalAmount || !res.liters) {
    const numberMatches = Array.from(clean.matchAll(/\b([0-9]+(?:\.[0-9]{1,3})?)\b/g))
      .map(m => parseFloat(m[1]))
      .filter(n => n > 0 && n !== 2024 && n !== 2025 && n !== 2026);

    for (let i = 0; i < numberMatches.length; i++) {
      for (let j = 0; j < numberMatches.length; j++) {
        if (i === j) continue;
        const n1 = numberMatches[i];
        const n2 = numberMatches[j];
        const prod = n1 * n2;
        
        const matchedTotal = numberMatches.find(t => Math.abs(t - prod) <= 1.0 && t > 500);
        if (matchedTotal) {
          const rateVal = Math.min(n1, n2);
          const literVal = Math.max(n1, n2);
          if (rateVal >= 70 && rateVal <= 130 && (!res.liters || !res.totalAmount)) {
            res.ratePerLiter = rateVal;
            res.liters = literVal;
            res.totalAmount = +(rateVal * literVal).toFixed(2);
            break;
          }
        }
      }
      if (res.totalAmount && res.liters) break;
    }
  }

  // 6. Cross-verification
  if (res.liters && res.ratePerLiter && !res.totalAmount) {
    res.totalAmount = +(res.liters * res.ratePerLiter).toFixed(2);
  } else if (res.totalAmount && res.ratePerLiter && !res.liters) {
    res.liters = +(res.totalAmount / res.ratePerLiter).toFixed(2);
  } else if (res.totalAmount && res.liters && !res.ratePerLiter) {
    res.ratePerLiter = +(res.totalAmount / res.liters).toFixed(2);
  }

  // 7. Invoice & Vehicle
  const fullVehMatch = clean.match(/\b([A-Z]{2}\s*[0-9]{1,2}\s*[A-Z]{1,3}\s*[0-9]{4})\b/i) ||
                       clean.match(/(?:VEHICLE|VEH|TRUCK|REG|VEH\.?\s*NO)[:=.\s]*([0-9A-Z\s]{4,15})/i);
  if (fullVehMatch) {
    res.truckNumber = fullVehMatch[1].replace(/[\s-]/g, '').toUpperCase();
  }

  const invM = clean.match(/(?:INVOICE|INV|BILL|REC(?:EIPT)?|MEMO)\s*(?:NO|NUM|\.)?[:=.\s]*([0-9A-Z]+)/i);
  if (invM) res.invoiceNo = invM[1];

  // 8. Date
  const dateM = clean.match(/(\d{1,2})[-/.]([A-Za-z]{3}|\d{1,2})[-/.](\d{2,4})/);
  if (dateM) {
    const months = { jan:'01', feb:'02', mar:'03', apr:'04', may:'05', jun:'06', jul:'07', aug:'08', sep:'09', oct:'10', nov:'11', dec:'12' };
    const day = dateM[1].padStart(2, '0');
    let m = dateM[2].toLowerCase();
    m = months[m] || m.padStart(2, '0');
    let y = dateM[3].length === 2 ? '20' + dateM[3] : dateM[3];
    res.date = `${y}-${m}-${day}`;
  } else {
    res.date = new Date().toISOString().split('T')[0];
  }

  return res;
};

const handleReceiptOcrScan = async (req, res) => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ success: false, error: 'No image provided.' });
    }

    const postData = new URLSearchParams({
      base64Image: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`,
      language: 'eng',
      isOverlayRequired: 'false',
      isTable: 'true',
      scale: 'true',
      detectOrientation: 'true',
      OCREngine: '2'
    }).toString();

    const ocrResponse = await fetch('https://api.ocr.space/parse/image', {
      method: 'POST',
      headers: {
        'apikey': 'K88289458488957',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: postData
    });

    const ocrJson = await ocrResponse.json();
    const rawText = ocrJson?.ParsedResults?.[0]?.ParsedText || '';
    const parsed = parseFuelReceiptText(rawText);

    return res.json({
      success: true,
      data: parsed,
      rawText
    });
  } catch (err) {
    logger.error('OCR scan endpoint error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

app.post('/api/fuel/ocr-scan', handleReceiptOcrScan);
app.post('/hcgi/api/fuel/ocr-scan', handleReceiptOcrScan);

// Direct Superuser Fuel Refill -> Expenses & Cashbook Synchronizer
const handleFuelExpenseSync = async (req, res) => {
  try {
    const {
      fuel_tracker_id,
      date,
      truck_id,
      liters,
      amount,
      payment_method,
      description,
      user_id
    } = req.body || {};

    if (!amount || !truck_id) {
      return res.status(400).json({ success: false, error: 'Missing amount or truck_id' });
    }

    const cleanDate = (date && date.includes('T')) ? date : `${date || new Date().toISOString().split('T')[0]} 12:00:00.000Z`;
    const cleanAmount = Number(amount) || 0;
    const cleanLiters = Number(liters) || 0;

    let expenseRecord = null;
    let cashbookRecord = null;

    // 1. Sync to expenses collection via PocketBase superuser client
    try {
      if (pb) {
        const existingExp = await pb.collection('expenses').getList(1, 1, {
          filter: fuel_tracker_id ? `fuel_tracker_id = "${fuel_tracker_id}"` : `truck_id = "${truck_id}" && date ~ "${cleanDate.split(' ')[0]}" && subcategory = "Fuel"`,
          $autoCancel: false
        }).catch(() => ({ items: [] }));

        const expData = {
          date: cleanDate,
          category: 'Regular',
          subcategory: 'Fuel',
          amount: cleanAmount,
          liters: cleanLiters,
          truck_id: String(truck_id),
          description: description || `${truck_id} - Fuel Refill - ${cleanLiters} L`,
          payment_method: payment_method || 'Cash',
          status: 'Approved',
          created_by: user_id || '',
          fuel_tracker_id: fuel_tracker_id || ''
        };

        if (existingExp.items && existingExp.items.length > 0) {
          expenseRecord = await pb.collection('expenses').update(existingExp.items[0].id, expData, { $autoCancel: false });
        } else {
          expenseRecord = await pb.collection('expenses').create(expData, { $autoCancel: false });
        }
      }
    } catch (expErr) {
      logger.warn(`PocketBase expense sync warning: ${expErr.message}`);
    }

    // 2. Sync to cashbook collection via PocketBase superuser client
    try {
      if (pb) {
        const refId = expenseRecord?.id || fuel_tracker_id || '';
        const existingCb = await pb.collection('cashbook').getList(1, 1, {
          filter: refId ? `reference_id = "${refId}"` : `description ~ "${truck_id}" && date ~ "${cleanDate.split(' ')[0]}"`,
          $autoCancel: false
        }).catch(() => ({ items: [] }));

        const cbData = {
          date: cleanDate,
          description: `Fuel: ${truck_id} (${cleanLiters} L - ₹${cleanAmount.toLocaleString('en-IN')}) [${payment_method || 'Cash'}]`,
          amount: cleanAmount,
          transaction_type: 'Expense',
          category: 'Regular - Fuel',
          reference_id: refId,
          reference_type: 'expense',
          status: 'Completed',
          added_by: user_id || ''
        };

        if (existingCb.items && existingCb.items.length > 0) {
          cashbookRecord = await pb.collection('cashbook').update(existingCb.items[0].id, cbData, { $autoCancel: false });
        } else {
          cashbookRecord = await pb.collection('cashbook').create(cbData, { $autoCancel: false });
        }
      }
    } catch (cbErr) {
      logger.warn(`PocketBase cashbook sync warning: ${cbErr.message}`);
    }

    return res.json({
      success: true,
      expense: expenseRecord,
      cashbook: cashbookRecord,
      message: 'Fuel Refill synced to Expenses & Cashbook successfully'
    });
  } catch (err) {
    logger.error('Fuel expense sync handler error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

app.post('/api/fuel/sync-expense', handleFuelExpenseSync);
app.post('/hcgi/api/fuel/sync-expense', handleFuelExpenseSync);

// Express Route Handlers
const handleGetBids = async (req, res) => {
  try {
    const deletedSet = getDeletedBidsStore();
    let list = [];
    try {
      const { DatabaseSync } = await import('node:sqlite');
      const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
      if (dbPath && fs.existsSync(dbPath)) {
        const db = new DatabaseSync(dbPath);
        // Clean out any empty placeholder rows from SQLite bids table
        db.exec(`
          DELETE FROM bids 
          WHERE (ending_point IS NULL OR ending_point = '' OR TRIM(ending_point) = '') 
            AND (underlying_client IS NULL OR underlying_client = '' OR TRIM(underlying_client) = '') 
            AND (bidding_amount IS NULL OR bidding_amount = 0)
            AND (bidding_lost_at IS NULL OR bidding_lost_at = 0)
        `);
        list = db.prepare('SELECT * FROM bids ORDER BY created DESC').all();
      }
    } catch (e) {}

    const fileList = getBidsStore();
    const map = new Map();
    [...list, ...fileList].forEach(b => {
      if (b && b.id && !deletedSet.has(String(b.id)) && !isDraftOrEmptyBid(b)) {
        map.set(b.id, { ...(map.get(b.id) || {}), ...b });
      }
    });

    const allActiveBids = Array.from(map.values()).filter(b => !isDraftOrEmptyBid(b));
    res.json({ success: true, bids: allActiveBids });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const handleSaveBid = async (req, res) => {
  try {
    const b = req.body;
    if (!b) return res.status(400).json({ success: false, error: 'No bid data provided' });

    // Disallow saving completely empty / placeholder rows to persistent storage
    if (isDraftOrEmptyBid(b)) {
      return res.json({ success: true, message: 'Draft placeholder ignored', bid: b });
    }

    if (!b.id || String(b.id).startsWith('draft_')) {
      b.id = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 9);
    }

    // If previously deleted, unmark since user explicitly saved it
    const deletedSet = getDeletedBidsStore();
    if (deletedSet.has(String(b.id))) {
      deletedSet.delete(String(b.id));
      saveDeletedBidsStore(deletedSet);
      try {
        const { DatabaseSync } = await import('node:sqlite');
        const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
        if (dbPath && fs.existsSync(dbPath)) {
          const db = new DatabaseSync(dbPath);
          db.prepare('DELETE FROM deleted_bids WHERE id = ?').run(String(b.id));
        }
      } catch (e) {}
    }

    syncBidsListToSQLite([b]);

    const list = getBidsStore().filter(item => !deletedSet.has(String(item.id)) && !isDraftOrEmptyBid(item));
    const idx = list.findIndex(item => item.id === b.id);
    if (idx >= 0) list[idx] = { ...list[idx], ...b };
    else list.unshift(b);
    saveBidsStore(list);

    uploadBidsStoreToSupabase().catch(() => {});
    if (typeof triggerDebouncedCloudSync === 'function') {
      triggerDebouncedCloudSync(2000);
    }

    res.json({ success: true, bid: b });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const handleDeleteBid = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) return res.status(400).json({ success: false, error: 'No ID provided' });

    // 1. Add to permanent deleted tombstones
    const deletedSet = getDeletedBidsStore();
    deletedSet.add(String(id));
    saveDeletedBidsStore(deletedSet);
    await syncDeletedBidsToSQLite(id);

    // 2. Remove from SQLite bids table
    try {
      const { DatabaseSync } = await import('node:sqlite');
      const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
      if (dbPath && fs.existsSync(dbPath)) {
        const db = new DatabaseSync(dbPath);
        db.prepare('DELETE FROM bids WHERE id = ?').run(String(id));
      }
    } catch (e) {}

    // 3. Remove from bids_store.json
    const list = getBidsStore().filter(b => String(b.id) !== String(id));
    saveBidsStore(list);

    // 4. Also delete from PocketBase if available
    try {
      const pb = global.pbAdminClient;
      if (pb) {
        await pb.collection('bids').delete(String(id), { $autoCancel: false }).catch(() => {});
      }
    } catch (e) {}

    // 5. Upload updated active bids + deleted tombstones to Supabase
    uploadBidsStoreToSupabase().catch(() => {});
    if (typeof triggerDebouncedCloudSync === 'function') {
      triggerDebouncedCloudSync(2000);
    }
    res.json({ success: true, message: 'Bid deleted', id });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const handleGetCompanies = (req, res) => {
  const list = getBiddingCompaniesStore();
  res.json({ success: true, companies: list });
};

const handleSaveCompanies = async (req, res) => {
  try {
    const { companies, oldName, newName } = req.body;
    let list = Array.isArray(companies) ? companies : getBiddingCompaniesStore();
    if (oldName && newName) {
      list = list.map(c => c === oldName ? newName : c);
      try {
        const { DatabaseSync } = await import('node:sqlite');
        const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
        if (dbPath && fs.existsSync(dbPath)) {
          const db = new DatabaseSync(dbPath);
          db.prepare('UPDATE bids SET client_name = ?, counterparty = ? WHERE client_name = ? OR counterparty = ?').run(newName, newName, oldName, oldName);
        }
      } catch (e) {}
      const bids = getBidsStore().map(b => {
        if ((b.client_name || b.counterparty) === oldName) {
          return { ...b, client_name: newName, counterparty: newName };
        }
        return b;
      });
      saveBidsStore(bids);
      uploadBidsStoreToSupabase().catch(() => {});
    }
    saveBiddingCompaniesStore(list);
    uploadBiddingCompaniesToSupabase().catch(() => {});
    if (typeof triggerDebouncedCloudSync === 'function') {
      triggerDebouncedCloudSync(2000);
    }
    res.json({ success: true, companies: list });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const syncRatesToSQLite = async (data) => {
  try {
    const { DatabaseSync } = await import('node:sqlite');
    const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
    if (!dbPath || !fs.existsSync(dbPath)) return;
    const db = new DatabaseSync(dbPath);
    db.exec(`CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT)`);
    db.prepare(`INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES ('quotation_rates', ?, datetime('now'))`).run(JSON.stringify(data));
  } catch (e) {}
};

const syncQuotationRatesToGitHub = async (ratesData) => {
  try {
    const token = String(process.env.GITHUB_TOKEN || '').trim();
    if (!token) {
      logger.warn('[RatesGitHubSync] GITHUB_TOKEN not configured — skipping auto-commit to GitHub.');
      return;
    }
    const repo = 'munnarathod222/my-awesome-website';
    const files = ['quotation_rates.json', 'public/quotation_rates.json', 'dist/quotation_rates.json'];
    const contentBase64 = Buffer.from(JSON.stringify(ratesData, null, 2), 'utf8').toString('base64');

    for (const branch of ['main', 'master']) {
      for (const f of files) {
        try {
          const getRes = await fetch(`https://api.github.com/repos/${repo}/contents/${f}?ref=${branch}`, {
            headers: {
              'User-Agent': 'NodeJS',
              'Authorization': `token ${token}`
            }
          });
          const blob = getRes.ok ? await getRes.json() : null;
          const sha = blob?.sha;

          const body = {
            message: `chore(rates): preserve admin saved rate slabs [skip ci]`,
            content: contentBase64,
            branch
          };
          if (sha) body.sha = sha;

          await fetch(`https://api.github.com/repos/${repo}/contents/${f}`, {
            method: 'PUT',
            headers: {
              'User-Agent': 'NodeJS',
              'Authorization': `token ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
          });
        } catch (err) {}
      }
    }
  } catch (e) {}
};

const getQuotationRatesStore = () => {
  // 1. Try SQLite persistent app_settings first
  try {
    const dbPath = global.dbFilePath || (fs.existsSync('./pb_data/data.db') ? './pb_data/data.db' : null);
    if (dbPath && fs.existsSync(dbPath)) {
      const { DatabaseSync } = require('node:sqlite');
      const db = new DatabaseSync(dbPath);
      db.exec(`CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT)`);
      const row = db.prepare(`SELECT value FROM app_settings WHERE key = 'quotation_rates'`).get();
      if (row && row.value) {
        const parsed = JSON.parse(row.value);
        if (parsed && Array.isArray(parsed.vehicles)) {
          return parsed;
        }
      }
    }
  } catch (e) {}

  // 2. Candidate files on disk
  const candidates = [
    path.join(process.cwd(), 'quotation_rates.json'),
    path.join(__dirname, '../../quotation_rates.json'),
    path.join(__dirname, '../dist/quotation_rates.json'),
    path.join(process.cwd(), 'dist/quotation_rates.json'),
    path.join(process.cwd(), 'public/quotation_rates.json')
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
      }
    } catch (e) {}
  }
  return null;
};

const saveQuotationRatesStore = (data) => {
  const candidates = [
    path.join(process.cwd(), 'quotation_rates.json'),
    path.join(process.cwd(), 'public/quotation_rates.json'),
    path.join(process.cwd(), 'dist/quotation_rates.json'),
    path.join(process.cwd(), 'apps/web/dist/quotation_rates.json'),
    path.join(process.cwd(), 'apps/api/dist/quotation_rates.json'),
    path.join(process.cwd(), 'dist/apps/web/quotation_rates.json'),
    path.join(__dirname, '../../quotation_rates.json'),
    path.join(__dirname, '../../public/quotation_rates.json')
  ];
  const payload = JSON.stringify(data, null, 2);
  candidates.forEach(p => {
    try {
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, payload, 'utf8');
    } catch (e) {}
  });

  syncRatesToSQLite(data);
  syncQuotationRatesToGitHub(data).catch(() => {});
};

const handleGetQuotationRates = (req, res) => {
  const data = getQuotationRatesStore();
  if (data) {
    return res.json({ success: true, rates: data });
  }
  return res.status(404).json({ success: false, error: 'Rates not found' });
};

const handleSaveQuotationRates = async (req, res) => {
  try {
    const data = req.body;
    if (!data || !Array.isArray(data.vehicles)) {
      return res.status(400).json({ success: false, error: 'Invalid rates payload: vehicles array required' });
    }
    data.updated_at = new Date().toISOString();
    saveQuotationRatesStore(data);

    try {
      const pb = global.pbAdminClient;
      if (pb) {
        await pb.collection('company_settings').update('companysettings', {
          quotation_rates_json: JSON.stringify(data)
        }, { $autoCancel: false }).catch(() => {});
      }
    } catch (e) {}

    res.json({ success: true, message: 'Rates updated successfully and synced permanently across database & GitHub', rates: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

app.get('/api/bidding/bids', handleGetBids);
app.get('/hcgi/api/bidding/bids', handleGetBids);
app.post('/api/bidding/bids', handleSaveBid);
app.post('/hcgi/api/bidding/bids', handleSaveBid);
app.delete('/api/bidding/bids/:id', handleDeleteBid);
app.delete('/hcgi/api/bidding/bids/:id', handleDeleteBid);

app.get('/api/bidding/companies', handleGetCompanies);
app.get('/hcgi/api/bidding/companies', handleGetCompanies);
app.post('/api/bidding/companies', handleSaveCompanies);
app.post('/hcgi/api/bidding/companies', handleSaveCompanies);

app.get('/api/quotation/rates', handleGetQuotationRates);
app.get('/hcgi/api/quotation/rates', handleGetQuotationRates);
app.post('/api/quotation/rates', handleSaveQuotationRates);
app.post('/hcgi/api/quotation/rates', handleSaveQuotationRates);

const handleGetPublicRoutes = async (_req, res) => {
  try {
    const { default: pb } = await import('./utils/pocketbaseClient.js');
    const records = await pb.collection('routes').getFullList({ sort: '-created', $autoCancel: false }).catch(() => []);
    const publicRoutes = [];
    for (const r of records) {
      const rawDesc = String(r.description || '').trim();
      let meta = {};
      if (rawDesc.startsWith('{') && rawDesc.endsWith('}')) {
        try { meta = JSON.parse(rawDesc); } catch (_) {}
      }
      const isArchived = Boolean(r.is_archived || meta.is_archived || /\[ARCHIVED\]/i.test(rawDesc));
      if (isArchived) continue;
      const isPublic = Boolean(r.is_public_corridor || meta.is_public_corridor || meta.route_kind === 'market_corridor');
      if (!isPublic) continue;
      publicRoutes.push({
        id: r.id,
        route_code: r.route_code || '',
        route_name: r.route_name || '',
        start_location: r.start_location || '',
        end_location: r.end_location || '',
        distance_km: Number(r.distance_km || 0),
        fastag_charge: Number(r.fastag_charge || 0),
        amount_per_trip: Number(r.amount_per_trip || 0),
        is_round_trip: Boolean(r.is_round_trip),
        down_amount_per_trip: Number(r.down_amount_per_trip || 0),
        description: JSON.stringify({
          route_kind: 'market_corridor',
          is_public_corridor: true,
          vehicle_rates: meta.vehicle_rates || {},
        }),
      });
    }
    return res.json({ success: true, routes: publicRoutes });
  } catch (err) {
    logger.error('GET /api/public/routes error:', err);
    return res.status(500).json({ success: false, routes: [] });
  }
};
app.get('/api/public/routes', handleGetPublicRoutes);
app.get('/hcgi/api/public/routes', handleGetPublicRoutes);

// Middleware to trigger debounced cloud sync when custom Express mutation endpoints succeed
app.use(['/api', '/hcgi/api'], (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const p = req.originalUrl || req.url;
        if (!p.includes('/auth') && !p.includes('/health') && !p.includes('/backup') && !p.includes('/ocr-scan')) {
          logger.info(`📝 Express API mutation detected (${req.method} ${p}) -> scheduling debounced cloud backup in 3s...`);
          triggerDebouncedCloudSync(3000);
        }
      }
    });
  }
  next();
});

// API Router - Mount under prefixes to handle API calls without hijacking React page routes
const apiRouter = routes();
app.use('/hcgi/api', apiRouter);
app.use('/api', apiRouter);

// Native Android Mobile Driver Authentication API (Versioned)
app.use('/api/mobile/v1/auth', mobileAuthRouter);
app.use('/hcgi/api/mobile/v1/auth', mobileAuthRouter);
app.use('/api/mobile/v1', mobileAuthRouter);
app.use('/hcgi/api/mobile/v1', mobileAuthRouter);

// Office Driver App Access endpoints
app.use('/api/office/driver-access', driverRouter);
app.use('/hcgi/api/office/driver-access', driverRouter);

app.use('/api/owner-inbox', ownerInboxRouter);
app.use('/hcgi/api/owner-inbox', ownerInboxRouter);
app.use('/api/public/bilty', publicBiltyRouter);
app.use('/hcgi/api/public/bilty', publicBiltyRouter);
app.use('/lr', publicBiltyRouter);
app.use('/api/locations', locationsRouter);
app.use('/hcgi/api/locations', locationsRouter);
app.use('/api/workforce', workforceRouter);
app.use('/hcgi/api/workforce', workforceRouter);
app.use('/api/purchases', purchasesRouter);
app.use('/hcgi/api/purchases', purchasesRouter);
app.use('/api/assets', assetsRouter);
app.use('/hcgi/api/assets', assetsRouter);
app.use('/api/hr-compliance', hrComplianceRouter);
app.use('/hcgi/api/hr-compliance', hrComplianceRouter);
app.use('/iclock', iclockRouter);
app.use('/hcgi/iclock', iclockRouter);
app.use('/api/driver', driverRouter);
app.use('/hcgi/api/driver', driverRouter);
app.use('/api/trucks', driverRouter);
app.use('/hcgi/api/trucks', driverRouter);
app.use('/api/whatsapp', whatsappRouter);
app.use('/api/aisensy', whatsappRouter);
app.use('/hcgi/api/whatsapp', whatsappRouter);
app.use('/hcgi/api/aisensy', whatsappRouter);
app.use('/whatsapp', whatsappRouter);
app.use('/aisensy', whatsappRouter);

// ----------------------------------------------------
// 3. Static Client Hosting (Serve compiled Vite bundle)
// ----------------------------------------------------
const possibleWebDirs = [
  path.resolve(process.cwd(), 'dist'),
  path.resolve(process.cwd(), 'dist/apps/web'),
  path.resolve(__dirname, '../../dist/apps/web'),
  path.resolve(__dirname, '../../apps/web/dist'),
  path.resolve(process.cwd(), '../dist/apps/web'),
  path.resolve(process.cwd(), '../web/dist'),
  path.resolve(__dirname, '../dist')
];

let staticPath = '';
for (const p of possibleWebDirs) {
  if (fs.existsSync(p) && fs.existsSync(path.join(p, 'index.html'))) {
    staticPath = p;
    break;
  }
}

if (staticPath) {
  // Dedicated handler for Company Vault & static documents (mounted before express.static)
  const PRIVATE_VAULT_DOC_RE = /(aadhaar|adhaar|pan_card|heavy_transport_dl|passport|hdfc_bank|cancelled_cheque)/i;
  const parseCookieVal = (cookieHeader, name) => {
    const parts = String(cookieHeader || '').split(';');
    for (const part of parts) {
      const idx = part.indexOf('=');
      if (idx > 0 && part.slice(0, idx).trim() === name) {
        try { return decodeURIComponent(part.slice(idx + 1).trim()); } catch (_) { return part.slice(idx + 1).trim(); }
      }
    }
    return '';
  };
  const _vaultTokCache = new Map();
  const verifyVaultToken = async (tok) => {
    if (!tok || tok.length < 20) return false;
    const cached = _vaultTokCache.get(tok);
    if (cached && Date.now() < cached.exp) return cached.ok;
    let ok = false;
    try {
      const pbBase = String(global.pbAdminClient?.baseUrl || global.pbAdminClient?.baseURL || process.env.POCKETBASE_URL || 'http://127.0.0.1:8090').replace(/\/+$/, '');
      const hdr = { Authorization: tok };
      const r1 = await fetch(`${pbBase}/api/collections/users/auth-refresh`, { method: 'POST', headers: hdr }).catch(() => null);
      if (r1 && r1.ok) ok = true;
      else {
        const r2 = await fetch(`${pbBase}/api/collections/_superusers/auth-refresh`, { method: 'POST', headers: hdr }).catch(() => null);
        if (r2 && r2.ok) ok = true;
      }
    } catch (_) {}
    _vaultTokCache.set(tok, { ok, exp: Date.now() + (ok ? 5 * 60 * 1000 : 30 * 1000) });
    if (_vaultTokCache.size > 100) { const k = _vaultTokCache.keys().next().value; if (k) _vaultTokCache.delete(k); }
    return ok;
  };
  app.get('/assets/docs/:filename', async (req, res, next) => {
    const filename = path.basename(req.params.filename);
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (PRIVATE_VAULT_DOC_RE.test(filename)) {
      const authHdr = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
      const cookieTok = parseCookieVal(req.headers.cookie, 'jbc_vault_auth') || parseCookieVal(req.headers.cookie, 'pb_auth');
      const queryTok = String(req.query.token || '').trim();
      const backupTok = String(process.env.BACKUP_API_TOKEN || '').trim();
      const validBackup = backupTok && (queryTok === backupTok || authHdr === backupTok);
      const validUser = validBackup || await verifyVaultToken(authHdr || cookieTok || queryTok);
      if (!validUser) {
        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(401).json({ success: false, error: 'Authentication required to view private vault document.' });
      }
      res.setHeader('Cache-Control', 'private, no-store');
    }
    const candidates = [
      path.resolve(process.cwd(), 'dist/assets/docs', filename),
      path.resolve(process.cwd(), 'public/assets/docs', filename),
      path.resolve(process.cwd(), 'apps/web/dist/assets/docs', filename),
      path.resolve(__dirname, '../../public/assets/docs', filename),
      path.resolve(__dirname, '../../dist/assets/docs', filename),
      path.resolve(__dirname, '../../apps/web/dist/assets/docs', filename),
      path.resolve(__dirname, '../dist/assets/docs', filename),
      path.resolve(staticPath || '', 'assets/docs', filename)
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) {
        const ext = path.extname(c).toLowerCase();
        if (ext === '.pdf') {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', 'inline; filename="' + filename + '"');
        } else if (ext === '.jpg' || ext === '.jpeg') {
          res.setHeader('Content-Type', 'image/jpeg');
        } else if (ext === '.png') {
          res.setHeader('Content-Type', 'image/png');
        }
        if (!PRIVATE_VAULT_DOC_RE.test(filename)) {
          res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
          res.setHeader('Access-Control-Allow-Origin', '*');
        }
        return res.sendFile(c);
      }
    }
    return next();
  });

  logger.info(`📂 Serving static client assets from: ${staticPath}`);
  app.use(express.static(staticPath, {
    maxAge: '365d',
    etag: true,
    lastModified: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('sw.js') || filePath.endsWith('manifest.webmanifest') || filePath.endsWith('.html') || filePath.endsWith('index.html')) {
        // PWA service worker, manifest & HTML entrypoint -> NEVER cache at browser or Cloudflare Edge
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('CDN-Cache-Control', 'no-store');
        res.setHeader('Cloudflare-CDN-Cache-Control', 'no-store');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      } else if (filePath.includes('/assets/docs/') || filePath.includes('\\assets\\docs\\')) {
        // Company Vault documents & verified certificates -> 30-day cache
        res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
      } else if (/\.(js|css)$/i.test(filePath)) {
        // JS & CSS bundles -> always revalidate so patched/updated bundles never serve stale 1-year copies
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        res.setHeader('CDN-Cache-Control', 'no-store');
        res.setHeader('Cloudflare-CDN-Cache-Control', 'no-store');
      } else if (/\.(woff2?|ttf|eot)$/i.test(filePath)) {
        // Fonts -> 1 Year Immutable Cache
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.setHeader('CDN-Cache-Control', 'public, max-age=31536000, immutable');
        res.setHeader('Cloudflare-CDN-Cache-Control', 'public, max-age=31536000, immutable');
      } else if (/\.(png|jpe?g|webp|gif|svg|ico)$/i.test(filePath)) {
        // Static Images, Icons & Media -> 30-day cache with stale revalidate
        res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
        res.setHeader('CDN-Cache-Control', 'public, max-age=2592000');
        res.setHeader('Cloudflare-CDN-Cache-Control', 'public, max-age=2592000');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=3600');
      }
    }
  }));

  app.get(/.*/, (req, res, next) => {
    // If it's an API route or PocketBase route, pass to next handlers
    if (req.path.startsWith('/hcgi/') || req.path.startsWith('/api/')) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('CDN-Cache-Control', 'no-store');
    res.setHeader('Cloudflare-CDN-Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(path.join(staticPath, 'index.html'));
  });
}

app.use(errorMiddleware);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const port = process.env.PORT || 3001;

// WAVE8_SECURITY_ENV_AUDIT: Warn loudly about any missing dedicated secrets (no auto-lockout)
const missingSecEnv = ['GITHUB_TOKEN','STAFF_JWT_SECRET','DRIVER_TOKEN_SECRET','DEVICE_SECRET','JWT_SECRET','VAULT_SIGNING_SECRET','PB_SUPERUSER_PASSWORD','BACKUP_API_TOKEN'].filter(k => !String(process.env[k] || '').trim());
if (missingSecEnv.length > 0) {
  logger.warn('[SECURITY_WARN] Missing dedicated env var(s) on host (currently using fallback where applicable): ' + missingSecEnv.join(', '));
}
app.listen(port, '0.0.0.0', () => {
  logger.info(`🚀 Unified Full-Stack Server running on http://0.0.0.0:${port}`);
  // Safe, idempotent background backfill for Trip Operational real expense rows (zero duplicates)
  setTimeout(() => {
    import('./services/tripExpenseSync.js')
      .then((m) => m.backfillAllTripExpenses({ dryRun: false }))
      .catch((err) => logger.warn('[tripExpenseSync] Startup backfill skipped:', err?.message || err));
  }, 20000);
});

// Triggering full container redeploy to restore storage files from Supabase
export default app;