// Read-only dependency crawler for dist/assets/
// Traces every import / src / href / __vite__mapDeps starting from index.html + known fallback files
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const assetsDir = path.join(distDir, 'assets');
const indexHtmlPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexHtmlPath) || !fs.existsSync(assetsDir)) {
  console.error('dist/index.html or dist/assets/ missing');
  process.exit(1);
}

const allAssets = new Set();
function walk(dir, rel = '') {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const r = rel ? `${rel}/${ent.name}` : ent.name;
    if (ent.isDirectory()) walk(full, r);
    else allAssets.add(r);
  }
}
walk(assetsDir);

// Seed roots from index.html + sw.js + known sync_dist_fallbacks protected files
const queue = [];
const active = new Set();

function enqueue(name) {
  const clean = name.replace(/^\.?\//, '').replace(/^assets\//, '').split('?')[0].split('#')[0];
  if (!clean || !allAssets.has(clean) || active.has(clean)) return;
  active.add(clean);
  queue.push(clean);
}

const html = fs.readFileSync(indexHtmlPath, 'utf8');
for (const m of html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)) {
  if (m[1].includes('assets/')) enqueue(m[1]);
}

// Protect all files inside docs/, truck-images/, and any filename named in sync_dist_fallbacks.js
for (const a of allAssets) {
  if (a.startsWith('docs/') || a.startsWith('truck-images/')) enqueue(a);
}
const syncScript = path.resolve(process.cwd(), 'sync_dist_fallbacks.js');
if (fs.existsSync(syncScript)) {
  const sText = fs.readFileSync(syncScript, 'utf8');
  for (const m of sText.matchAll(/[A-Za-z0-9_.\-]+\.(?:js|mjs|css)/g)) {
    enqueue(m[0]);
  }
}

// Protect all files referenced by any JS/HTML/CSS in apps/web/dist
const webDistDir = path.resolve(process.cwd(), 'apps/web/dist');
if (fs.existsSync(webDistDir)) {
  for (const f of ['index.html', 'sw.js', 'manifest.webmanifest']) {
    const fp = path.join(webDistDir, f);
    if (fs.existsSync(fp)) {
      const t = fs.readFileSync(fp, 'utf8');
      for (const m of t.matchAll(/[A-Za-z0-9_.\-]+\.(?:js|mjs|css|png|jpe?g|webp|svg|woff2?|json)/g)) enqueue(m[0]);
    }
  }
}

// Also seed apps/web/dist/assets/ filenames (active minimal bundle set)
const webAssetsDir = path.resolve(process.cwd(), 'apps/web/dist/assets');
if (fs.existsSync(webAssetsDir)) {
  for (const ent of fs.readdirSync(webAssetsDir, { withFileTypes: true })) {
    if (ent.isFile()) enqueue(ent.name);
  }
}

// Regex to find asset references inside JS/CSS files
const refPatterns = [
  /(?:import\s*\(|from\s*)["']([^"']+\.(?:js|mjs|css)(?:\?[^"']*)?)["']/g,
  /["']((?:\.\/|\/?assets\/)?[A-Za-z0-9_.\-/]+\.(?:js|mjs|css|png|jpe?g|webp|svg|woff2?|json)(?:\?[^"']*)?)["']/g,
  /url\(\s*["']?([^"')]+)["']?\s*\)/gi,
];

while (queue.length > 0) {
  const cur = queue.shift();
  if (!/\.(js|mjs|css)$/i.test(cur)) continue;
  const full = path.join(assetsDir, cur);
  const text = fs.readFileSync(full, 'utf8');
  for (const re of refPatterns) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      const ref = m[1];
      if (!ref || ref.startsWith('http') || ref.startsWith('data:')) continue;
      // Normalize relative ../ or ./
      const base = ref.replace(/^assets\//, '').replace(/^\.\//, '');
      if (allAssets.has(base.split('?')[0])) enqueue(base);
      const basename = path.posix.basename(base.split('?')[0]);
      if (allAssets.has(basename)) enqueue(basename);
    }
  }
}

let activeBytes = 0;
let orphanBytes = 0;
const orphans = [];
for (const a of Array.from(allAssets).sort()) {
  const sz = fs.statSync(path.join(assetsDir, a)).size;
  if (active.has(a)) activeBytes += sz;
  else {
    orphanBytes += sz;
    orphans.push({ file: a, bytes: sz });
  }
}

console.log(`Total dist/assets files : ${allAssets.size}`);
console.log(`ACTIVE files            : ${active.size} (${(activeBytes / 1048576).toFixed(2)} MB)`);
console.log(`ORPHANED files          : ${orphans.length} (${(orphanBytes / 1048576).toFixed(2)} MB)`);
console.log('\nLargest 25 ORPHANED files:');
orphans.sort((a, b) => b.bytes - a.bytes).slice(0, 25).forEach((o) => {
  console.log(`  ${(o.bytes / 1048576).toFixed(2).padStart(6)} MB  ${o.file}`);
});

if (process.argv.includes('--json')) {
  const out = path.resolve(process.cwd(), 'scripts/asset-audit-report.json');
  fs.writeFileSync(out, JSON.stringify({ active: Array.from(active).sort(), orphans }, null, 2));
  console.log('\nWrote report to', out);
}
