import { Router } from 'express';
import healthCheck from './health-check.js';
import quotesRouter from './quotes.js';
import invoicesRouter from './invoices.js';
import invitationsRouter from './invitations.js';
import integratedAiRouter from './integrated-ai.js';
import cashbookRouter from './cashbook.js';
import vaultRouter from './vault.js';
import maintenanceRouter from './maintenance.js';
import expensesRouter from './expenses.js';
import advancesRouter from './advances.js';
import payrollRouter from './payroll.js';
import attendanceRouter from './attendance.js';
import tripsRouter from './trips.js';
import fuelLogsRouter from './fuelLogs.js';
import tripCalculationsRouter from './tripCalculations.js';
import mailboxRouter from './mailbox.js';
import trucksRouter from './trucks.js';
import analyticsRouter from './analytics.js';
import driverRouter from './driver.js';
import taxRouter from './tax.js';
import leaderboardRouter from './leaderboard.js';
import userRouter from './user.js';
import sharedRouter from './shared.js';
import bandwidthRouter from './bandwidth.js';
import zohoMailRouter from './zohoMail.js';
import bidsRouter from './bids.js';
import whatsappRouter from './whatsapp.js';
import ownerInboxRouter from './ownerInbox.js';
import ticketsRouter from './tickets.js';
import calendarRouter from './calendar.js';
import reportsRouter from './reports.js';
import keysRouter from './keys.js';
import reservationsRouter from './reservations.js';
import corridorsRouter from './corridors.js';
import marketplaceRouter from './marketplace.js';
import automationRulesRouter from './automationRules.js';
import fleetCustodyRouter from './fleetCustody.js';
import bankReconciliationRouter from './bankReconciliation.js';
import mapsRouter from './maps.js';
import routesRouter from './routes.js';
import podCourierRouter from './podCourier.js';
import { authAuditMiddleware, getAuthAuditStats } from '../middleware/authAudit.js';
import { reportsTtlCache } from './reports.js';
import { taxTtlCache } from './tax.js';

const router = Router();

export default () => {
    router.get('/health', healthCheck);
    router.get('/health/auth-audit', (req, res) => {
        const auth = String(req.headers?.authorization || '').trim();
        const backup = String(req.headers?.['x-backup-token'] || '').trim();
        const validBackup = backup && process.env.BACKUP_API_TOKEN && backup === process.env.BACKUP_API_TOKEN;
        if (!validBackup && auth.length < 20) return res.status(401).json({ success: false, error: 'Authentication required' });
        return res.json({ success: true, ...getAuthAuditStats() });
    });
    // Wave 3A: Log-first auth audit middleware (AUTH_ENFORCE=false by default; never blocks in LOG_ONLY mode)
    router.get('/health/metrics', (req, res) => {
        const auth = String(req.headers?.authorization || '').trim();
        const backup = String(req.headers?.['x-backup-token'] || '').trim();
        const validBackup = backup && process.env.BACKUP_API_TOKEN && backup === process.env.BACKUP_API_TOKEN;
        if (!validBackup && auth.length < 20) return res.status(401).json({ success: false, error: 'Authentication required' });
        const mem = process.memoryUsage();
        return res.json({
            success: true,
            uptimeSec: Math.round(process.uptime()),
            nodeVersion: process.version,
            memoryMB: {
                rss: Math.round(mem.rss / 1048576),
                heapUsed: Math.round(mem.heapUsed / 1048576),
                heapTotal: Math.round(mem.heapTotal / 1048576),
            },
            caches: {
                reports: reportsTtlCache.stats(),
                tax: taxTtlCache.stats(),
            },
            authAudit: getAuthAuditStats(),
        });
    });
    router.use(authAuditMiddleware);
    router.use('/corridors', corridorsRouter);
    router.use('/api/corridors', corridorsRouter);
    router.use('/marketplace', marketplaceRouter);
    router.use('/api/marketplace', marketplaceRouter);
    router.use('/automation', automationRulesRouter);
    router.use('/api/automation', automationRulesRouter);
    router.use('/fleet-custody', fleetCustodyRouter);
    router.use('/api/fleet-custody', fleetCustodyRouter);
    router.use('/bank-reconciliation', bankReconciliationRouter);
    router.use('/api/bank-reconciliation', bankReconciliationRouter);
    router.use('/maps', mapsRouter);
    router.use('/api/maps', mapsRouter);
    router.use('/routes', routesRouter);
    router.use('/api/routes', routesRouter);
    router.use('/pod-courier', podCourierRouter);
    router.use('/api/pod-courier', podCourierRouter);
    router.use('/owner-inbox', ownerInboxRouter);
    router.use('/api/owner-inbox', ownerInboxRouter);
    router.use('/tickets', ticketsRouter);
    router.use('/api/tickets', ticketsRouter);
    router.use('/calendar', calendarRouter);
    router.use('/api/calendar', calendarRouter);
    router.use('/reports', reportsRouter);
    router.use('/api/reports', reportsRouter);
    router.use('/keys', keysRouter);
    router.use('/api/keys', keysRouter);
    router.use('/bidding', bidsRouter);
    router.use('/whatsapp', whatsappRouter);
    router.use('/api/whatsapp', whatsappRouter);
    router.use('/aisensy', whatsappRouter);
    router.use('/api/aisensy', whatsappRouter);
    router.use('/api/bidding', bidsRouter);
    router.use('/zoho', zohoMailRouter);
    router.use('/api/zoho', zohoMailRouter);
    router.use('/quotes', quotesRouter);
    router.use('/invoices', invoicesRouter);
    router.use('/invitations', invitationsRouter);
    router.use('/integrated-ai', integratedAiRouter);
    router.use('/cashbook', cashbookRouter);
    router.use('/vault', vaultRouter);
    router.use('/api/vault', vaultRouter);
    router.use('/maintenance', maintenanceRouter);
    router.use('/api/maintenance', maintenanceRouter);
    router.use('/expenses', expensesRouter);
    router.use('/advances', advancesRouter);
    router.use('/payroll', payrollRouter);
    router.use('/attendance', attendanceRouter);
    router.use('/trips', tripsRouter);
    router.use('/fuel-logs', fuelLogsRouter);
    router.use('/trip-calculations', tripCalculationsRouter);
    router.use('/mailbox', mailboxRouter);
    router.use('/trucks', trucksRouter);
    router.use('/api/trucks', trucksRouter);
    router.use('/analytics', analyticsRouter);
    router.use('/driver', driverRouter);
    router.use('/api/driver', driverRouter);
    router.use('/tax', taxRouter);
    router.use('/api/tax', taxRouter);
    router.use('/leaderboard', leaderboardRouter);
    router.use('/api/leaderboard', leaderboardRouter);
    router.use('/user', userRouter);
    router.use('/api/user', userRouter);
    router.use('/shared', sharedRouter);
    router.use('/api/shared', sharedRouter);
    router.use('/reservations', reservationsRouter);
    router.use('/api/reservations', reservationsRouter);
    router.use('/bandwidth', bandwidthRouter);
    router.use('/api/bandwidth', bandwidthRouter);

    return router;
};