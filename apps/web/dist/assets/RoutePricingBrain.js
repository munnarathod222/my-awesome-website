// Shared Unified Route & Pricing Brain for Route Master, Trip Logs, and Walk-In Quote Calculator

export const CORRIDOR_VEHICLE_TIERS = [
  { id: '32FTMXL', label: '32 FT MXL Container', sub: 'Multi-Axle · 14–18 Ton', capacity: '14–18 Ton', matchKeys: ['32ftmxl', '32 ft mxl', 'mxl'] },
  { id: '32FTSXL', label: '32 FT SXL Container', sub: 'Single-Axle · 7–9 Ton', capacity: '7–9 Ton', matchKeys: ['32ftsxl', '32 ft sxl', '32 ft single', 'sxl'] },
  { id: '20_24FT', label: '20 / 22 / 24 FT Container', sub: 'Closed Body · 6–10 Ton', capacity: '6–10 Ton', matchKeys: ['24ftsxl', '22ftsxl', '20ftsxl', '24 ft', '22 ft', '20 ft'] },
  { id: '17_19FT', label: '17 / 19 FT Open / Closed', sub: 'Regional Cargo · 5–7.5 Ton', capacity: '5–7.5 Ton', matchKeys: ['19ft', '17ft', '19 ft', '17 ft'] },
  { id: '14FT', label: '14 FT Closed / Open Body', sub: 'Express Light · 3–4.5 Ton', capacity: '3–4.5 Ton', matchKeys: ['14ft', '14 ft'] },
];

export function parseRouteMeta(route) {
  const raw = String(route?.description || '').trim();
  const base = {
    route_kind: route?.route_kind || 'custom_frequent',
    is_frequent: Boolean(route?.is_frequent),
    is_public_corridor: Boolean(route?.is_public_corridor),
    vehicle_rates: (route?.vehicle_rates && typeof route.vehicle_rates === 'object') ? { ...route.vehicle_rates } : {},
    notes: '',
    is_archived: Boolean(route?.is_archived),
    pair_id: '',
    unpaired: false,
  };

  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const j = JSON.parse(raw);
      return {
        route_kind: j.route_kind || (j.is_public_corridor ? 'market_corridor' : base.route_kind),
        is_frequent: j.is_frequent !== undefined ? Boolean(j.is_frequent) : base.is_frequent,
        is_public_corridor: j.is_public_corridor !== undefined ? Boolean(j.is_public_corridor) : (j.route_kind === 'market_corridor'),
        vehicle_rates: (j.vehicle_rates && typeof j.vehicle_rates === 'object') ? { ...j.vehicle_rates } : base.vehicle_rates,
        notes: String(j.notes || '').trim(),
        is_archived: Boolean(j.is_archived || base.is_archived),
        pair_id: String(j.pair_id || '').trim(),
        unpaired: Boolean(j.unpaired),
      };
    } catch (_) {}
  }

  const pairMatch = raw.match(/\[PAIR:([^\]]+)\]/i);
  const cleanNotes = raw
    .replace(/\[ARCHIVED\]\s*/gi, '')
    .replace(/\[PAIR:[^\]]+\]\s*/gi, '')
    .replace(/\[UNPAIRED\]\s*/gi, '')
    .trim();

  return {
    ...base,
    notes: cleanNotes,
    is_archived: base.is_archived || /\[ARCHIVED\]/i.test(raw),
    pair_id: pairMatch ? pairMatch[1].trim() : '',
    unpaired: /\[UNPAIRED\]/i.test(raw),
  };
}

export function serializeRouteMeta(meta = {}, existingDesc = '') {
  const prev = parseRouteMeta({ description: existingDesc });
  const merged = {
    route_kind: meta.route_kind || prev.route_kind || 'custom_frequent',
    is_frequent: meta.is_frequent !== undefined ? Boolean(meta.is_frequent) : prev.is_frequent,
    is_public_corridor: meta.is_public_corridor !== undefined ? Boolean(meta.is_public_corridor) : (meta.route_kind === 'market_corridor'),
    vehicle_rates: meta.vehicle_rates && typeof meta.vehicle_rates === 'object' ? meta.vehicle_rates : prev.vehicle_rates,
    notes: meta.notes !== undefined ? String(meta.notes || '').trim() : prev.notes,
  };
  if (prev.is_archived || meta.is_archived) merged.is_archived = true;
  if (prev.pair_id || meta.pair_id) merged.pair_id = meta.pair_id || prev.pair_id;
  if (prev.unpaired || meta.unpaired) merged.unpaired = true;
  return JSON.stringify(merged);
}

