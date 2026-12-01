import logger from '../utils/logger.js';
import { scanEmployeeDocumentCompliance } from '../services/hrComplianceService.js';

let lastScanDateIst = null;

function currentIstDateStr() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export async function runScheduledHrComplianceScan() {
  try {
    const todayIst = currentIstDateStr();
    const res = await scanEmployeeDocumentCompliance({ notify: true });
    lastScanDateIst = todayIst;
    logger.info(
      `[HRComplianceCron] Daily scan completed for ${todayIst}: ${res.totalAlerts} active alerts, ${res.newNotifications} new notification(s).`
    );
    return res;
  } catch (err) {
    logger.warn(`[HRComplianceCron] Scan warning: ${err.message}`);
    return { error: err.message };
  }
}

export function startHrComplianceCron() {
  // Initial warmup scan 25s after server boot
  setTimeout(() => {
    runScheduledHrComplianceScan().catch(() => {});
  }, 25000);

  // Check every 30 minutes and ensure daily IST scan runs automatically on day rollover
  setInterval(() => {
    const todayIst = currentIstDateStr();
    const istHour = new Date(Date.now() + 5.5 * 60 * 60 * 1000).getUTCHours();
    if (lastScanDateIst !== todayIst && istHour >= 6) {
      runScheduledHrComplianceScan().catch(() => {});
    }
  }, 30 * 60 * 1000);
}
