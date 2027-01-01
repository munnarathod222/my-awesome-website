import logger from '../utils/logger.js';

const SHIPROCKET_BASE = 'https://apiv2.shiprocket.in/v1/external';

let cachedToken = null;
let tokenExpiresAt = 0;

function findEnvByKeys(candidates) {
  for (const key of candidates) {
    if (process.env[key] && String(process.env[key]).trim()) {
      return String(process.env[key]).trim();
    }
  }
  // Fallback: match case-insensitively and ignore accidental spaces in key names on Render
  const normalizedSet = new Set(candidates.map(c => c.toUpperCase()));
  for (const [k, v] of Object.entries(process.env)) {
    if (normalizedSet.has(k.trim().toUpperCase()) && v && String(v).trim()) {
      return String(v).trim();
    }
  }
  return '';
}

export function getShiprocketConfig() {
  const email = findEnvByKeys([
    'SHIPROCKET_API_EMAIL',
    'SHIPROCKET_EMAIL',
    'SHIPROCKET_USER_EMAIL',
    'SHIPROCKET_USERNAME',
    'SHIPROCKET_USER'
  ]);
  const password = findEnvByKeys([
    'SHIPROCKET_API_PASSWORD',
    'SHIPROCKET_API_PASSW',
    'SHIPROCKET_PASSWORD',
    'SHIPROCKET_USER_PASSWORD',
    'SHIPROCKET_API_PASS',
    'SHIPROCKET_PASS',
    'SHIPROCKET_API_SECRET',
    'SHIPROCKET_SECRET'
  ]);
  const pickupLocation = findEnvByKeys(['SHIPROCKET_PICKUP_LOCATION']) || 'Primary';
  const defaultPickupPincode = findEnvByKeys(['SHIPROCKET_DEFAULT_PICKUP_PINCODE']) || '500070';
  const webhookToken = findEnvByKeys(['SHIPROCKET_WEBHOOK_TOKEN']);
  const detectedEnvKeys = Object.keys(process.env)
    .filter(k => /ship|rocket|pod_courier/i.test(k))
    .sort();

  return {
    configured: Boolean(email && password),
    hasEmail: Boolean(email),
    hasPassword: Boolean(password),
    detectedEnvKeys,
    email,
    password,
    pickupLocation,
    defaultPickupPincode,
    webhookToken
  };
}

