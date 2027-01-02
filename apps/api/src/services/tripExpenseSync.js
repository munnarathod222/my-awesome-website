import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { reportsTtlCache } from '../routes/reports.js';

const AUTO_MARKER = '[AUTO:trip_log]';

const CHARGE_SPECS = [
  {
    key: 'load',
    prefix: 'trip_load_',
    subcategory: 'Loading / Hamali',
    paymentMethod: 'Cash',
    label: 'Loading / Hamali (Company)',
    proofField: 'loading_payment_proof',
    isActive: (t) => String(t.loading_paid_by || 'company').toLowerCase() !== 'client' && Number(t.loading_charges) > 0,
    getAmount: (t) => Number(t.loading_charges) || 0,
    legacyMatch: (d, nt) => /\bloading\b/i.test(d + ' ' + nt) && !/\bunloading\b/i.test(d + ' ' + nt),
  },
  {
    key: 'unload',
    prefix: 'trip_unload_',
    subcategory: 'Unloading / Hamali',
    paymentMethod: 'Cash',
    label: 'Unloading / Hamali (Company)',
    proofField: 'unloading_payment_proof',
    isActive: (t) => String(t.unloading_paid_by || 'company').toLowerCase() !== 'client' && Number(t.unloading_charges) > 0,
    getAmount: (t) => Number(t.unloading_charges) || 0,
    legacyMatch: (d, nt) => /\bunloading\b/i.test(d + ' ' + nt),
  },
  {
    key: 'broker',
    prefix: 'trip_broker_',
    subcategory: 'Brokerage',
    paymentMethod: 'Bank Transfer',
    label: 'Broker Commission (Company)',
    proofField: 'broker_payment_proof',
    isActive: (t) => String(t.broker_paid_by || 'company').toLowerCase() !== 'client' && Number(t.broker_commission) > 0,
    getAmount: (t) => Number(t.broker_commission) || 0,
    legacyMatch: (d, nt) => /\bbroker/i.test(d + ' ' + nt),
  },
  {
    key: 'lr',
    prefix: 'trip_lr_',
    subcategory: 'LR / Bilty Charges',
    paymentMethod: 'Cash',
    label: 'LR / Bilty Charges (Company)',
    proofField: 'lr_payment_proof',
    isActive: (t) => String(t.lr_paid_by || 'company').toLowerCase() !== 'client' && Number(t.lr_charges) > 0,
    getAmount: (t) => Number(t.lr_charges) || 0,
    legacyMatch: (d, nt) => /\blr\s*charges?|\bbilty\s*charges?|\blr\s*\/\s*bilty/i.test(d + ' ' + nt),
  },
  {
    key: 'adv',
    prefix: 'trip_adv_',
    subcategory: 'Driver Advance',
    paymentMethod: 'Cash',
    label: 'Driver Advance (Paid by Co.)',
    proofField: '',
    isActive: (t) => Number(t.advance_paid_to_driver) > 0,
    getAmount: (t) => Number(t.advance_paid_to_driver) || 0,
    legacyMatch: (d, nt) => /\bdriver\s*advance|\badvance\s*paid/i.test(d + ' ' + nt),
  },
  {
    key: 'toll',
    prefix: 'trip_toll_',
    subcategory: 'Toll',
    paymentMethod: 'UPI',
    label: 'Toll Deduction',
    proofField: '',
    isActive: (t) => Number(t.toll_deduction) > 0,
    getAmount: (t) => Number(t.toll_deduction) || 0,
    legacyMatch: (d, nt) => /\btoll\b|fastag/i.test(d + ' ' + nt) && !/fuel|diesel|surcharge/i.test(d + ' ' + nt),
  },
];