export function normalizePlaceToken(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\b(itc|bajaj|parle|hyperpure|atomberg|first cry|drs|warehouse|factory|hub|depot|park|industrial|area|phase|india|telangana|karnataka|maharashtra|andhra pradesh)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function matchCorridor(origin, destination, routes = [], options = {}) {
  const oRaw = String(origin || '').trim().toLowerCase();
  const dRaw = String(destination || '').trim().toLowerCase();
  const oTok = normalizePlaceToken(origin);
  const dTok = normalizePlaceToken(destination);
  if ((!oRaw && !oTok) || (!dRaw && !dTok) || !Array.isArray(routes)) return null;

  const publicOnly = Boolean(options.publicOnly);
  const active = routes.filter((r) => {
    const meta = parseRouteMeta(r);
    if (meta.is_archived) return false;
    if (publicOnly && !meta.is_public_corridor) return false;
    return true;
  });

  const scoreMatch = (r) => {
    const rs = String(r.start_location || r.origin_village || '').trim().toLowerCase();
    const re = String(r.end_location || r.destination_village || '').trim().toLowerCase();
    const rn = String(r.route_name || '').trim().toLowerCase();
    const rsTok = normalizePlaceToken(rs);
    const reTok = normalizePlaceToken(re);

    const matchSide = (qRaw, qTok, tRaw, tTok) => {
      if (!tRaw && !tTok) return 0;
      if (qRaw && tRaw && qRaw === tRaw) return 4;
      if (qTok && tTok && qTok === tTok) return 3;
      if (qRaw && tRaw && (tRaw.includes(qRaw) || qRaw.includes(tRaw))) return 2;
      if (qTok && tTok && (tTok.includes(qTok) || qTok.includes(tTok))) return 2;
      return 0;
    };

    const fwd = matchSide(oRaw, oTok, rs, rsTok) + matchSide(dRaw, dTok, re, reTok);
    const rev = (r.is_round_trip || r.is_round_trip_rate || r.down_route_code)
      ? (matchSide(oRaw, oTok, re, reTok) + matchSide(dRaw, dTok, rs, rsTok))
      : 0;
    const rnBonus = (rn && ((oTok && rn.includes(oTok)) && (dTok && rn.includes(dTok)))) ? 2 : 0;
    const bestDir = Math.max(fwd, rev);
    if (bestDir < 3 && rnBonus === 0) return 0;
    const meta = parseRouteMeta(r);
    return bestDir + rnBonus + (meta.is_public_corridor ? 1 : 0);
  };

  let best = null;
  let bestScore = 0;
  for (const r of active) {
    const s = scoreMatch(r);
    if (s > bestScore) {
      bestScore = s;
      best = r;
    }
  }
  return best;
}

const DEFAULT_VEHICLE_SLABS = {
  '32FTMXL': { base100: 12000, r100_200: 70, r200_300: 64, r300_400: 58, r400: 56 },
  '32FTSXL': { base100: 13000, r100_200: 110, r200_300: 85, r300_400: 70, r400: 55 },
  '20_24FT': { base100: 8000, r100_200: 52, r200_300: 48, r300_400: 45, r400: 44 },
  '17_19FT': { base100: 6500, r100_200: 46, r200_300: 42, r300_400: 39, r400: 38 },
  '14FT': { base100: 5000, r100_200: 40, r200_300: 36, r300_400: 34, r400: 32 },
};

function findSlabVehicle(tierId, rateSlabs) {
  const vehicles = rateSlabs?.vehicles;
  if (!Array.isArray(vehicles) || vehicles.length === 0) return null;
  const tier = CORRIDOR_VEHICLE_TIERS.find((t) => t.id === tierId);
  if (!tier) return null;
  for (const k of tier.matchKeys) {
    const found = vehicles.find((v) => {
      const blob = `${v.id || ''} ${v.short || ''} ${v.name || ''}`.toLowerCase();
      return blob.includes(k);
    });
    if (found) return found;
  }
  return null;
}

export function calculateSlabPrice({
  distanceKm = 0,
  vehicleId = '32FTSXL',
  tripType = 'one_way',
  contractTenure = 'spot',
  payloadType = 'standard',
  rateSlabs = null,
}) {
  const km = Math.max(0, Number(distanceKm) || 0);
  if (!km) return 0;

  const isContract = contractTenure && contractTenure !== 'spot';
  const cv = findSlabVehicle(vehicleId, rateSlabs);
  const def = DEFAULT_VEHICLE_SLABS[vehicleId] || DEFAULT_VEHICLE_SLABS['32FTSXL'];

  let base100 = def.base100;
  let r100_200 = def.r100_200;
  let r200_300 = def.r200_300;
  let r300_400 = def.r300_400;
  let r400 = def.r400;

  if (cv) {
    base100 = Number(isContract ? (cv.contract_base_rate_under_100 ?? cv.base_rate_under_100) : (cv.adhoc_base_rate_under_100 ?? cv.base_rate_under_100)) || def.base100;
    const slabs = (isContract ? cv.contract_slabs : cv.adhoc_slabs) || cv.slabs || {};
    r100_200 = Number(slabs['100_200'] ?? slabs['100-200']) || def.r100_200;
    r200_300 = Number(slabs['200_300'] ?? slabs['200-300']) || def.r200_300;
    r300_400 = Number(slabs['300_400'] ?? slabs['300-400']) || def.r300_400;
    r400 = Number(slabs['400_plus'] ?? slabs['400+']) || def.r400;
  }

  let price = 0;
  if (km <= 100) {
    price = base100;
  } else if (km <= 200) {
    price = base100 + (km - 100) * r100_200;
  } else if (km <= 300) {
    price = base100 + 100 * r100_200 + (km - 200) * r200_300;
  } else if (km <= 400) {
    price = base100 + 100 * r100_200 + 100 * r200_300 + (km - 300) * r300_400;
  } else {
    price = base100 + 100 * r100_200 + 100 * r200_300 + 100 * r300_400 + (km - 400) * r400;
  }

  if (tripType === 'round_trip' || tripType === 'two_way') {
    const rtMult = Number(rateSlabs?.trip_types?.round_trip_multiplier) || 1.85;
    price = price * rtMult;
  }

  if (isContract && rateSlabs?.contracts?.[contractTenure]?.discount_pct) {
    const disc = Number(rateSlabs.contracts[contractTenure].discount_pct) || 0;
    price = price * Math.max(0.5, 1 - disc / 100);
  }

  if (payloadType === 'heavy' || payloadType === 'full') {
    const surPct = Number(rateSlabs?.payload?.heavy_surcharge_pct) || 8;
    price = price * (1 + surPct / 100);
  }

  return Math.round(price / 50) * 50;
}

export function getCorridorVehicleRates({
  route = null,
  distanceKm = 0,
  rateSlabs = null,
  tripType = 'one_way',
  contractTenure = 'spot',
  payloadType = 'standard',
}) {
  const meta = route ? parseRouteMeta(route) : { vehicle_rates: {} };
  const km = Number(distanceKm || route?.distance_km || 0);
  const vRates = meta.vehicle_rates || {};
  const isRound = tripType === 'round_trip' || tripType === 'two_way';

  return CORRIDOR_VEHICLE_TIERS.map((tier) => {
    const explicit = Number(vRates[tier.id] || 0);
    let price = 0;
    let source = 'slab';

    if (explicit > 0) {
      source = 'corridor';
      price = isRound ? Math.round((explicit * 1.85) / 50) * 50 : explicit;
      if (contractTenure && contractTenure !== 'spot' && rateSlabs?.contracts?.[contractTenure]?.discount_pct) {
        const disc = Number(rateSlabs.contracts[contractTenure].discount_pct) || 0;
        price = Math.round((price * Math.max(0.5, 1 - disc / 100)) / 50) * 50;
      }
    } else {
      price = calculateSlabPrice({
        distanceKm: km,
        vehicleId: tier.id,
        tripType,
        contractTenure,
        payloadType,
        rateSlabs,
      });
    }

    return {
      tierId: tier.id,
      label: tier.label,
      sub: tier.sub,
      capacity: tier.capacity,
      price,
      source,
      ratePerKm: km > 0 && price > 0 ? Number((price / km).toFixed(1)) : 0,
    };
  });
}

export function mapVehicleNameToTierId(vehicleName) {
  const s = String(vehicleName || '').toLowerCase();
  if (s.includes('mxl') || s.includes('multi')) return '32FTMXL';
  if (s.includes('32') || s.includes('sxl')) return '32FTSXL';
  if (s.includes('24') || s.includes('22') || s.includes('20')) return '20_24FT';
  if (s.includes('19') || s.includes('17')) return '17_19FT';
  if (s.includes('14')) return '14FT';
  return '32FTSXL';
}