export async function getAuthToken(forceRefresh = false) {
  const cfg = getShiprocketConfig();
  if (!cfg.configured) {
    throw new Error('Shiprocket API credentials are not configured (SHIPROCKET_API_EMAIL / SHIPROCKET_API_PASSWORD).');
  }

  if (!forceRefresh && cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  const res = await fetch(`${SHIPROCKET_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: cfg.email, password: cfg.password })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) {
    throw new Error(data.message || `Shiprocket auth failed (HTTP ${res.status})`);
  }

  cachedToken = data.token;
  // Shiprocket tokens are valid for 10 days (240 hours); refresh after 9 days
  tokenExpiresAt = Date.now() + 9 * 24 * 60 * 60 * 1000;
  return cachedToken;
}

async function shiprocketRequest(path, { method = 'GET', body = null, retryAuth = true } = {}) {
  const token = await getAuthToken(false);
  const res = await fetch(`${SHIPROCKET_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });

  if (res.status === 401 && retryAuth) {
    cachedToken = null;
    tokenExpiresAt = 0;
    const freshToken = await getAuthToken(true);
    const retryRes = await fetch(`${SHIPROCKET_BASE}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${freshToken}`
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const retryData = await retryRes.json().catch(() => ({}));
    if (!retryRes.ok) {
      throw new Error(retryData.message || `Shiprocket API error (HTTP ${retryRes.status})`);
    }
    return retryData;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = data.message || (data.errors ? JSON.stringify(data.errors) : `Shiprocket API error (HTTP ${res.status})`);
    throw new Error(errMsg);
  }
  return data;
}

export async function getPickupLocations() {
  const data = await shiprocketRequest('/settings/company/pickup');
  return data?.data?.shipping_address || [];
}

export async function checkServiceability({ pickupPostcode, deliveryPostcode, weight = 0.25 }) {
  const cfg = getShiprocketConfig();
  const pickup = String(pickupPostcode || cfg.defaultPickupPincode).replace(/\D/g, '').slice(0, 6);
  const delivery = String(deliveryPostcode || '').replace(/\D/g, '').slice(0, 6);

  if (delivery.length !== 6) {
    throw new Error('Valid 6-digit delivery pincode is required to check Shiprocket rates.');
  }

  const podDeclaredValue = Math.max(1, Number(process.env.SHIPROCKET_POD_DECLARED_VALUE) || 1);
  const qs = new URLSearchParams({
    pickup_postcode: pickup,
    delivery_postcode: delivery,
    weight: String(Math.max(0.1, Number(weight) || 0.25)),
    cod: '0',
    declared_value: String(podDeclaredValue)
  });

  const data = await shiprocketRequest(`/courier/serviceability/?${qs.toString()}`);
  const rawList = data?.data?.available_courier_companies || [];

  const couriers = rawList
    .map(c => ({
      courier_company_id: c.courier_company_id,
      courier_name: c.courier_name,
      rate: Number(c.rate || c.freight_charge || 0),
      freight_charge: Number(c.freight_charge || 0),
      etd: c.etd || '',
      estimated_delivery_days: c.estimated_delivery_days || '',
      rating: Number(c.rating || 0),
      is_surface: Boolean(c.is_surface),
      recommended: c.courier_company_id === data?.data?.recommended_courier_company_id
    }))
    .sort((a, b) => a.rate - b.rate);

  return {
    pickup_postcode: pickup,
    delivery_postcode: delivery,
    recommended_courier_company_id: data?.data?.recommended_courier_company_id || null,
    couriers
  };
}

function sanitizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return '9440072244';
}

function formatShiprocketDate(d = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export async function bookPodShipment({
  orderId,
  existingOrderId = null,
  existingShipmentId = null,
  pickupLocation,
  recipient = {},
  tripSummary = {},
  weight = 0.25,
  length = 25,
  breadth = 18,
  height = 2,
  courierCompanyId = null,
  podPendingBalance = 0,
  notes = ''
}) {
  const cfg = getShiprocketConfig();
  const chosenPickup = String(pickupLocation || cfg.pickupLocation || 'Primary').trim();

  let srOrderId = existingOrderId ? String(existingOrderId).trim() : '';
  let shipmentId = existingShipmentId ? String(existingShipmentId).trim() : '';

  if (!shipmentId) {
    const companyName = String(recipient.company_name || tripSummary.clientName || '').trim();
    const attnName = String(recipient.attention_to || recipient.contact_person || '').trim();
    // Always show the client/company name in Ship To (and include attention/desk line in address_2 if different)
    const fullName = companyName || attnName || 'Billing Desk';
    const nameParts = fullName.split(/\s+/);
    const firstName = nameParts[0] || 'Billing';
    const lastName = nameParts.slice(1).join(' ') || '';

    const addrLine1 = String(recipient.address_line1 || recipient.address || `${companyName || 'Client'} Office`).trim();
    const safeAddr = addrLine1.length < 5 ? `${addrLine1}, Billing Desk` : addrLine1;
    const rawAddr2 = String(recipient.address_line2 || '').trim();
    const addrLine2 = attnName && attnName.toLowerCase() !== companyName.toLowerCase() && !addrLine1.toLowerCase().includes(attnName.toLowerCase())
      ? [attnName, rawAddr2].filter(Boolean).join(', ')
      : rawAddr2;

    const cleanPending = Number(podPendingBalance || 0);
    // Keep parcel declared value nominal (₹1) for paper POD packets so Shiprocket never auto-charges
    // shipment insurance / FOV risk surcharge. Pending balance stays strictly in comment for reference.
    const declaredValue = Math.max(1, Number(process.env.SHIPROCKET_POD_DECLARED_VALUE) || 1);
    const pendingRefAmt = cleanPending > 0 ? Math.round(cleanPending * 100) / 100 : 0;

    const itemNameParts = [
      tripSummary.tripRef ? `POD ${tripSummary.tripRef}` : 'Original POD',
      tripSummary.lrNumber ? `LR ${tripSummary.lrNumber}` : '',
      tripSummary.clientRef ? `Ref ${tripSummary.clientRef}` : '',
      tripSummary.truckNumber ? `${tripSummary.truckNumber}` : ''
    ].filter(Boolean);
    const itemName = itemNameParts.join(' | ').slice(0, 180) || 'Original POD & Lorry Receipt Packet';
    const skuParts = [tripSummary.truckNumber, tripSummary.lrNumber || tripSummary.tripRef, tripSummary.clientRef].filter(Boolean);
    const itemSku = (skuParts.join(' | ') || 'JBC-POD-DOC').slice(0, 45);
    const commentParts = [
      tripSummary.truckNumber ? `Truck: ${tripSummary.truckNumber}` : '',
      tripSummary.tripDate ? `Trip Dt: ${tripSummary.tripDate}` : '',
      tripSummary.lrNumber ? `LR: ${tripSummary.lrNumber}` : '',
      tripSummary.clientRef ? `Client#: ${tripSummary.clientRef}` : '',
      pendingRefAmt > 0 ? `Pending Bal: Rs.${pendingRefAmt}` : 'Settled',
      tripSummary.route ? `Route: ${tripSummary.route}` : '',
      tripSummary.clientName ? `Client: ${tripSummary.clientName}` : '',
      notes ? String(notes).trim() : ''
    ].filter(Boolean);
    const commentStr = commentParts.join(' | ').slice(0, 200) || 'Original POD & Lorry Receipt Documents';

    const orderPayload = {
      order_id: orderId,
      order_date: formatShiprocketDate(),
      pickup_location: chosenPickup,
      comment: commentStr,
      billing_customer_name: firstName,
      billing_last_name: lastName,
      billing_address: safeAddr,
      billing_address_2: addrLine2,
      billing_city: String(recipient.city || 'Hyderabad').trim(),
      billing_pincode: String(recipient.pincode || '').replace(/\D/g, '').slice(0, 6),
      billing_state: String(recipient.state || 'Telangana').trim(),
      billing_country: 'India',
      billing_email: String(recipient.email || 'dispatch@jaibhavanicargo.com').trim(),
      billing_phone: sanitizePhone(recipient.phone),
      shipping_is_billing: true,
      order_items: [
        {
          name: itemName,
          sku: itemSku,
          units: 1,
          selling_price: String(declaredValue),
          discount: '',
          tax: '',
          hsn: 4901
        }
      ],
      payment_method: 'Prepaid',
      sub_total: declaredValue,
      declared_value: declaredValue,
      length: Number(length) || 25,
      breadth: Number(breadth) || 18,
      height: Number(height) || 2,
      weight: Math.max(0.1, Number(weight) || 0.25)
    };

    if (orderPayload.billing_pincode.length !== 6) {
      throw new Error('Recipient 6-digit pincode is required to book via Shiprocket.');
    }

    // 1. Create Adhoc Order
    const orderRes = await shiprocketRequest('/orders/create/adhoc', {
      method: 'POST',
      body: orderPayload
    });

    srOrderId = orderRes.order_id ? String(orderRes.order_id) : '';
    shipmentId = orderRes.shipment_id ? String(orderRes.shipment_id) : '';

    if (!shipmentId) {
      throw new Error(`Shiprocket order created (${srOrderId || 'unknown'}) but no shipment_id returned.`);
    }
  }

  // 2. Assign AWB
  const awbPayload = { shipment_id: Number(shipmentId) || shipmentId };
  if (courierCompanyId) {
    awbPayload.courier_id = Number(courierCompanyId);
  }
  let awbRes;
  try {
    awbRes = await shiprocketRequest('/courier/assign/awb', {
      method: 'POST',
      body: awbPayload
    });
  } catch (awbErr) {
    awbErr.shiprocketOrderId = srOrderId;
    awbErr.shiprocketShipmentId = shipmentId;
    throw awbErr;
  }

  const awbData = awbRes?.response?.data || awbRes?.data || {};
  const awbCode = awbData.awb_code || '';
  const courierName = awbData.courier_name || 'Shiprocket';
  const assignedCourierId = awbData.courier_company_id || courierCompanyId || null;

  if (!awbCode) {
    const detailedErr =
      awbData.awb_assign_error ||
      awbRes?.response?.data?.awb_assign_error ||
      awbRes?.message ||
      (awbRes?.errors ? JSON.stringify(awbRes.errors) : '') ||
      'Shiprocket failed to assign an AWB number.';
    const err = new Error(detailedErr);
    err.shiprocketOrderId = srOrderId;
    err.shiprocketShipmentId = shipmentId;
    throw err;
  }

  // 3. Schedule Pickup (best-effort)
  let pickupScheduled = false;
  let pickupWarning = '';
  try {
    await shiprocketRequest('/courier/generate/pickup', {
      method: 'POST',
      body: { shipment_id: [Number(shipmentId) || shipmentId] }
    });
    pickupScheduled = true;
  } catch (err) {
    pickupWarning = err.message;
    logger.warn(`[Shiprocket] Pickup scheduling notice for shipment ${shipmentId}: ${err.message}`);
  }

  // 4. Generate Label PDF URL (best-effort)
  let labelUrl = '';
  try {
    labelUrl = await generateLabelByShipmentId(shipmentId);
  } catch (err) {
    logger.warn(`[Shiprocket] Label generation notice for shipment ${shipmentId}: ${err.message}`);
  }

  const freightCharge = Number(
    awbData.freight_charge ||
    awbData.rate ||
    awbData.total_charges ||
    awbData.applied_weight_amount ||
    0
  ) || 0;

  return {
    order_id: srOrderId,
    shipment_id: shipmentId,
    awb_code: awbCode,
    courier_name: courierName,
    courier_company_id: assignedCourierId,
    freight_charge: freightCharge,
    rate: freightCharge,
    label_url: labelUrl,
    pickup_scheduled: pickupScheduled,
    pickup_warning: pickupWarning,
    actual_declared_value: Math.max(1, Number(process.env.SHIPROCKET_POD_DECLARED_VALUE) || 1)
  };
}

export async function generateLabelByShipmentId(shipmentId) {
  const cleanId = Number(shipmentId) || String(shipmentId || '').trim();
  if (!cleanId) {
    throw new Error('shipment_id is required to generate a Shiprocket label.');
  }
  const labelRes = await shiprocketRequest('/courier/generate/label', {
    method: 'POST',
    body: { shipment_id: [cleanId] }
  });
  if (!labelRes.label_url) {
    throw new Error(labelRes.message || 'Shiprocket did not return a label URL.');
  }
  return labelRes.label_url;
}

export async function cancelShiprocketOrder(orderIds) {
  const ids = (Array.isArray(orderIds) ? orderIds : [orderIds])
    .map(id => Number(id) || String(id || '').trim())
    .filter(Boolean);
  if (ids.length === 0) {
    throw new Error('order_id is required to cancel a Shiprocket booking.');
  }
  return shiprocketRequest('/orders/cancel', {
    method: 'POST',
    body: { ids }
  });
}

export async function trackByAwb(awb) {
  const cleanAwb = String(awb || '').trim();
  if (!cleanAwb) {
    throw new Error('AWB number is required for tracking.');
  }
  const data = await shiprocketRequest(`/courier/track/awb/${encodeURIComponent(cleanAwb)}`);
  const trackingData = data?.tracking_data || {};
  const shipmentTrack = Array.isArray(trackingData.shipment_track) ? trackingData.shipment_track[0] : null;
  const activities = Array.isArray(trackingData.shipment_track_activities) ? trackingData.shipment_track_activities : [];

  return {
    awb: cleanAwb,
    track_status: trackingData.track_status,
    shipment_status: shipmentTrack?.current_status || '',
    courier_name: shipmentTrack?.courier_name || '',
    etd: trackingData.etd || shipmentTrack?.edd || '',
    delivered_date: shipmentTrack?.delivered_date || '',
    origin: shipmentTrack?.origin || '',
    destination: shipmentTrack?.destination || '',
    track_url: trackingData.track_url || '',
    activities: activities.map(a => ({
      date: a.date || '',
      status: a.status || '',
      activity: a.activity || '',
      location: a.location || ''
    }))
  };
}

export async function getWalletBalance() {
  const data = await shiprocketRequest('/account/details/wallet-balance');
  const rawBalance =
    data?.data?.balance_amount ??
    data?.data?.balance ??
    data?.balance_amount ??
    data?.balance ??
    0;
  const numericBalance = Number(String(rawBalance).replace(/[^0-9.-]/g, '')) || 0;
  return {
    balance: numericBalance,
    currency: 'INR',
    raw: data?.data || data || {}
  };
}

export async function getWalletStatement({ from = '', to = '' } = {}) {
  const qs = new URLSearchParams();
  if (from) qs.set('from', String(from));
  if (to) qs.set('to', String(to));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const data = await shiprocketRequest(`/account/details/statement${suffix}`);

  const rawList =
    (Array.isArray(data?.data) && data.data) ||
    (Array.isArray(data?.data?.data) && data.data.data) ||
    (Array.isArray(data?.statement) && data.statement) ||
    (Array.isArray(data?.transactions) && data.transactions) ||
    [];

  const transactions = rawList.map((row, idx) => {
    const debit = Number(row.debit ?? row.debit_amount ?? 0) || 0;
    const credit = Number(row.credit ?? row.credit_amount ?? 0) || 0;
    const rawAmt = Number(row.amount ?? row.charge ?? (credit > 0 ? credit : debit) ?? 0) || 0;
    const rawType = String(row.type || row.transaction_type || row.action || (credit > 0 ? 'Credit' : debit > 0 ? 'Debit' : 'Balance')).trim();
    const isCredit = /credit|recharge|refund|cashback|cr\b|add/i.test(rawType) || (credit > 0 && debit === 0);
    const desc = String(row.description || row.remarks || row.narration || row.particulars || row.reason || '').trim();
    const awbMatch = desc.match(/\b(\d{10,16}|[A-Z]{2,4}\d{8,14})\b/);
    const rawBal = row.closing_balance ?? row.balance_amount ?? row.balance;

    return {
      id: String(row.id || row.transaction_id || `sr-tx-${idx}`),
      date: String(row.date || row.created_at || row.transaction_date || '').trim(),
      type: rawAmt === 0 && !debit && !credit ? 'Balance' : (isCredit ? 'Credit' : 'Debit'),
      amount: Math.abs(rawAmt),
      credit: isCredit ? Math.abs(rawAmt) : 0,
      debit: isCredit ? 0 : Math.abs(rawAmt),
      closing_balance: rawBal !== undefined && rawBal !== null && rawBal !== ''
        ? Number(String(rawBal).replace(/[^0-9.-]/g, '')) || 0
        : null,
      description: desc || rawType || 'Shiprocket Wallet Transaction',
      awb: String(row.awb || row.awb_code || (awbMatch ? awbMatch[1] : '') || '').trim(),
      order_id: String(row.channel_order_id || row.order_id || row.sr_order_id || '').trim(),
      sub_category: String(row.sub_category || row.category || '').trim(),
      reference: String(row.reference_id || row.ref_no || row.utr || row.transaction_id || '').trim()
    };
  });

  const totalCredits = transactions.reduce((s, t) => s + (Number(t.credit) || 0), 0);
  const totalDebits = transactions.reduce((s, t) => s + (Number(t.debit) || 0), 0);

  return {
    transactions,
    total: transactions.length,
    total_credits: Math.round(totalCredits * 100) / 100,
    total_debits: Math.round(totalDebits * 100) / 100,
    raw: data?.data || data || {}
  };
}
