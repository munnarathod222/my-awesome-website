import express from 'express';
import { withTtlCache, invalidateTtlPrefix } from '../utils/ttlCache.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Send quote via email using PocketBase built-in mailer
router.post('/send-email', async (req, res) => {
  const { quoteId, recipientEmail } = req.body;

  // Validate input
  if (!quoteId || !recipientEmail) {
    return res.status(400).json({ error: 'quoteId and recipientEmail are required' });
  }

  // Fetch quote from PocketBase
  const quote = await pb.collection('quotes').getOne(quoteId);

  if (!quote) {
    throw new Error(`Quote with ID ${quoteId} not found`);
  }

  // Generate email content with quote details and calculation breakdown
  const emailSubject = `Quote #${quote.id} - ${quote.projectName || 'Project Quote'}`;
  const emailBody = generateQuoteEmailContent(quote);

  // Send email using PocketBase built-in mailer
  await pb.sendEmail({
    to: recipientEmail,
    subject: emailSubject,
    html: emailBody,
  });

  // Update quote status to 'Sent'
  await pb.collection('quotes').update(quoteId, {
    status: 'Sent',
    sentAt: new Date().toISOString(),
  });

  logger.info(`Quote ${quoteId} sent to ${recipientEmail}`);

  res.json({
    success: true,
    message: 'Quote sent successfully',
  });
});

// Download quote as PDF
router.post('/download-pdf', async (req, res) => {
  const { quoteId } = req.body;

  // Validate input
  if (!quoteId) {
    return res.status(400).json({ error: 'quoteId is required' });
  }

  // Fetch quote from PocketBase
  const quote = await pb.collection('quotes').getOne(quoteId);

  if (!quote) {
    throw new Error(`Quote with ID ${quoteId} not found`);
  }

  // Generate PDF
  const pdfBuffer = generateQuotePDF(quote);

  // Set response headers
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=quote_${quoteId}.pdf`);

  res.send(pdfBuffer);
});

/**
 * Generate HTML email content for quote
 */
function generateQuoteEmailContent(quote) {
  const items = quote.items || [];
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const fuelSurcharge = quote.fuelSurcharge || 0;
  const handlingFees = quote.handlingFees || 0;
  const total = subtotal + fuelSurcharge + handlingFees;

  let itemsHtml = '';
  items.forEach((item) => {
    const itemTotal = item.quantity * item.unitPrice;
    itemsHtml += `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${item.description || 'Item'}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatCurrency(item.unitPrice)}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatCurrency(itemTotal)}</td>
      </tr>
    `;
  });

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
          .quote-title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
          .quote-details { font-size: 14px; color: #666; }
          .section { margin-bottom: 20px; }
          .section-title { font-size: 16px; font-weight: bold; margin-bottom: 10px; border-bottom: 2px solid #007bff; padding-bottom: 5px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th { background-color: #f5f5f5; padding: 10px; text-align: left; font-weight: bold; border-bottom: 2px solid #ddd; }
          .summary { margin-top: 20px; padding: 15px; background-color: #f9f9f9; border-radius: 5px; }
          .summary-row { display: flex; justify-content: space-between; padding: 8px 0; }
          .summary-row.total { font-size: 18px; font-weight: bold; border-top: 2px solid #ddd; padding-top: 10px; color: #007bff; }
          .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #999; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="quote-title">Quote #${quote.id}</div>
            <div class="quote-details">
              <p><strong>Project:</strong> ${quote.projectName || 'N/A'}</p>
              <p><strong>Date:</strong> ${new Date(quote.created).toLocaleDateString()}</p>
              <p><strong>Valid Until:</strong> ${quote.validUntil ? new Date(quote.validUntil).toLocaleDateString() : 'N/A'}</p>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Quote Items</div>
            <table>
              <thead>
                <tr>
                  <th>Description</th>
                  <th style="text-align: center;">Quantity</th>
                  <th style="text-align: right;">Unit Price</th>
                  <th style="text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>
          </div>

          <div class="summary">
            <div class="summary-row">
              <span>Subtotal:</span>
              <span>${formatCurrency(subtotal)}</span>
            </div>
            ${fuelSurcharge > 0 ? `
              <div class="summary-row">
                <span>Fuel Surcharge:</span>
                <span>${formatCurrency(fuelSurcharge)}</span>
              </div>
            ` : ''}
            ${handlingFees > 0 ? `
              <div class="summary-row">
                <span>Handling Fees:</span>
                <span>${formatCurrency(handlingFees)}</span>
              </div>
            ` : ''}
            <div class="summary-row total">
              <span>Total:</span>
              <span>${formatCurrency(total)}</span>
            </div>
          </div>

          ${quote.notes ? `
            <div class="section">
              <div class="section-title">Notes</div>
              <p>${quote.notes}</p>
            </div>
          ` : ''}

          <div class="footer">
            <p>This is an automated quote. Please contact us if you have any questions.</p>
          </div>
        </div>
      </body>
    </html>
  `;
}