function normTruck(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function buildProofUrl(trip, proofField) {
  if (!proofField) return '';
  const raw = trip?.[proofField];
  const fn = Array.isArray(raw) ? raw.find((x) => typeof x === 'string' && x.trim()) : (typeof raw === 'string' ? raw.trim() : '');
  if (!fn) return '';
  if (/^https?:\/\//i.test(fn) || fn.startsWith('/')) return fn;
  const col = trip.collectionId || trip.collectionName || 'trip_logs';
  return `/api/files/${col}/${trip.id}/${encodeURIComponent(fn)}`;
}

function findMatchingExpense(allExpenses, trip, spec) {
  const refKey = `${spec.prefix}${trip.id}`;
  const refKeyLower = refKey.toLowerCase();
  const tripCode = String(trip.trip_id || '').trim().toLowerCase();
  const tripCodeRe = tripCode ? new RegExp(`\\b${tripCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i') : null;

  // 1. Exact deterministic match by reference_id or [REF:...] tag
  const exact = allExpenses.find((e) => {
    const nt = String(e.notes || '').toLowerCase();
    return (
      String(e.reference_id || '').toLowerCase() === refKeyLower ||
      nt.includes(`[ref:${refKeyLower}]`)
    );
  });
  if (exact) return exact;

  // 2. Legacy match (same trip_id column or TRIP-XXX text + matching keyword) — avoid duplicating manual rows!
  return allExpenses.find((e) => {
    const d = String(e.description || '');
    const nt = String(e.notes || '');
    const cat = `${e.category || ''} ${e.subcategory || ''}`;
    if (/fuel|diesel|surcharge/i.test(cat + ' ' + d)) return false;
    const sameTrip =
      (e.trip_id && String(e.trip_id) === String(trip.id)) ||
      (e.reference_id && String(e.reference_id) === String(trip.id)) ||
      (tripCodeRe && (tripCodeRe.test(d) || tripCodeRe.test(nt)));
    if (!sameTrip) return false;
    return spec.legacyMatch(d, nt) || spec.legacyMatch(cat, '');
  }) || null;
}

function buildNotes({ refKey, trip, spec, proofUrl, existingNotes = '' }) {
  const base = String(existingNotes || '')
    .split(/\r?\n/)
    .filter((ln) => {
      const t = ln.trim();
      return !t.startsWith('[REF:trip_') && !t.startsWith('[PROOF_URL:') && t !== AUTO_MARKER && !t.startsWith('[META_JSON:');
    })
    .join('\n')
    .trim();
  const tripCode = trip.trip_id || trip.id;
  const meta = {
    source: 'trip_log',
    charge_type: spec.key,
    trip_pb_id: trip.id,
    trip_code: tripCode,
    truck_number: trip.truck_number || '',
    proof_url: proofUrl || '',
  };
  const lines = [
    base || `Auto-logged from Trip ${tripCode}: ${spec.label}`,
    AUTO_MARKER,
    `[REF:${refKey}]`,
    `[META_JSON:${JSON.stringify(meta)}]`,
  ];
  if (proofUrl) lines.push(`[PROOF_URL:${proofUrl}]`);
  return lines.join('\n');
}

async function createExpenseSafe(payload) {
  const attempts = [
    payload,
    { ...payload, payment_method: payload.payment_method === 'UPI' ? 'Cash' : payload.payment_method },
    (() => {
      const p = { ...payload };
      delete p.trip_id;
      delete p.truck_id;
      delete p.truck_number;
      delete p.subcategory;
      return p;
    })(),
    {
      date: payload.date,
      category: 'Trip Operational',
      description: payload.description,
      amount: payload.amount,
      payment_method: 'Cash',
      status: 'Approved',
      notes: payload.notes,
      reference_id: payload.reference_id,
    },
  ];
  let lastErr = null;
  for (const att of attempts) {
    try {
      const rec = await pb.collection('expenses').create(att, { $autoCancel: false });
      if (rec?.id) return rec;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Failed to create expense record');
}

async function updateExpenseSafe(id, payload) {
  const attempts = [
    payload,
    (() => {
      const p = { ...payload };
      delete p.trip_id;
      delete p.truck_id;
      delete p.truck_number;
      delete p.subcategory;
      return p;
    })(),
    { amount: payload.amount, description: payload.description, notes: payload.notes, date: payload.date },
  ];
  let lastErr = null;
  for (const att of attempts) {
    try {
      return await pb.collection('expenses').update(id, att, { $autoCancel: false });
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Failed to update expense record');
}

function clearPnlCache() {
  try { reportsTtlCache?.clear?.(); } catch (_) {}
}

/**
 * Sync one trip's company-borne charges to real PocketBase `expenses` records.
 * Idempotent: safe to call repeatedly on Create, Edit, Proof Upload, or Backfill.
 */
export async function syncTripExpenses(tripIdOrRecord, opts = {}) {
  const dryRun = Boolean(opts.dryRun);
  let trip = null;
  if (tripIdOrRecord && typeof tripIdOrRecord === 'object' && tripIdOrRecord.id) {
    trip = tripIdOrRecord;
  } else {
    const id = String(tripIdOrRecord || '').trim();
    if (!id) throw new Error('Trip ID required');
    trip = await pb.collection('trip_logs').getOne(id, { $autoCancel: false }).catch(async () => {
      return pb.collection('trip_logs').getFirstListItem(`trip_id="${id.replace(/"/g, '\\"')}"`, { $autoCancel: false });
    });
  }

  const allExpenses = opts.allExpenses || await pb.collection('expenses').getFullList({ $autoCancel: false }).catch(() => []);
  const trucks = opts.trucks || await pb.collection('trucks').getFullList({ $autoCancel: false }).catch(() => []);
  const truckNorm = normTruck(trip.truck_number);
  const matchedTruck = trucks.find((t) => normTruck(t.truck_number) === truckNorm) || null;

  const tripCode = trip.trip_id || trip.id;
  const dateStr = String(trip.date || trip.created || new Date().toISOString());
  const dateIso = dateStr.includes('T') || dateStr.includes(' ') ? dateStr : `${dateStr.slice(0, 10)} 12:00:00.000Z`;
  const trkLabel = trip.truck_number ? ` [${trip.truck_number}]` : '';

  const result = { tripId: trip.id, tripCode, created: 0, updated: 0, deleted: 0, linked: 0, actions: [] };

  for (const spec of CHARGE_SPECS) {
    const refKey = `${spec.prefix}${trip.id}`;
    const active = spec.isActive(trip);
    const amount = spec.getAmount(trip);
    const existing = findMatchingExpense(allExpenses, trip, spec);
    const proofUrl = buildProofUrl(trip, spec.proofField);

    if (active) {
      const desc = `${spec.label} - Trip ${tripCode}${trkLabel}`;
      const isAuto = existing && String(existing.notes || '').includes(AUTO_MARKER);

      if (!existing) {
        const payload = {
          date: dateIso,
          category: 'Trip Operational',
          subcategory: spec.subcategory,
          description: desc,
          amount,
          payment_method: spec.paymentMethod,
          status: 'Approved',
          reference_id: refKey,
          trip_id: trip.id,
          truck_id: matchedTruck?.id || trip.truck_id || '',
          truck_number: trip.truck_number || '',
          notes: buildNotes({ refKey, trip, spec, proofUrl }),
        };
        if (dryRun) {
          result.created++;
          result.actions.push({ action: 'create', key: spec.key, amount, desc });
        } else {
          const rec = await createExpenseSafe(payload);
          allExpenses.push(rec);
          result.created++;
          result.actions.push({ action: 'create', key: spec.key, id: rec.id, amount });
        }
      } else {
        const curNotes = String(existing.notes || '');
        const needsLink = !curNotes.includes(`[REF:${refKey}]`) || (proofUrl && !curNotes.includes(proofUrl));
        const needsAmt = isAuto && Math.abs((Number(existing.amount) || 0) - amount) > 0.01;
        const needsTruck = !existing.truck_id && matchedTruck?.id;
        if (needsLink || needsAmt || needsTruck) {
          const nextNotes = buildNotes({ refKey, trip, spec, proofUrl, existingNotes: curNotes });
          const upd = {
            notes: nextNotes,
            ...(needsAmt ? { amount, description: desc, date: dateIso } : {}),
            ...(needsTruck ? { truck_id: matchedTruck.id } : {}),
            ...(!existing.trip_id ? { trip_id: trip.id } : {}),
          };
          if (dryRun) {
            if (needsAmt) result.updated++; else result.linked++;
            result.actions.push({ action: needsAmt ? 'update' : 'link', key: spec.key, id: existing.id, amount });
          } else {
            const rec = await updateExpenseSafe(existing.id, upd);
            Object.assign(existing, rec);
            if (needsAmt) result.updated++; else result.linked++;
            result.actions.push({ action: needsAmt ? 'update' : 'link', key: spec.key, id: existing.id, amount });
          }
        }
      }
    } else if (existing && String(existing.notes || '').includes(AUTO_MARKER)) {
      // Only auto-delete rows created by this engine — NEVER delete manual user expenses!
      if (dryRun) {
        result.deleted++;
        result.actions.push({ action: 'delete', key: spec.key, id: existing.id });
      } else {
        await pb.collection('expenses').delete(existing.id, { $autoCancel: false }).catch(() => {});
        const idx = allExpenses.indexOf(existing);
        if (idx !== -1) allExpenses.splice(idx, 1);
        result.deleted++;
        result.actions.push({ action: 'delete', key: spec.key, id: existing.id });
      }
    }
  }

  if (!dryRun && (result.created || result.updated || result.deleted)) {
    clearPnlCache();
  }
  return result;
}

