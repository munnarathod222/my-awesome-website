import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../../../../data');
if (!fs.existsSync(DATA_DIR)) {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) {}
}

const CORRIDORS_FILE = path.join(DATA_DIR, 'route_corridors_ledger.json');

const DEFAULT_CORRIDORS = [];
const DUMMY_IDS = new Set([
  'corr_hyd_blr',
  'corr_hyd_maa',
  'corr_hyd_bom',
  'corr_blr_maa',
  'corr_hyd_vga',
  'corr_blr_hyd',
  'corr_hyd_pun',
  'corr_maa_hyd',
]);

export function getAllCorridors() {
  try {
    if (fs.existsSync(CORRIDORS_FILE)) {
      const raw = fs.readFileSync(CORRIDORS_FILE, 'utf8');
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        const cleaned = list.filter(c => c && !DUMMY_IDS.has(String(c.id)));
        if (cleaned.length !== list.length) saveAllCorridors(cleaned);
        return cleaned;
      }
    }
  } catch (err) {
    console.error('[RouteCorridorService] Read error:', err.message);
  }
  // Initialize with empty defaults if missing
  saveAllCorridors(DEFAULT_CORRIDORS);
  return DEFAULT_CORRIDORS;
}

export function saveAllCorridors(list) {
  try {
    fs.writeFileSync(CORRIDORS_FILE, JSON.stringify(list, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[RouteCorridorService] Save error:', err.message);
    return false;
  }
}

export function saveCorridor(corridorData) {
  const list = getAllCorridors();
  const id = corridorData.id || `corr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  
  // Calculate costs & recommendations if not provided
  const fuelRate = Number(corridorData.typicalFuelRate) || 92.5;
  const fuelLitres = Number(corridorData.typicalFuelLitres) || Math.round((Number(corridorData.typicalDistanceKm) || 100) / 4);
  const fuelCost = Number(corridorData.typicalFuelCost) || Math.round(fuelLitres * fuelRate);
  const toll = Number(corridorData.typicalToll) || 0;
  const bata = Number(corridorData.driverBata) || 1000;
  const maint = Number(corridorData.maintenanceReserve) || 600;
  const totalCost = fuelCost + toll + bata + maint;
  
  const recQuote = Number(corridorData.recommendedQuote) || Math.round(totalCost * 1.25 / 100) * 100;
  const floorQuote = Number(corridorData.floorQuote) || Math.round(totalCost * 1.09 / 100) * 100;
  const premiumQuote = Number(corridorData.premiumQuote) || Math.round(totalCost * 1.40 / 100) * 100;
  const marginPct = recQuote > 0 ? Number((((recQuote - totalCost) / recQuote) * 100).toFixed(1)) : 20.0;

  const newRecord = {
    ...corridorData,
    id,
    typicalFuelRate: fuelRate,
    typicalFuelLitres: fuelLitres,
    typicalFuelCost: fuelCost,
    typicalToll: toll,
    driverBata: bata,
    maintenanceReserve: maint,
    typicalCost: totalCost,
    recommendedQuote: recQuote,
    floorQuote,
    premiumQuote,
    historicalMarginPct: marginPct,
    updatedAt: new Date().toISOString()
  };

  const existingIdx = list.findIndex(c => c.id === id || (c.corridorCode && c.corridorCode.toLowerCase() === (corridorData.corridorCode || '').toLowerCase()));
  if (existingIdx >= 0) {
    list[existingIdx] = { ...list[existingIdx], ...newRecord };
  } else {
    list.unshift(newRecord);
  }

  saveAllCorridors(list);
  return newRecord;
}

export function deleteCorridor(id) {
  const list = getAllCorridors();
  const filtered = list.filter(c => c.id !== id && c.corridorCode !== id);
  if (filtered.length !== list.length) {
    saveAllCorridors(filtered);
    return true;
  }
  return false;
}