/**
 * Generate PDF for quote
 */
function generateQuotePDF(quote) {
  const doc = new jsPDF();
  const items = quote.items || [];
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const fuelSurcharge = quote.fuelSurcharge || 0;
  const handlingFees = quote.handlingFees || 0;
  const total = subtotal + fuelSurcharge + handlingFees;

  // Company Header
  doc.setFontSize(20);
  doc.text('QUOTE', 20, 20);
  doc.setFontSize(10);
  doc.text(`Quote #${quote.id}`, 20, 30);
  doc.text(`Date: ${new Date(quote.created).toLocaleDateString()}`, 20, 37);
  if (quote.validUntil) {
    doc.text(`Valid Until: ${new Date(quote.validUntil).toLocaleDateString()}`, 20, 44);
  }

  // Project Details
  doc.setFontSize(12);
  doc.text('Project Details', 20, 55);
  doc.setFontSize(10);
  doc.text(`Project: ${quote.projectName || 'N/A'}`, 20, 62);
  if (quote.customerName) {
    doc.text(`Customer: ${quote.customerName}`, 20, 69);
  }
  if (quote.customerEmail) {
    doc.text(`Email: ${quote.customerEmail}`, 20, 76);
  }

  // Line Items Table
  const tableData = items.map((item) => [
    item.description || 'Item',
    item.quantity.toString(),
    formatCurrency(item.unitPrice),
    formatCurrency(item.quantity * item.unitPrice),
  ]);

  autoTable(doc, {
    head: [['Description', 'Quantity', 'Unit Price', 'Total']],
    body: tableData,
    startY: 85,
    margin: { left: 20, right: 20 },
    styles: { fontSize: 10 },
    headStyles: { fillColor: [0, 123, 255], textColor: 255 },
  });

  // Calculation Breakdown
  const finalY = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(10);
  doc.text(`Subtotal: ${formatCurrency(subtotal)}`, 120, finalY);
  let currentY = finalY + 7;

  if (fuelSurcharge > 0) {
    doc.text(`Fuel Surcharge: ${formatCurrency(fuelSurcharge)}`, 120, currentY);
    currentY += 7;
  }

  if (handlingFees > 0) {
    doc.text(`Handling Fees: ${formatCurrency(handlingFees)}`, 120, currentY);
    currentY += 7;
  }

  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text(`Total: ${formatCurrency(total)}`, 120, currentY + 5);

  // Notes
  if (quote.notes) {
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text('Notes:', 20, currentY + 15);
    doc.text(quote.notes, 20, currentY + 22, { maxWidth: 170 });
  }

  return doc.output('arraybuffer');
}

/**
 * Format number as currency (USD)
 */
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}


/**
 * POST /api/quotes/convert-to-trip
 * Converts an approved quotation into an operational live dispatch in trip_logs
 */