/**
 * Idempotent backfill across all trip_logs. Safe to run on startup or via manual toolbar button.
 */
export async function backfillAllTripExpenses({ dryRun = false } = {}) {
  const [trips, allExpenses, trucks] = await Promise.all([
    pb.collection('trip_logs').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []),
    pb.collection('expenses').getFullList({ $autoCancel: false }).catch(() => []),
    pb.collection('trucks').getFullList({ $autoCancel: false }).catch(() => []),
  ]);

  const summary = { dryRun, scannedTrips: trips.length, created: 0, updated: 0, linked: 0, deleted: 0, errors: 0 };
  for (const trip of trips) {
    try {
      const r = await syncTripExpenses(trip, { dryRun, allExpenses, trucks });
      summary.created += r.created;
      summary.updated += r.updated;
      summary.linked += r.linked;
      summary.deleted += r.deleted;
    } catch (err) {
      summary.errors++;
      logger.warn(`[tripExpenseSync] Failed for trip ${trip.trip_id || trip.id}: ${err.message}`);
    }
  }
  if (!dryRun && (summary.created || summary.updated || summary.deleted)) {
    clearPnlCache();
  }
  logger.info(`[tripExpenseSync] Backfill complete (dryRun=${dryRun}): ${JSON.stringify(summary)}`);
  return summary;
}
