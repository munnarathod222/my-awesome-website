// Non-destructive live smoke check for Jai Bhavani Cargo
const BASE = process.env.SMOKE_BASE || 'https://www.jaibhavanicargo.com';

const checks = [
  { name: 'Home HTML', path: '/', expect: 200, mustContain: 'index-F7L3R9.js' },
  { name: 'API Health', path: '/api/health', expect: 200 },
  { name: 'Public Track TRIP-383', path: '/api/trips/public-track/TRIP-383', expect: 200, mustContain: 'TRIP-383' },
  { name: 'Driver Nav Docs', path: '/api/driver/nav-docs?truck_number=TS08UJ5428&driver_name=Surjeet%20Singh', expect: 200, mustContain: 'truck_docs' },
  { name: 'Driver PDF.js ESM', path: '/api/driver/pdfjs/pdf.min.mjs', expect: 200 },
  { name: 'Driver PDF.js Worker', path: '/api/driver/pdfjs/pdf.worker.min.mjs', expect: 200 },
  { name: 'Dock Closure Check (Sunday)', path: '/api/calendar/check-dock-closure', method: 'POST', body: { destination: { dateTimeIso: '2027-01-03T10:00:00+05:30' } }, expect: 200 },
  { name: 'Shiprocket Status', path: '/api/pod-courier/status', expect: 200 },
];

let failed = 0;
for (const c of checks) {
  const t0 = Date.now();
  try {
    const res = await fetch(BASE + c.path, {
      method: c.method || 'GET',
      headers: c.body ? { 'Content-Type': 'application/json' } : {},
      body: c.body ? JSON.stringify(c.body) : undefined,
    });
    const text = await res.text();
    const ms = Date.now() - t0;
    const statusOk = res.status === c.expect;
    const bodyOk = !c.mustContain || text.includes(c.mustContain);
    if (statusOk && bodyOk) {
      console.log(`PASS [${res.status}] ${ms}ms  ${c.name}`);
    } else {
      failed++;
      console.error(`FAIL [${res.status}] ${ms}ms  ${c.name} (expected ${c.expect}${c.mustContain ? ', missing ' + c.mustContain : ''})`);
    }
    if (c.path === '/') {
      const h = ['strict-transport-security', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy', 'cache-control'];
      console.log('  Headers:', h.map(k => `${k}=${res.headers.get(k) || 'NONE'}`).join(' | '));
    }
  } catch (err) {
    failed++;
    console.error(`FAIL [ERR] ${c.name}: ${err.message}`);
  }
}

if (failed > 0) {
  console.error(`\n${failed} check(s) FAILED.`);
  process.exit(1);
}
console.log('\nAll smoke checks PASSED!');