router.post('/convert-to-trip', async (req, res) => {
  try {
    const {
      quoteId,
      truckId,
      truckNumber,
      driverId,
      driverName,
      driverPhone,
      pickupDate,
      deliveryEta,
      loadingDock,
      unloadingDock,
      driverAdvance,
      notes,
      actor
    } = req.body;

    if (!quoteId) {
      return res.status(400).json({ success: false, error: 'quoteId is required' });
    }

    const quote = await pb.collection('quotes').getOne(quoteId, { $autoCancel: false });
    if (!quote) {
      return res.status(404).json({ success: false, error: 'Quotation not found' });
    }

    const tripNumber = `TRIP-${Date.now().toString(36).toUpperCase()}`;
    const quoteRevenue = Number(quote.total_amount || quote.amount || quote.rate || 0);
    const origin = quote.origin || quote.pickup_location || 'Origin Hub';
    const destination = quote.destination || quote.drop_location || 'Destination Hub';
    const route = `${origin} -> ${destination}`;

    const tripPayload = {
      trip_id: tripNumber,
      route: route,
      origin: origin,
      destination: destination,
      client_id: quote.client_id || quote.customer_id || '',
      customer_name: quote.customer_name || '',
      truck_id: truckId || '',
      truck_number: truckNumber || '',
      driver_id: driverId || '',
      driver_name: driverName || '',
      driver_phone: driverPhone || '',
      revenue: quoteRevenue,
      advance_paid_to_driver: Number(driverAdvance || 0),
      trip_status: 'Upcoming',
      client_payment_status: 'pending',
      date: pickupDate ? new Date(pickupDate).toISOString() : new Date().toISOString(),
      delivery_deadline: deliveryEta ? new Date(deliveryEta).toISOString() : '',
      delivery_eta: deliveryEta ? new Date(deliveryEta).toISOString() : '',
      notes: notes || quote.notes || `Converted from Quotation #${quote.quote_number || quote.id}`,
      quote_id: quote.id,
      loading_dock: loadingDock || 'Loading Gate 1',
      unloading_dock: unloadingDock || 'Destination Dock',
      closure_blockers: '[]'
    };

    const newTrip = await pb.collection('trip_logs').create(tripPayload, { $autoCancel: false });

    // Update Quote status
    await pb.collection('quotes').update(quoteId, {
      status: 'Converted',
      converted_trip_id: newTrip.id,
      converted_trip_number: tripNumber,
      converted_at: new Date().toISOString()
    }, { $autoCancel: false });

    // If driver advance is specified, log in cashbook
    if (Number(driverAdvance) > 0) {
      try {
        await pb.collection('cashbook').create({
          transaction_type: 'Expense',
          category: 'Driver Advance',
          amount: Number(driverAdvance),
          description: `Advance for Converted Trip ${tripNumber} (${route}) - Driver: ${driverName || 'N/A'}`,
          reference_id: newTrip.id,
          date: new Date().toISOString(),
          payment_method: 'Cash',
          status: 'Paid'
        }, { $autoCancel: false });
      } catch (e) {
        logger.warn(`[QuoteConversion] Notice logging advance: ${e.message}`);
      }
    }

    // Create high-priority dispatch task
    try {
      await pb.collection('operations_tasks').create({
        task_number: `DISP-${Date.now().toString(36).toUpperCase()}`,
        title: `Dispatch Booking: ${tripNumber} (${route})`,
        description: `Trip converted from Quotation #${quote.quote_number || quote.id} for client ${quote.customer_name}. Assigned truck: ${truckNumber || 'TBA'}, Driver: ${driverName || 'TBA'}.`,
        category: 'Dispatch & Trips',
        department: 'Operations',
        priority: 'High',
        status: 'To Do',
        due_date: pickupDate ? new Date(pickupDate).toISOString() : new Date().toISOString(),
        assigned_to_name: driverName || 'Route Dispatcher',
        accountable_owner_name: 'Vinod kumar Rathod',
        related_entity_type: 'trip_logs',
        related_entity_id: newTrip.id
      }, { $autoCancel: false });
    } catch (e) { logger.warn(`[QuoteConversion] Ops task notice (${quoteId}): ${e.message}`); }

    // Ingest into Cryptographic Audit Trail
    try {
      const { ingestEvent } = await import('../services/auditService.js');
      ingestEvent({
        action: 'QUOTATION_CONVERTED_TO_TRIP',
        module: 'LOGISTICS',
        entity_type: 'TRIP',
        entity_id: newTrip.id,
        details: `Quotation #${quote.quote_number || quote.id} (₹${quoteRevenue.toLocaleString('en-IN')}) converted to live operational dispatch ${tripNumber} (${route}).`,
        actor: { id: actor?.id || 'usr_vinod_admin', name: actor?.name || 'Vinod Kumar Rathod', role: 'superuser' },
        new_values: { trip_id: tripNumber, revenue: quoteRevenue, route, truckNumber, driverName }
      });
    } catch (e) { logger.warn(`[QuoteConversion] Audit notice (${quoteId}): ${e.message}`); }

    logger.info(`[QuoteConversion] Converted Quote ${quoteId} to Trip ${tripNumber}`);

    res.json({
      success: true,
      message: `Quotation converted successfully to Trip ${tripNumber}`,
      trip: newTrip,
      tripNumber
    });
  } catch (err) {
    logger.error(`[QuoteConversion Error] ${err.message}`);
    res.status(500).json({ success: false, error: err.message });
  }
});


// ==========================================
// CLIENT PORTAL SELF-SERVICE QUOTATION APIS
// ==========================================

// 1. Submit Rate Request from Client Portal
router.post('/client/request', async (req, res) => {
  try {
    const {
      clientId,
      customerName,
      customerPhone,
      customerEmail,
      origin,
      destination,
      pickupDate,
      deliveryUrgency = 'Standard',
      materialType = 'General Cargo',
      cargoWeightKg = 0,
      cargoVolume = '',
      truckSize = '32 FT SXL',
      contractType = 'Spot',
      packaging = 'Palletized',
      specialRequirements = [],
      estimatedPrice = 0,
      notes = ''
    } = req.body;

    if (!origin || !destination) {
      return res.status(400).json({ success: false, error: 'Origin and Destination are required.' });
    }

    const quoteNumber = 'QT-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);

    const recordData = {
      quote_number: quoteNumber,
      customer_name: customerName || 'Corporate Client',
      customer_phone: customerPhone || '',
      customer_email: customerEmail || '',
      client_id: clientId || '',
      origin: origin.trim(),
      destination: destination.trim(),
      truck_size: truckSize,
      material_type: materialType,
      actual_weight: Number(cargoWeightKg) || 0,
      cargo_weight: Number(cargoWeightKg) || 0,
      total_price: Number(estimatedPrice) || 0,
      status: 'Requested',
      notes: `[Self-Service Portal Request]\nPickup Date: ${pickupDate || 'Flexible'}\nUrgency: ${deliveryUrgency}\nPackaging: ${packaging}\nContract: ${contractType}\nVolume: ${cargoVolume || 'N/A'}\nSpecial Req: ${Array.isArray(specialRequirements) ? specialRequirements.join(', ') : specialRequirements}\nClient Notes: ${notes}`,
      created: new Date().toISOString()
    };

    let savedQuote = null;
    try {
      savedQuote = await pb.collection('quotes').create(recordData, { $autoCancel: false });
    } catch (pbErr) {
      logger.warn('[ClientQuoteRequest] Could not write directly to PocketBase quotes, using fallback mock: ' + pbErr.message);
      savedQuote = { id: 'qt_cli_' + Date.now(), ...recordData };
    }

    // Create an operations task so dispatchers see it immediately
    try {
      await pb.collection('operations_tasks').create({
        task_title: `Review Self-Service Quote #${quoteNumber} (${customerName || 'Client'})`,
        task_description: `Client requested rate for ${origin} ➡️ ${destination} (${truckSize}, ${cargoWeightKg} kg, ${contractType}). Action required: review pricing and update quote.`,
        department: 'Operations',
        priority: 'High',
        status: 'To Do',
        due_date: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
        related_entity_type: 'quotes',
        related_entity_id: savedQuote.id
      }, { $autoCancel: false });
    } catch (e) { logger.warn(`[ClientQuoteRequest] Ops task notice (${quoteNumber}): ${e.message}`); }

    logger.info(`[ClientQuoteRequest] Successfully created quote request ${quoteNumber} for ${customerName}`);

    res.json({
      success: true,
      message: 'Rate request submitted successfully! Dispatch will review and confirm within 15 minutes.',
      quote: savedQuote,
      quoteNumber
    });
  } catch (err) {
    logger.error('[ClientQuoteRequest Error] ' + err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Fetch all quotes for authenticated client
router.get('/client/my-quotes', async (req, res) => {
  try {
    const { clientId, customerEmail, customerPhone, customerName } = req.query;

    let quotes = [];
    try {
      let filterParts = [];
      if (clientId) filterParts.push(`client_id = "${clientId}"`);
      if (customerEmail) filterParts.push(`customer_email = "${customerEmail}"`);
      if (customerPhone) filterParts.push(`customer_phone = "${customerPhone}"`);
      if (customerName) filterParts.push(`customer_name ~ "${customerName}"`);

      const filterStr = filterParts.length > 0 ? filterParts.join(' || ') : '';

      quotes = await pb.collection('quotes').getFullList({
        filter: filterStr || undefined,
        sort: '-created',
        $autoCancel: false
      });
    } catch (err) {
      logger.warn('[ClientMyQuotes] PocketBase fetch error: ' + err.message);
      quotes = [];
    }

    res.json({ success: true, quotes });
  } catch (err) {
    logger.error('[ClientMyQuotes Error] ' + err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Client Accept Quote & Confirm Booking
router.post('/client/accept', async (req, res) => {
  try {
    const { quoteId, clientNotes = '', actorName = 'Client' } = req.body;

    if (!quoteId) {
      return res.status(400).json({ success: false, error: 'quoteId is required.' });
    }

    let quote = null;
    try {
      quote = await pb.collection('quotes').getOne(quoteId, { $autoCancel: false });
    } catch (e) {}

    const updatedNotes = (quote?.notes ? quote.notes + '\n\n' : '') +
      `[Client Accepted on ${new Date().toLocaleString('en-IN')}] Confirmed by ${actorName}. ${clientNotes ? 'Notes: ' + clientNotes : ''}`;

    try {
      await pb.collection('quotes').update(quoteId, {
        status: 'Accepted',
        notes: updatedNotes
      }, { $autoCancel: false });
    } catch (e) { logger.warn(`[ClientQuoteAccept] PB update notice (${quoteId}): ${e.message}`); }

    // Create immediate conversion alert task for operations
    try {
      await pb.collection('operations_tasks').create({
        task_title: `BOOKING CONFIRMED: Quote #${quote?.quote_number || quoteId} Ready for Dispatch 🚚`,
        task_description: `Client confirmed booking for quote ${quote?.quote_number || quoteId} (${quote?.origin || 'Origin'} ➡️ ${quote?.destination || 'Destination'}). Convert to Trip in /quotes-manager now!`,
        department: 'Operations',
        priority: 'High',
        status: 'To Do',
        due_date: new Date().toISOString(),
        related_entity_type: 'quotes',
        related_entity_id: quoteId
      }, { $autoCancel: false });
    } catch (e) { logger.warn(`[ClientQuoteAccept] Ops task notice (${quoteId}): ${e.message}`); }

    logger.info(`[ClientQuoteAccept] Quote ${quoteId} accepted by client ${actorName}`);

    res.json({
      success: true,
      message: 'Booking confirmed successfully! Our operations team has been notified and is assigning your vehicle.',
      quoteId
    });
  } catch (err) {
    logger.error('[ClientQuoteAccept Error] ' + err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/quotes/trip/:tripCode/pdf
 * Generates a branded Freight Rate Quotation PDF for a trip or quote code.
 */
router.get('/trip/:tripCode/pdf', async (req, res) => {
  try {
    const rawCode = decodeURIComponent(String(req.params.tripCode || '').trim());
    const cleanCode = rawCode.replace(/^QT-/i, '');
    let trip = null;
    try {
      const list = await pb.collection('trip_logs').getList(1, 1, {
        filter: `trip_id = "${cleanCode}" || lr_number = "${cleanCode}" || id = "${cleanCode}"`,
        expand: 'client_id',
        $autoCancel: false,
      });
      trip = list?.items?.[0] || null;
    } catch {}

    let quote = null;
    if (!trip) {
      try {
        const qList = await pb.collection('quotes').getList(1, 1, {
          filter: `quote_number = "${rawCode}" || id = "${rawCode}"`,
          $autoCancel: false,
        });
        quote = qList?.items?.[0] || null;
      } catch {}
    }

    const refNo = quote?.quote_number || (trip?.trip_id ? `QT-${trip.trip_id}` : rawCode || 'QT-JBC');
    const clientName = String(quote?.customer_name || trip?.expand?.client_id?.client_name || trip?.client_name || 'Valued Customer')
      .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D\s]+$/gu, '').trim();
    const routeText = quote?.origin && quote?.destination
      ? `${quote.origin} -> ${quote.destination}`
      : (trip?.route || (trip?.origin && trip?.destination ? `${trip.origin} -> ${trip.destination}` : 'Corridor Route'));
    const vehicleText = quote?.truck_size || quote?.container_type || trip?.truck_size || trip?.truck_type || '32 FT Container';
    const freightAmt = Number(quote?.total_price || trip?.revenue || 0);

    const JsPdfCtor = jsPDF?.jsPDF || jsPDF?.default || jsPDF;
    const doc = new JsPdfCtor();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 34, 'F');
    doc.setTextColor(245, 158, 11);
    doc.setFontSize(18);
    doc.text('JAI BHAVANI CARGO & LOGISTICS', 14, 15);
    doc.setTextColor(226, 232, 240);
    doc.setFontSize(9.5);
    doc.text('Official Freight Rate Quotation | 24x7 Control Desk: +91 7794072244 | operations@jaibhavanicargo.com', 14, 24);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.text(`Quotation Ref: ${refNo}`, 14, 46);
    doc.setFontSize(10);
    doc.text(`Client: ${clientName}`, 14, 54);
    doc.text(`Date: ${new Date().toLocaleDateString('en-IN')}`, 150, 46);
    doc.text('Validity: 7 Days', 150, 54);

    autoTable(doc, {
      startY: 64,
      head: [['Particulars', 'Specification / Terms']],
      body: [
        ['Corridor / Route', routeText],
        ['Vehicle Size & Body', vehicleText],
        ['Quoted Freight Rate', `Rs. ${freightAmt.toLocaleString('en-IN')} (+ GST / RCM as applicable)`],
        ['Tracking & Monitoring', '24x7 Live GPS Tracking & Central Control Room'],
        ['Detention Terms', 'Free 12 hrs at loading/unloading; detention applicable thereafter'],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [245, 158, 11] },
      styles: { fontSize: 10, cellPadding: 4 },
    });

    const pdfBuf = Buffer.from(doc.output('arraybuffer'));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=Quote_${refNo.replace(/[^A-Za-z0-9_-]/g, '_')}.pdf`);
    return res.send(pdfBuf);
  } catch (err) {
    logger.error('[TripQuotePDF Error] ' + err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/quotes/public-inquiry
 * Public endpoint for visiting-card QR (/quote) Spot Load Quotes & Fleet Vendorship Applications.
 */
router.post('/public-inquiry', async (req, res) => {
  try {
    const b = req.body || {};
    const inquiryType = b.inquiry_type === 'vendorship' ? 'vendorship' : 'spot_quote';
    const customerName = String(b.customer_name || b.company_name || '').trim();
    const customerPhone = String(b.customer_phone || '').trim();
    if (!customerName || !customerPhone) {
      return res.status(400).json({ success: false, error: 'Name / Company and Phone number are required.' });
    }

    const prefix = inquiryType === 'vendorship' ? 'VND' : 'QT';
    const quoteNumber = String(b.quote_number || `${prefix}-${Date.now().toString().slice(-6)}`).trim();
    const preferredFleet = Array.isArray(b.preferred_fleet) ? b.preferred_fleet.join(', ') : String(b.preferred_fleet || '');
    const metaTag = inquiryType === 'vendorship'
      ? `[VENDORSHIP] Company: ${b.company_name || customerName}${b.gstin ? ` | GSTIN: ${b.gstin}` : ''}${b.monthly_volume ? ` | Volume: ${b.monthly_volume}` : ''}${b.engagement_model ? ` | Model: ${b.engagement_model}` : ''}${preferredFleet ? ` | Fleet: ${preferredFleet}` : ''}`
      : `[SPOT_LOAD]`;

    const payload = {
      quote_number: quoteNumber,
      customer_name: customerName,
      customer_email: String(b.customer_email || '').trim() || 'inquiry@jaibhavanicargo.com',
      customer_phone: customerPhone,
      company_name: String(b.company_name || customerName).trim(),
      origin: String(b.origin || b.primary_corridors || 'Hyderabad').trim(),
      destination: String(b.destination || (inquiryType === 'vendorship' ? 'Pan-India / Contract Lanes' : 'As Discussed')).trim(),
      destination_zone: 'South',
      truck_size: String(b.truck_size || preferredFleet || '32 FT SXL').trim(),
      container_type: '',
      service_type: 'express',
      actual_weight: Number(b.actual_weight || 1000) || 1000,
      length: 32,
      width: 8,
      height: 8.5,
      volumetric_weight: 0.44,
      chargeable_weight: Number(b.actual_weight || 1000) || 1000,
      base_rate_per_kg: 48,
      zone_distance_multiplier: 1,
      fuel_surcharge: 0,
      handling_fees: 0,
      weight_charge: Number(b.total_price || 0) || 0,
      total_price: Number(b.total_price || 0) || 0,
      material_type: String(b.material_type || (inquiryType === 'vendorship' ? `Vendorship (${b.monthly_volume || 'B2B'})` : 'General Cargo')).trim(),
      custom_vehicle_requirement: String(b.custom_vehicle_requirement || (inquiryType === 'vendorship' ? preferredFleet : '')).trim(),
      notes: `${metaTag}${b.notes ? ' ' + String(b.notes).trim() : ''}`.trim(),
      status: 'Draft',
      created_by: 'public_landing_inquiry',
    };

    let created = null;
    try {
      created = await pb.collection('quotes').create(payload, { $autoCancel: false });
    } catch (pbErr) {
      logger.warn(`[PublicInquiry] PB create fallback: ${pbErr.message}`);
      const minimal = {
        quote_number: payload.quote_number,
        customer_name: payload.customer_name,
        customer_email: payload.customer_email,
        customer_phone: payload.customer_phone,
        origin: payload.origin,
        destination: payload.destination,
        truck_size: payload.truck_size,
        total_price: payload.total_price,
        notes: payload.notes,
        status: 'Draft',
      };
      created = await pb.collection('quotes').create(minimal, { $autoCancel: false }).catch((e2) => {
        logger.warn(`[PublicInquiry] PB minimal create failed: ${e2.message}`);
        return null;
      });
    }

    if (!created) {
      try {
        const { DatabaseSync } = await import('node:sqlite');
        const dbPath = global.dbFilePath;
        if (dbPath) {
          const db = new DatabaseSync(dbPath);
          const id = `qt_${Date.now().toString(36)}`;
          const now = new Date().toISOString();
          db.prepare(`INSERT INTO quotes (id, quote_number, customer_name, customer_email, customer_phone, origin, destination, truck_size, actual_weight, total_price, notes, status, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
            .run(id, payload.quote_number, payload.customer_name, payload.customer_email, payload.customer_phone, payload.origin, payload.destination, payload.truck_size, payload.actual_weight, payload.total_price, payload.notes, 'Draft', now, now);
          db.close();
          created = { id, ...payload, created: now, updated: now };
        }
      } catch (sqErr) {
        logger.warn(`[PublicInquiry] SQLite fallback failed: ${sqErr.message}`);
      }
    }

    if (!created) {
      created = { id: `qt_${Date.now()}`, ...payload, created: new Date().toISOString() };
    }

    try {
      await pb.collection('sales_leads').create({
        contact_name: payload.customer_name,
        email: payload.customer_email,
        phone: payload.customer_phone,
        company_name: payload.company_name,
        lead_source: inquiryType === 'vendorship' ? 'Vendorship QR Portal' : 'Landing Page Quote Request',
        status: 'New Lead',
        stage: 'New',
        expected_revenue: payload.total_price,
        notes: `${payload.origin} -> ${payload.destination} | ${payload.truck_size} | #${payload.quote_number}`,
      }, { $autoCancel: false }).catch(() => {});
    } catch (_) {}

    if (global.triggerDebouncedCloudSync) global.triggerDebouncedCloudSync(1000);
    return res.status(201).json({ success: true, quote: created, inquiry_type: inquiryType });
  } catch (err) {
    logger.error('[PublicInquiry Error] ' + err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/quotes/respond
 * Admin response endpoint to update quoted rate, status, and dispatch remarks.
 */
router.post('/respond', async (req, res) => {
  try {
    const { id, total_price, status, notes } = req.body || {};
    if (!id) {
      return res.status(400).json({ success: false, error: 'Quote id is required.' });
    }
    const updateData = {};
    if (total_price !== undefined) updateData.total_price = Number(total_price) || 0;
    if (status) updateData.status = String(status).trim();
    if (notes !== undefined) updateData.notes = String(notes);

    const updated = await pb.collection('quotes').update(id, updateData, { $autoCancel: false });
    if (global.triggerDebouncedCloudSync) global.triggerDebouncedCloudSync(1000);
    return res.json({ success: true, quote: updated });
  } catch (err) {
    logger.error('[QuoteRespond Error] ' + err.message);
    return res.status(400).json({ success: false, error: err.message });
  }
});

const __qFilename = fileURLToPath(import.meta.url);
const __qDirname = path.dirname(__qFilename);
const CORRIDOR_RATES_FILE = path.resolve(__qDirname, '../../../../data/public_corridor_rates.json');
const CORRIDOR_RATES_PB_ID = 'pubcorridorrate';
const CORRIDOR_RATES_NAME = 'PUBLIC_CORRIDOR_RATES_V1';

async function readCorridorRatesList() {
  try {
    let rec = null;
    try {
      rec = await pb.collection('company_settings').getOne(CORRIDOR_RATES_PB_ID, { $autoCancel: false });
    } catch (_) {
      rec = await pb.collection('company_settings')
        .getFirstListItem(`company_name="${CORRIDOR_RATES_NAME}"`, { $autoCancel: false })
        .catch(() => null);
    }
    if (rec && rec.company_docs_json) {
      const parsed = typeof rec.company_docs_json === 'string'
        ? JSON.parse(rec.company_docs_json)
        : rec.company_docs_json;
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (_) {}
  try {
    if (fs.existsSync(CORRIDOR_RATES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CORRIDOR_RATES_FILE, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (_) {}
  return [];
}

async function writeCorridorRatesList(list) {
  const jsonVal = JSON.stringify(list || []);
  try {
    fs.mkdirSync(path.dirname(CORRIDOR_RATES_FILE), { recursive: true });
    fs.writeFileSync(CORRIDOR_RATES_FILE, jsonVal, 'utf8');
  } catch (_) {}
  try {
    try {
      await pb.collection('company_settings').update(CORRIDOR_RATES_PB_ID, {
        company_name: CORRIDOR_RATES_NAME,
        company_docs_json: jsonVal,
      }, { $autoCancel: false });
    } catch (_) {
      const existing = await pb.collection('company_settings')
        .getFirstListItem(`company_name="${CORRIDOR_RATES_NAME}"`, { $autoCancel: false })
        .catch(() => null);
      if (existing) {
        await pb.collection('company_settings').update(existing.id, { company_docs_json: jsonVal }, { $autoCancel: false });
      } else {
        await pb.collection('company_settings').create({
          id: CORRIDOR_RATES_PB_ID,
          company_name: CORRIDOR_RATES_NAME,
          company_docs_json: jsonVal,
        }, { $autoCancel: false });
      }
    }
    if (global.triggerDebouncedCloudSync) global.triggerDebouncedCloudSync(1000);
  } catch (err) {
    logger.warn('[CorridorRates] Settings write warning: ' + err.message);
  }
}

router.get('/public-corridor-rates', async (req, res) => {
  try {
    const corridors = await withTtlCache('public-corridor-rates', 60000, () => readCorridorRatesList());
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    return res.json({ success: true, corridors });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/public-corridor-rates', async (req, res) => {
  try {
    const b = req.body || {};
    const origin = String(b.origin || '').trim();
    const destination = String(b.destination || '').trim();
    if (!origin || !destination) {
      return res.status(400).json({ success: false, error: 'Origin and Destination are required.' });
    }
    const list = await readCorridorRatesList();
    const id = String(b.id || `cr_${Date.now().toString(36)}`);
    const cleanRates = {};
    const keys = ['mxl_32', 'sxl_32', 'c_20_24', 'open_19', 'tyre_10', 'tyre_12'];
    for (const k of keys) {
      const r = b.rates?.[k] || {};
      const priceNum = Number(r.price);
      cleanRates[k] = {
        price: Number.isFinite(priceNum) && priceNum > 0 ? Math.round(priceNum) : 0,
        range_text: String(r.range_text || '').trim(),
      };
    }
    const item = {
      id,
      origin,
      destination,
      distance_km: Math.max(0, Math.round(Number(b.distance_km || 0) || 0)),
      is_featured: b.is_featured !== undefined ? Boolean(b.is_featured) : true,
      rates: cleanRates,
      updated: new Date().toISOString(),
    };
    const idx = list.findIndex((x) => String(x.id) === id);
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
    await writeCorridorRatesList(list);
    invalidateTtlPrefix('public-corridor-rates');
    return res.json({ success: true, corridor: item, corridors: list });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/public-corridor-rates/:id', async (req, res) => {
  try {
    const list = await readCorridorRatesList();
    const next = list.filter((x) => String(x.id) !== String(req.params.id));
    await writeCorridorRatesList(next);
    invalidateTtlPrefix('public-corridor-rates');
    return res.json({ success: true, corridors: next });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
