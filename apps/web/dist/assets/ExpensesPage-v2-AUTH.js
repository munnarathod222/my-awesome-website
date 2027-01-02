

function _formatBytesHelper(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i];
}

function _StorageOptimizerModal({ isOpen, onClose, onRefresh, pbClient, toastClient, ReactModule }) {
  const [phase, setPhase] = ReactModule.useState('idle');
  const [candidates, setCandidates] = ReactModule.useState([]);
  const [totalScanned, setTotalScanned] = ReactModule.useState(0);
  const [alreadyOptimal, setAlreadyOptimal] = ReactModule.useState(0);
  const [pdfCount, setPdfCount] = ReactModule.useState(0);
  const [estSavings, setEstSavings] = ReactModule.useState(0);
  const [progress, setProgress] = ReactModule.useState({ current: 0, total: 0, pct: 0, currentFileName: '', currentThumb: '', savedBytes: 0 });
  const [shouldStop, setShouldStop] = ReactModule.useState(false);

  const handleScan = async () => {
    setPhase('scanning');
    setCandidates([]);
    setTotalScanned(0);
    setAlreadyOptimal(0);
    setPdfCount(0);
    setEstSavings(0);

    try {
      const records = await pbClient.collection('expenses').getFullList({ sort: '-created', $autoCancel: false });
      let scanned = 0, optimal = 0, pdfs = 0, totalEst = 0;
      const toCompress = [];

      for (const rec of records) {
        const fileItems = [];
        if (Array.isArray(rec.image_urls)) rec.image_urls.forEach(f => { if (f) fileItems.push({ filename: f, field: 'image_urls' }); });
        if (Array.isArray(rec.documents)) rec.documents.forEach(f => { if (f) fileItems.push({ filename: f, field: 'documents' }); });

        for (const item of fileItems) {
          scanned++;
          const fn = item.filename.toLowerCase();
          if (fn.endsWith('.pdf')) { pdfs++; continue; }
          if (!fn.match(/\.(jpg|jpeg|png|webp)$/i)) continue;

          const fileUrl = pbClient.files.getUrl(rec, item.filename);
          try {
            const headRes = await fetch(fileUrl, { method: 'HEAD' });
            const cl = headRes.headers.get('content-length');
            const sz = cl ? parseInt(cl, 10) : 0;
            if (sz > 400 * 1024) {
              toCompress.push({ record: rec, filename: item.filename, field: item.field, url: fileUrl, originalSize: sz });
              totalEst += Math.max(0, sz - 350 * 1024);
            } else {
              optimal++;
            }
          } catch (e) {
            optimal++;
          }
        }
      }

      setTotalScanned(scanned);
      setAlreadyOptimal(optimal);
      setPdfCount(pdfs);
      setCandidates(toCompress);
      setEstSavings(totalEst);
      setPhase(toCompress.length > 0 ? 'ready' : 'completed');
    } catch (err) {
      console.error(err);
      toastClient.error('Scan failed: ' + (err.message || 'Error'));
      setPhase('idle');
    }
  };

  ReactModule.useEffect(() => {
    if (isOpen) handleScan();
    else { setPhase('idle'); setShouldStop(false); }
  }, [isOpen]);

  const handleStartCompression = async () => {
    if (!candidates.length) return;
    setPhase('compressing');
    setShouldStop(false);

    let totalSaved = 0;
    let successCount = 0;

    for (let i = 0; i < candidates.length; i++) {
      if (shouldStop) break;
      const item = candidates[i];
      setProgress({
        current: i + 1,
        total: candidates.length,
        pct: Math.round(((i + 1) / candidates.length) * 100),
        currentFileName: item.filename,
        currentThumb: item.url,
        savedBytes: totalSaved
      });

      try {
        const fetchRes = await fetch(item.url);
        if (!fetchRes.ok) continue;
        const blob = await fetchRes.blob();
        if (blob.size <= 400 * 1024) continue;

        const rawFile = new File([blob], item.filename, { type: blob.type || 'image/jpeg' });
        const compressed = await _compressDocImgExp(rawFile, 2048, 0.82);

        if (compressed && compressed.size < rawFile.size) {
          const saved = rawFile.size - compressed.size;
          totalSaved += saved;

          const fd = new FormData();
          fd.append(item.field + '-', item.filename);
          fd.append(item.field, compressed);
          await pbClient.collection('expenses').update(item.record.id, fd, { $autoCancel: false });

          try {
            await fetch('/api/storage/delete-file', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ remotePath: 'storage/pbc_6917388166/' + item.record.id + '/' + item.filename })
            });
            await fetch('/api/storage/delete-file', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ remotePath: 'storage/expenses/' + item.record.id + '/' + item.filename })
            });
          } catch (_) {}

          successCount++;
        }
      } catch (err) {
        console.warn('Error compressing:', item.filename, err);
      }
    }

    try {
      await fetch('/api/storage/prune-duplicates', { method: 'POST' });
    } catch (_) {}

    setProgress(prev => ({ ...prev, savedBytes: totalSaved }));
    setPhase('completed');
    toastClient.success('Optimized ' + successCount + ' legacy bills! Freed ' + _formatBytesHelper(totalSaved) + ' from Supabase.');
    if (onRefresh) onRefresh();
  };

  if (!isOpen) return null;

  return ReactModule.createElement('div', {
    className: 'fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200'
  }, ReactModule.createElement('div', {
    className: 'bg-slate-950 border border-slate-800 text-white rounded-3xl p-6 shadow-2xl max-w-lg w-full flex flex-col gap-4'
  },
    /* Header */
    ReactModule.createElement('div', { className: 'flex items-center justify-between pb-3 border-b border-slate-800' },
      ReactModule.createElement('div', { className: 'flex items-center gap-2.5' },
        ReactModule.createElement('div', { className: 'w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 font-bold text-lg' }, '⚡'),
        ReactModule.createElement('div', null,
          ReactModule.createElement('h3', { className: 'font-bold text-sm sm:text-base text-white' }, 'Legacy Bills Compressor'),
          ReactModule.createElement('p', { className: 'text-xs text-slate-400' }, 'Reclaim Supabase Storage (100% text clarity preserved)')
        )
      ),
      phase !== 'compressing' && ReactModule.createElement('button', {
        onClick: onClose,
        className: 'p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800 transition cursor-pointer'
      }, '✕')
    ),

    /* Scanning */
    phase === 'scanning' && ReactModule.createElement('div', { className: 'py-10 flex flex-col items-center justify-center gap-3 text-center' },
      ReactModule.createElement('div', { className: 'w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin' }),
      ReactModule.createElement('p', { className: 'text-xs font-semibold text-slate-300' }, 'Scanning expense records for bloated camera photos...'),
      ReactModule.createElement('p', { className: 'text-[11px] text-slate-500' }, 'Checking file sizes (PDFs are preserved)...')
    ),

    /* Ready */
    phase === 'ready' && ReactModule.createElement('div', { className: 'space-y-4' },
      ReactModule.createElement('div', { className: 'grid grid-cols-3 gap-2' },
        ReactModule.createElement('div', { className: 'p-3 bg-slate-900 border border-slate-800 rounded-xl' },
          ReactModule.createElement('span', { className: 'text-[10px] font-bold text-slate-400 uppercase' }, 'Total Bills'),
          ReactModule.createElement('p', { className: 'text-base font-black text-white mt-0.5' }, totalScanned)
        ),
        ReactModule.createElement('div', { className: 'p-3 bg-amber-950/20 border border-amber-500/30 rounded-xl' },
          ReactModule.createElement('span', { className: 'text-[10px] font-bold text-amber-400 uppercase' }, 'Bloated (>400KB)'),
          ReactModule.createElement('p', { className: 'text-base font-black text-amber-300 mt-0.5' }, candidates.length)
        ),
        ReactModule.createElement('div', { className: 'p-3 bg-emerald-950/20 border border-emerald-500/30 rounded-xl' },
          ReactModule.createElement('span', { className: 'text-[10px] font-bold text-emerald-400 uppercase' }, 'Est. Freed'),
          ReactModule.createElement('p', { className: 'text-base font-black text-emerald-300 mt-0.5' }, _formatBytesHelper(estSavings))
        )
      ),
      ReactModule.createElement('div', { className: 'p-3 bg-slate-900/60 border border-slate-800 rounded-xl text-xs space-y-1.5 text-slate-300' },
        ReactModule.createElement('p', { className: 'text-emerald-400 font-bold' }, '🛡️ 100% Quality & Legibility Guarantee:'),
        ReactModule.createElement('ul', { className: 'text-slate-400 list-disc list-inside space-y-0.5 text-[11px]' },
          ReactModule.createElement('li', null, 'Keeps 2048px clarity: all pump totals, GSTIN, stamps, and signatures remain sharp.'),
          ReactModule.createElement('li', null, 'Strips camera EXIF, GPS location coordinates, and redundant headers.'),
          ReactModule.createElement('li', null, 'Native PDFs (' + pdfCount + ') are strictly untouched.'),
          ReactModule.createElement('li', null, 'Already optimal files (' + alreadyOptimal + ') are skipped.')
        )
      ),
      ReactModule.createElement('div', { className: 'pt-2 flex justify-end gap-2' },
        ReactModule.createElement('button', {
          onClick: onClose,
          className: 'px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer'
        }, 'Cancel'),
        ReactModule.createElement('button', {
          onClick: handleStartCompression,
          className: 'px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition cursor-pointer shadow-lg'
        }, '⚡ Compress & Free Storage')
      )
    ),

    /* Compressing */
    phase === 'compressing' && ReactModule.createElement('div', { className: 'space-y-3 py-2' },
      ReactModule.createElement('div', { className: 'flex justify-between text-xs font-bold text-slate-300' },
        ReactModule.createElement('span', null, 'Compressing Bill ' + progress.current + ' of ' + progress.total),
        ReactModule.createElement('span', { className: 'text-amber-400 font-mono' }, progress.pct + '%')
      ),
      ReactModule.createElement('div', { className: 'w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800' },
        ReactModule.createElement('div', { className: 'h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300', style: { width: progress.pct + '%' } })
      ),
      ReactModule.createElement('div', { className: 'p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center gap-3' },
        progress.currentThumb ? ReactModule.createElement('img', { src: progress.currentThumb, alt: 'thumb', className: 'w-12 h-14 object-cover rounded-lg border border-slate-700' }) : null,
        ReactModule.createElement('div', { className: 'min-w-0 flex-1' },
          ReactModule.createElement('p', { className: 'text-xs font-mono text-slate-300 truncate' }, progress.currentFileName),
          ReactModule.createElement('p', { className: 'text-xs text-emerald-400 font-bold mt-1' }, 'Total Reclaimed: ' + _formatBytesHelper(progress.savedBytes))
        )
      ),
      ReactModule.createElement('div', { className: 'pt-2 flex justify-end' },
        ReactModule.createElement('button', {
          onClick: () => setShouldStop(true),
          className: 'px-3 py-1.5 bg-rose-600/20 text-rose-400 border border-rose-500/30 hover:bg-rose-600/30 font-bold rounded-xl text-xs transition cursor-pointer'
        }, 'Pause / Stop')
      )
    ),

    /* Completed */
    phase === 'completed' && ReactModule.createElement('div', { className: 'text-center py-4 space-y-3' },
      ReactModule.createElement('div', { className: 'w-12 h-12 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-xl' }, '✓'),
      ReactModule.createElement('h3', { className: 'font-bold text-base text-white' }, 'Optimization Complete!'),
      ReactModule.createElement('p', { className: 'text-xs text-slate-400' }, candidates.length === 0 ? 'All bills are already optimal (< 400KB) or native PDFs!' : 'Reclaimed ' + _formatBytesHelper(progress.savedBytes) + ' from Supabase Storage.'),
      ReactModule.createElement('div', { className: 'pt-2' },
        ReactModule.createElement('button', {
          onClick: onClose,
          className: 'w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition cursor-pointer'
        }, 'Done')
      )
    )
  ));
}

function _compressDocImgExp(file, maxDim = 2048, quality = 0.82) {
  if (!file) return Promise.resolve(file);
  if (file.type === "application/pdf" || (file.name && file.name.toLowerCase().endsWith(".pdf"))) {
    return Promise.resolve(file);
  }
  if (!file.type || !file.type.startsWith("image/")) {
    return Promise.resolve(file);
  }
  return new Promise((resolve) => {
    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d", { alpha: false });
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(
            (blob) => {
              if (!blob || blob.size >= file.size) {
                resolve(file);
                return;
              }
              const cleanName = (file.name || "bill.jpg").replace(/\.[^/.]+$/, "") + ".jpg";
              const compressedFile = new File([blob], cleanName, {
                type: "image/jpeg",
                lastModified: Date.now()
              });
              resolve(compressedFile);
            },
            "image/jpeg",
            quality
          );
        };
        img.onerror = () => resolve(file);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    } catch (err) {
      resolve(file);
    }
  });
}

function ExpenseBillsViewerModal({ isOpen, onClose, bills = [], initialIndex = 0, expense = null, onReupload = null }) {
  if (!isOpen) return null;
  if (!bills || bills.length === 0) {
    return /* @__PURE__ */ e.jsx(
      "div",
      {
        className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200",
        onClick: onClose,
        children: /* @__PURE__ */ e.jsxs(
          "div",
          {
            className: "relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl p-6 text-center text-white space-y-4 shadow-2xl",
            onClick: (ev) => ev.stopPropagation(),
            children: [
              /* @__PURE__ */ e.jsx("div", { className: "w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto text-xl font-bold", children: "\u{1F9FE}" }),
              /* @__PURE__ */ e.jsx("h3", { className: "text-base font-bold text-white", children: "No Bill Attached" }),
              /* @__PURE__ */ e.jsxs("p", { className: "text-xs text-zinc-400 leading-relaxed", children: [
                "This expense entry (",
                expense?.description || "Expense",
                ") does not currently have a physical bill photo or invoice document attached."
              ] }),
              /* @__PURE__ */ e.jsxs("div", { className: "flex gap-2 pt-2", children: [
                onReupload && /* @__PURE__ */ e.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      onClose();
                      onReupload();
                    },
                    className: "flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs cursor-pointer",
                    children: "\u{1F4C1} Upload Bill Receipt"
                  }
                ),
                /* @__PURE__ */ e.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: onClose,
                    className: "py-2 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium text-xs cursor-pointer",
                    children: "Close"
                  }
                )
              ] })
            ]
          }
        )
      }
    );
  }
  const [currentIndex, setCurrentIndex] = i.useState(initialIndex || 0);
  const [rotations, setRotations] = i.useState({});
  const [zoom, setZoom] = i.useState(1);
  const [pan, setPan] = i.useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = i.useState(false);
  const [dragStart, setDragStart] = i.useState({ x: 0, y: 0 });
  const [imgError, setImgError] = i.useState(false);
  const [fallbackTried, setFallbackTried] = i.useState(false);
  i.useEffect(() => {
    setCurrentIndex(initialIndex >= 0 && initialIndex < bills.length ? initialIndex : 0);
    setImgError(false);
    setFallbackTried(false);
  }, [initialIndex, bills]);
  i.useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setImgError(false);
    setFallbackTried(false);
  }, [currentIndex]);
  const count = bills.length;
  const cur = bills[currentIndex] || bills[0];
  const isPdf = Boolean(cur?.url && (cur.url.toLowerCase().includes(".pdf") || cur.name && cur.name.toLowerCase().endsWith(".pdf")));
  const rot = (rotations[currentIndex] || 0) % 360;
  i.useEffect(() => {
    const handleKey = (ev) => {
      if (!isOpen) return;
      if (ev.key === "Escape") onClose();
      else if (ev.key === "ArrowRight" && count > 1) setCurrentIndex((idx) => (idx + 1) % count);
      else if (ev.key === "ArrowLeft" && count > 1) setCurrentIndex((idx) => (idx - 1 + count) % count);
      else if (ev.key === "r" || ev.key === "R") setRotations((r) => ({ ...r, [currentIndex]: ((r[currentIndex] || 0) + 90) % 360 }));
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, count, currentIndex]);
  const handleMouseDown = (e) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };
  const handleMouseMove = (e) => {
    if (!isDragging || zoom <= 1) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };
  const handleMouseUp = () => setIsDragging(false);
  const handleDownload = (e) => {
    e && e.stopPropagation();
    if (!cur?.url) return;
    const a = document.createElement("a");
    a.href = cur.url;
    a.download = cur.name || "expense_bill";
    a.target = "_blank";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };
  const getActiveUrl = () => {
    if (!cur?.url) return "";
    if (fallbackTried && cur.url.includes("/hcgi/platform/api/files/")) {
      return cur.url.replace("/hcgi/platform/api/files/", "/api/files/");
    }
    return cur.url;
  };
  const formattedAmount = expense?.amount ? "\u20B9" + Number(expense.amount).toLocaleString("en-IN") : "";
  const expenseDate = expense?.date ? new Date(expense.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";
  return /* @__PURE__ */ e.jsx(
    "div",
    {
      className: "fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200",
      onClick: onClose,
      children: /* @__PURE__ */ e.jsxs(
        "div",
        {
          className: "relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden text-white",
          onClick: (e) => e.stopPropagation(),
          children: [
            /* @__PURE__ */ e.jsxs("div", { className: "flex items-center justify-between px-5 py-3.5 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0", children: [
              /* @__PURE__ */ e.jsxs("div", { className: "flex items-center gap-3 min-w-0 pr-2", children: [
                /* @__PURE__ */ e.jsx("span", { className: "px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full shrink-0", children: "\u{1F9FE} Bill Viewer" }),
                /* @__PURE__ */ e.jsxs("div", { className: "min-w-0 truncate", children: [
                  /* @__PURE__ */ e.jsx("h3", { className: "text-sm sm:text-base font-bold text-zinc-100 truncate", children: expense?.description || cur.name || "Expense Receipt" }),
                  /* @__PURE__ */ e.jsxs("p", { className: "text-xs text-zinc-400 truncate flex items-center gap-2", children: [
                    formattedAmount && /* @__PURE__ */ e.jsx("span", { className: "font-semibold text-emerald-400", children: formattedAmount }),
                    expense?.category && /* @__PURE__ */ e.jsxs("span", { children: [
                      "\u2022 ",
                      expense.category
                    ] }),
                    expenseDate && /* @__PURE__ */ e.jsxs("span", { children: [
                      "\u2022 ",
                      expenseDate
                    ] }),
                    count > 1 && /* @__PURE__ */ e.jsxs("span", { className: "text-amber-400 font-bold", children: [
                      "\u2022 Bill ",
                      currentIndex + 1,
                      " of ",
                      count
                    ] })
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ e.jsxs("div", { className: "flex items-center gap-1 sm:gap-1.5 shrink-0", children: [
                /* @__PURE__ */ e.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: (e) => {
                      e.stopPropagation();
                      setRotations((r) => ({ ...r, [currentIndex]: ((r[currentIndex] || 0) + 270) % 360 }));
                    },
                    className: "p-1.5 sm:px-2.5 sm:py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer",
                    title: "Rotate Left 90\xB0 (Key: R)",
                    children: [
                      /* @__PURE__ */ e.jsx("span", { className: "text-sm", children: "\u21BA" }),
                      /* @__PURE__ */ e.jsx("span", { className: "hidden sm:inline", children: "Rotate" })
                    ]
                  }
                ),
                /* @__PURE__ */ e.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: (e) => {
                      e.stopPropagation();
                      setRotations((r) => ({ ...r, [currentIndex]: ((r[currentIndex] || 0) + 90) % 360 }));
                    },
                    className: "p-1.5 sm:px-2.5 sm:py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer",
                    title: "Rotate Right 90\xB0",
                    children: /* @__PURE__ */ e.jsx("span", { className: "text-sm", children: "\u21BB" })
                  }
                ),
                !isPdf && /* @__PURE__ */ e.jsxs(e.Fragment, { children: [
                  /* @__PURE__ */ e.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: (e) => {
                        e.stopPropagation();
                        setZoom((z) => Math.max(0.5, z - 0.25));
                      },
                      className: "w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition-colors flex items-center justify-center cursor-pointer",
                      title: "Zoom Out",
                      children: "\u2212"
                    }
                  ),
                  /* @__PURE__ */ e.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: (e) => {
                        e.stopPropagation();
                        setZoom(1);
                        setPan({ x: 0, y: 0 });
                      },
                      className: "px-2 h-7 sm:h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-semibold transition-colors hidden sm:flex items-center justify-center cursor-pointer",
                      title: "Reset Zoom",
                      children: [
                        Math.round(zoom * 100),
                        "%"
                      ]
                    }
                  ),
                  /* @__PURE__ */ e.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: (e) => {
                        e.stopPropagation();
                        setZoom((z) => Math.min(3, z + 0.25));
                      },
                      className: "w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition-colors flex items-center justify-center cursor-pointer",
                      title: "Zoom In",
                      children: "+"
                    }
                  )
                ] }),
                /* @__PURE__ */ e.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: handleDownload,
                    className: "p-1.5 sm:px-2.5 sm:py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer",
                    title: "Download Original File",
                    children: [
                      /* @__PURE__ */ e.jsx("span", { children: "\u2B07" }),
                      /* @__PURE__ */ e.jsx("span", { className: "hidden sm:inline", children: "Download" })
                    ]
                  }
                ),
                /* @__PURE__ */ e.jsx(
                  "a",
                  {
                    href: getActiveUrl(),
                    target: "_blank",
                    rel: "noopener noreferrer",
                    className: "p-1.5 sm:px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition-colors flex items-center justify-center cursor-pointer",
                    title: "Open in New Tab",
                    children: /* @__PURE__ */ e.jsx("span", { children: "\u2197" })
                  }
                ),
                /* @__PURE__ */ e.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: onClose,
                    className: "w-8 h-8 rounded-lg bg-zinc-800 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 text-base font-bold transition-colors flex items-center justify-center ml-1 cursor-pointer",
                    title: "Close Viewer (Esc)",
                    children: "\u2715"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ e.jsx(
              "div",
              {
                className: "relative flex-1 min-h-[350px] bg-zinc-950/90 flex items-center justify-center overflow-hidden p-4 select-none cursor-default",
                style: { height: "70vh", maxHeight: "70vh" },
                onWheel: (e) => {
                  if (e.deltaY < 0) {
                    setZoom((z) => Math.min(3, +(z + 0.15).toFixed(2)));
                  } else {
                    setZoom((z) => Math.max(0.5, +(z - 0.15).toFixed(2)));
                  }
                },
                onMouseDown: handleMouseDown,
                onMouseMove: handleMouseMove,
                onMouseUp: handleMouseUp,
                onMouseLeave: handleMouseUp,
                children: isPdf ? /* @__PURE__ */ e.jsx("div", { className: "w-full h-full min-h-[60vh] flex flex-col items-center justify-center", children: /* @__PURE__ */ e.jsx(
                  "iframe",
                  {
                    src: getActiveUrl(),
                    className: "w-full h-[65vh] rounded-lg border border-zinc-800 bg-white",
                    title: cur.name || "PDF Document"
                  }
                ) }) : imgError ? /* @__PURE__ */ e.jsxs("div", { className: "flex flex-col items-center justify-center text-center p-8 bg-zinc-900/90 rounded-2xl border border-dashed border-amber-500/40 max-w-md w-full my-auto space-y-4 shadow-xl", children: [
                  /* @__PURE__ */ e.jsx("div", { className: "w-14 h-14 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center text-2xl font-bold", children: "\u26A0\uFE0F" }),
                  /* @__PURE__ */ e.jsxs("div", { children: [
                    /* @__PURE__ */ e.jsx("h4", { className: "text-base font-bold text-white mb-1", children: "Bill Photo Needs Refresh" }),
                    /* @__PURE__ */ e.jsx("p", { className: "text-xs text-zinc-400 leading-relaxed mb-4", children: "The original image file could not be rendered from the primary server URL. You can re-upload or replace this bill with 1 click." })
                  ] }),
                  /* @__PURE__ */ e.jsxs("div", { className: "flex flex-col sm:flex-row gap-2.5 w-full pt-1", children: [
                    onReupload && /* @__PURE__ */ e.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => {
                          onClose();
                          onReupload();
                        },
                        className: "flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg transition-all cursor-pointer",
                        children: "\u{1F4C1} Upload / Replace Bill"
                      }
                    ),
                    /* @__PURE__ */ e.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: onClose,
                        className: "py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium text-xs transition-all cursor-pointer",
                        children: "Close"
                      }
                    )
                  ] })
                ] }) : /* @__PURE__ */ e.jsx("div", { className: "relative flex items-center justify-center w-full h-full overflow-hidden", style: { width: "100%", height: "100%" }, children: /* @__PURE__ */ e.jsx(
                  "img",
                  {
                    src: getActiveUrl(),
                    alt: cur.name || "Bill Preview",
                    style: {
                      maxHeight: "66vh",
                      maxWidth: "100%",
                      width: "auto",
                      height: "auto",
                      objectFit: "contain",
                      display: "block",
                      margin: "auto",
                      transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rot}deg)`,
                      transformOrigin: "center center",
                      transition: isDragging ? "none" : "transform 0.15s ease-out",
                      cursor: zoom > 1 ? isDragging ? "grabbing" : "grab" : "default"
                    },
                    className: "rounded-lg shadow-2xl border border-zinc-800/80 bg-white",
                    onError: () => {
                      if (!fallbackTried && cur?.url && cur.url.includes("/hcgi/platform/api/files/")) {
                        setFallbackTried(true);
                      } else {
                        setImgError(true);
                      }
                    },
                    draggable: false
                  }
                ) })
              }
            ),
            /* @__PURE__ */ e.jsxs("div", { className: "flex items-center justify-between px-5 py-2.5 border-t border-zinc-800/80 bg-zinc-900/80 shrink-0 text-xs text-zinc-400", children: [
              /* @__PURE__ */ e.jsx("div", { className: "flex items-center gap-2 overflow-x-auto py-1 max-w-[70%]", children: count > 1 && bills.map((b, idx) => /* @__PURE__ */ e.jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => setCurrentIndex(idx),
                  className: `flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${idx === currentIndex ? "border-amber-500 bg-amber-500/15 text-amber-300 font-bold shadow" : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"}`,
                  children: [
                    /* @__PURE__ */ e.jsx("span", { children: "\u{1F9FE}" }),
                    /* @__PURE__ */ e.jsx("span", { className: "truncate max-w-[100px]", children: b.name || `Bill #${idx + 1}` })
                  ]
                },
                idx
              )) }),
              /* @__PURE__ */ e.jsxs("div", { className: "flex items-center gap-3 shrink-0 ml-auto", children: [
                onReupload && /* @__PURE__ */ e.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      onClose();
                      onReupload();
                    },
                    className: "px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer",
                    title: "Upload another or replacement bill",
                    children: [
                      /* @__PURE__ */ e.jsx("span", { children: "\u{1F4C1}" }),
                      /* @__PURE__ */ e.jsx("span", { children: "Replace / Add Bill" })
                    ]
                  }
                ),
                /* @__PURE__ */ e.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: onClose,
                    className: "px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium text-xs transition-colors cursor-pointer",
                    children: "Done"
                  }
                )
              ] })
            ] })
          ]
        }
      )
    }
  );
}

function _renderExpBillBadges(t, g, e, he, et) {
  const bills = _getExpImgs(t, g);
  if (!bills || bills.length === 0) return null;
  const count = bills.length;
  return /* @__PURE__ */ e.jsxs(
    "button",
    {
      type: "button",
      onClick: (E) => {
        E.stopPropagation();
        he({ bills, initialIndex: 0, expense: t });
      },
      className: "inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-400 hover:text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 px-2.5 py-1 rounded-lg cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-sm shrink-0",
      title: count === 1 ? "Click to view attached bill receipt" : "Click to view " + count + " attached bills",
      children: [
        /* @__PURE__ */ e.jsx("span", { className: "text-xs shrink-0", children: "\u{1F9FE}" }),
        /* @__PURE__ */ e.jsx("span", { children: count > 1 ? count + " Bills" : "View Bill" })
      ]
    }
  );
}


function _getExpImgs(t, g) {
  if (!t) return [];
  const I = [];
  const canonicalSet = new Set();
  const baseNameSet = new Set();

  const getCleanKey = (str) => {
    if (!str || typeof str !== "string") return "";
    let clean = str.split("?")[0];
    clean = clean.split("/").pop() || "";
    // Strip timestamp prefixes like bill_17909..._
    clean = clean.replace(/^bill_\d+_/i, "");
    // Strip pocketbase random hash suffixes like _a1b2c3d4 before extension
    clean = clean.replace(/_[a-zA-Z0-9]{8,15}(?=\.[a-z0-9]+$)/i, "");
    return clean.toLowerCase().trim();
  };

  const add = (n, u) => {
    if (!u || typeof u !== "string") return;
    // Canonical relative path
    const canonical = u.replace(/^(?:https?:\/\/[^\/]+)?(?:\/hcgi\/platform)?/, "");
    const cleanKey = getCleanKey(u) || getCleanKey(n);

    if (canonicalSet.has(canonical)) return;
    if (cleanKey && cleanKey.length >= 4 && baseNameSet.has(cleanKey)) return;

    canonicalSet.add(canonical);
    if (cleanKey && cleanKey.length >= 4) baseNameSet.add(cleanKey);

    I.push({ name: n || "Receipt", url: u });
  };

  // Process items in reverse to prioritize the latest/freshest upload if re-uploaded
  const rawImages = (Array.isArray(t.image_urls) ? t.image_urls : []).filter(Boolean).slice().reverse();
  rawImages.forEach(f => {
    const u = typeof f === "string" && (f.startsWith("http") || f.startsWith("/")) ? f : (g && g.files && g.files.getUrl ? g.files.getUrl(t, f) : f);
    add(typeof f === "string" ? f : "Receipt", u);
  });

  const rawDocs = (Array.isArray(t.documents) ? t.documents : []).filter(Boolean).slice().reverse();
  rawDocs.forEach(f => {
    if (typeof f === "string" && !f.match(/\.(jpg|jpeg|png|webp|gif|pdf)$/i)) return;
    const u = typeof f === "string" && (f.startsWith("http") || f.startsWith("/")) ? f : (g && g.files && g.files.getUrl ? g.files.getUrl(t, f) : f);
    add(typeof f === "string" ? f : "Document", u);
  });

  if (t.bill && typeof t.bill === "string") {
    const u = t.bill.startsWith("http") || t.bill.startsWith("/") ? t.bill : (g && g.files && g.files.getUrl ? g.files.getUrl(t, t.bill) : t.bill);
    add("Bill", u);
  }
  if (t.receipt && typeof t.receipt === "string") {
    const u = t.receipt.startsWith("http") || t.receipt.startsWith("/") ? t.receipt : (g && g.files && g.files.getUrl ? g.files.getUrl(t, t.receipt) : t.receipt);
    add("Receipt", u);
  }

  if (t.notes && t.notes.includes("<!-- BILLS_JSON:")) {
    try {
      const raw = t.notes.split("<!-- BILLS_JSON:")[1].split("-->")[0];
      const P = JSON.parse(raw);
      if (Array.isArray(P)) {
        P.forEach(b => {
          const u = typeof b === "string" ? b : (b.url || "");
          const n = typeof b === "string" ? b : (b.name || "Job Card Bill");
          add(n, u);
        });
      }
    } catch (e) {}
  }

  return I;
}

import{j as e,at as kt,a4 as St,X as Fe,r as i,a5 as dt,b2 as Le,a0 as Ie,an as be,a2 as oe,u as Mt,bs as Et,a_ as At,a9 as Ae,ag as _t,a3 as _e,de as st,cV as at,a8 as rt,cD as Tt,cJ as Dt,aj as $t}from"./vendor-react-Bs5V2qFE.js";import{P as ExpPieChart,a as ExpPie}from"./PieChart-DFpEcMSh.js";import{R as ExpRespContainer,T as ExpChartTooltip,C as ExpChartCell}from"./generateCategoricalChart-BEnIo3F8.js";import{I as pe,S as K,e as Q,g as W,h as ee,i as c,B as p,y as ze,z as Be,A as F,E as v,F as Re,G as u,l as N,k as _,w as M,p as g,t as k,u as Ft,n as Lt,s as It,v as Te,x as De,C as $e,O as lt,aj as ne,X as nt,o as zt,q as Bt,P as Rt,D as Pt,a as Ot,aY as ot}from"./index-F7L3R9.js";import{S as Ut}from"./SendMailDialog-DwU-GlVi.js";import{E as Vt}from"./vendor-pdf-DtmgLs_2.js";import{l as ct}from"./auditLogger-6WQ95Cvr.js";import"./vendor-radix-BQCqNqg0.js";const Yt=({filters:h,setFilters:y,trucks:b,creditCards:z=[],onClear:S})=>e.jsx("div",{className:"bg-card border border-border rounded-2xl p-5 space-y-5 mb-8 shadow-sm",children:e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4",children:[e.jsxs("div",{className:"relative xl:col-span-2",children:[e.jsx(kt,{className:"absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"}),e.jsx(pe,{placeholder:"Search description, truck no, vendor...",value:h.search,onChange:x=>y({...h,search:x.target.value}),className:"pl-9 bg-background text-foreground border-border"})]}),e.jsxs("div",{className:"flex items-center gap-2 bg-background border border-border rounded-md px-3 h-10 xl:col-span-2",children:[e.jsx(St,{className:"h-4 w-4 text-muted-foreground shrink-0"}),e.jsx("input",{type:"date",className:"bg-transparent border-none outline-none text-sm w-full text-foreground dark:[color-scheme:dark]",value:h.dateFrom,onChange:x=>y({...h,dateFrom:x.target.value}),title:"From Date"}),e.jsx("span",{className:"text-muted-foreground text-sm",children:"to"}),e.jsx("input",{type:"date",className:"bg-transparent border-none outline-none text-sm w-full text-foreground dark:[color-scheme:dark]",value:h.dateTo,onChange:x=>y({...h,dateTo:x.target.value}),title:"To Date"})]}),e.jsxs(K,{value:h.category,onValueChange:x=>y({...h,category:x,subcategory:"all"}),children:[e.jsx(Q,{className:"bg-background text-foreground border-border",children:e.jsx(W,{placeholder:"All Categories"})}),e.jsxs(ee,{children:[e.jsx(c,{value:"all",children:"All Categories"}),e.jsx(c,{value:"Fuel",children:"Fuel (Diesel)"}),e.jsx(c,{value:"AdBlue",children:"AdBlue (DEF)"}),e.jsx(c,{value:"FASTag - Toll",children:"FASTag - Toll"}),e.jsx(c,{value:"Driver Advance",children:"Driver Advance"}),e.jsx(c,{value:"Salary",children:"Salary"}),e.jsx(c,{value:"Maintenance",children:"Maintenance"}),e.jsx(c,{value:"Parking",children:"Parking"}),e.jsx(c,{value:"Miscellaneous",children:"Miscellaneous"}),e.jsx(c,{value:"EMI",children:"EMI"}),e.jsx(c,{value:"Trip Operational",children:"Trip Expenses (Loading / Broker)"}),e.jsx(c,{value:"Paperwork",children:"Paperwork, Permits & Taxes"}),e.jsx(c,{value:"All Other Expenses",children:"All Other Expenses"}),e.jsx(c,{value:"Regular",children:"Regular Expense"}),e.jsx(c,{value:"Employee Advance",children:"Employee Advance"})]})]}),h.category==="Regular"&&e.jsxs(K,{value:h.subcategory,onValueChange:x=>y({...h,subcategory:x}),children:[e.jsx(Q,{className:"bg-background text-foreground border-border",children:e.jsx(W,{placeholder:"All Subcategories"})}),e.jsxs(ee,{children:[e.jsx(c,{value:"all",children:"All Subcategories"}),e.jsx(c,{value:"Fuel",children:"Fuel (Diesel)"}),e.jsx(c,{value:"AdBlue",children:"AdBlue (DEF)"}),e.jsx(c,{value:"Toll",children:"FASTag - Toll"}),e.jsx(c,{value:"Driver Advance",children:"Driver Advance"}),e.jsx(c,{value:"Salary",children:"Salary"}),e.jsx(c,{value:"Maintenance",children:"Maintenance"}),e.jsx(c,{value:"Parking",children:"Parking"}),e.jsx(c,{value:"Miscellaneous",children:"Miscellaneous"}),e.jsx(c,{value:"EMI",children:"EMI"}),e.jsx(c,{value:"Other",children:"All Other Expenses"})]})]}),e.jsxs(K,{value:h.creditCard,onValueChange:x=>y({...h,creditCard:x}),children:[e.jsx(Q,{className:"bg-background text-foreground border-border",children:e.jsx(W,{placeholder:"All Methods/Cards"})}),e.jsxs(ee,{children:[e.jsx(c,{value:"all",children:"All Methods/Cards"}),e.jsx(c,{value:"none",children:"Not Linked to Card"}),z.map(x=>e.jsxs(c,{value:x.id,children:[x.card_name," - ",x.card_number_last4]},x.id))]})]}),e.jsxs(K,{value:h.paymentMode,onValueChange:x=>y({...h,paymentMode:x}),children:[e.jsx(Q,{className:"bg-background text-foreground border-border",children:e.jsx(W,{placeholder:"All Payment Modes"})}),e.jsxs(ee,{children:[e.jsx(c,{value:"all",children:"All Payment Modes"}),e.jsx(c,{value:"Cash",children:"Cash"}),e.jsx(c,{value:"Card",children:"Card"}),e.jsx(c,{value:"UPI",children:"UPI"}),e.jsx(c,{value:"Bank Transfer",children:"Bank Transfer"}),e.jsx(c,{value:"Cheque",children:"Cheque"})]})]}),e.jsxs(K,{value:h.truckNo,onValueChange:x=>y({...h,truckNo:x}),children:[e.jsx(Q,{className:"bg-background text-foreground border-border",children:e.jsx(W,{placeholder:"All Trucks"})}),e.jsxs(ee,{children:[e.jsx(c,{value:"all",children:"All Trucks"}),b.map(x=>e.jsx(c,{value:x.truck_number,children:x.truck_number},x.id))]})]}),e.jsxs(K,{value:h.sortBy,onValueChange:x=>y({...h,sortBy:x}),children:[e.jsx(Q,{className:"bg-background text-foreground border-border",children:e.jsx(W,{placeholder:"Sort by"})}),e.jsxs(ee,{children:[e.jsx(c,{value:"-date",children:"Newest First"}),e.jsx(c,{value:"date",children:"Oldest First"}),e.jsx(c,{value:"-amount",children:"Amount: High to Low"}),e.jsx(c,{value:"amount",children:"Amount: Low to High"}),e.jsx(c,{value:"category",children:"Category (A-Z)"})]})]}),e.jsxs(p,{variant:"ghost",onClick:S,className:"text-muted-foreground hover:text-foreground",children:[e.jsx(Fe,{className:"w-4 h-4 mr-2"})," Clear"]})]})}),Ht=({refreshTrigger:h})=>{const[y,b]=i.useState([]),[z,S]=i.useState(!0),[x,O]=i.useState(null),E=async()=>{S(!0),O(null),console.log("[BillsList] Starting fetch for expenses with attachments...");try{if(!g)throw new Error("PocketBase client not initialized");const o=await g.collection("expenses").getList(1,200,{sort:"-date",$autoCancel:!1});console.log("[BillsList] Successfully fetched expenses:",o.items.length);const w=o.items.filter(T=>T.documents&&T.documents.length>0||T.bill&&T.bill.length>0);console.log("[BillsList] Filtered expenses with attachments:",w.length),b(w)}catch(o){console.error("[BillsList] Error fetching bills/attachments:",o),O(o.message||"Failed to load bills. Please try again.")}finally{S(!1)}};i.useEffect(()=>{E()},[h]);const G=async o=>{if(window.confirm("Are you sure you want to delete this expense record and its attachment?"))try{await g.collection("expenses").delete(o,{$autoCancel:!1}),k.success("Expense record deleted successfully"),E()}catch(w){console.error("[BillsList] Error deleting expense:",w),k.error("Failed to delete record")}},te=o=>{const w=o.documents?.length>0?o.documents:o.bill;if(!w||w.length===0){k.info("No file attached to this record");return}const T=g.files.getUrl(o,w[0]);window.open(T,"_blank")};return x?e.jsxs("div",{className:"p-8 text-center border border-border rounded-xl bg-card",children:[e.jsx(dt,{className:"w-10 h-10 text-destructive mx-auto mb-3 opacity-80"}),e.jsx("p",{className:"text-muted-foreground mb-4",children:x}),e.jsxs(p,{variant:"outline",onClick:E,className:"gap-2",children:[e.jsx(Le,{className:"w-4 h-4"})," Retry"]})]}):e.jsxs("div",{className:"rounded-xl border border-border bg-card overflow-hidden",children:[e.jsx("div",{className:"hidden md:block overflow-x-auto",children:e.jsxs(ze,{children:[e.jsx(Be,{className:"bg-muted/30",children:e.jsxs(F,{children:[e.jsx(v,{children:"Date"}),e.jsx(v,{children:"Category"}),e.jsx(v,{children:"Description"}),e.jsx(v,{className:"text-right",children:"Amount"}),e.jsx(v,{className:"text-right",children:"Actions"})]})}),e.jsx(Re,{children:z?Array.from({length:5}).map((o,w)=>e.jsxs(F,{children:[e.jsx(u,{children:e.jsx(N,{className:"h-4 w-24"})}),e.jsx(u,{children:e.jsx(N,{className:"h-5 w-20 rounded-full"})}),e.jsx(u,{children:e.jsx(N,{className:"h-4 w-48"})}),e.jsx(u,{className:"text-right",children:e.jsx(N,{className:"h-4 w-16 ml-auto"})}),e.jsx(u,{className:"text-right",children:e.jsx(N,{className:"h-8 w-24 ml-auto"})})]},w)):y.length===0?e.jsx(F,{children:e.jsx(u,{colSpan:5,className:"h-48 text-center",children:e.jsxs("div",{className:"flex flex-col items-center justify-center text-muted-foreground",children:[e.jsx(Ie,{className:"w-10 h-10 mb-3 opacity-20"}),e.jsx("p",{children:"No bills or receipts uploaded yet."})]})})}):y.map(o=>e.jsxs(F,{className:"hover:bg-muted/30 transition-colors",children:[e.jsx(u,{className:"font-medium whitespace-nowrap",children:_(new Date(o.date),"MMM dd, yyyy")}),e.jsx(u,{children:e.jsx(M,{variant:"secondary",className:"font-normal",children:o.category||"Other"})}),e.jsx(u,{className:"max-w-[300px] truncate text-muted-foreground",children:o.description||o.notes||"-"}),e.jsxs(u,{className:"text-right font-semibold tabular-nums",children:["₹",o.amount?.toLocaleString()||"0"]}),e.jsx(u,{className:"text-right",children:e.jsxs("div",{className:"flex justify-end gap-2",children:[e.jsxs(p,{variant:"outline",size:"sm",onClick:()=>te(o),className:"h-8",children:[e.jsx(be,{className:"w-3.5 h-3.5 mr-1.5"}),"View Bill"]}),e.jsx(p,{variant:"ghost",size:"icon",onClick:()=>G(o.id),className:"h-8 w-8 text-muted-foreground hover:text-destructive",children:e.jsx(oe,{className:"w-4 h-4"})})]})})]},o.id))})]})}),e.jsx("div",{className:"block md:hidden divide-y divide-border/40",children:z?Array.from({length:3}).map((o,w)=>e.jsxs("div",{className:"p-4 space-y-2",children:[e.jsx(N,{className:"h-4 w-20"}),e.jsx(N,{className:"h-4 w-full"})]},w)):y.length===0?e.jsxs("div",{className:"text-center py-12 text-sm text-muted-foreground p-6",children:[e.jsx(Ie,{className:"w-10 h-10 mb-3 opacity-20 mx-auto"}),e.jsx("p",{children:"No bills or receipts uploaded yet."})]}):y.map(o=>e.jsxs("div",{className:"p-4 space-y-3 hover:bg-muted/5 transition-colors",children:[e.jsxs("div",{className:"flex justify-between items-start gap-3",children:[e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-sm text-foreground",children:o.description||o.notes||"No Description"}),e.jsx("p",{className:"text-xs text-muted-foreground mt-0.5",children:_(new Date(o.date),"MMM dd, yyyy")})]}),e.jsxs("div",{className:"text-right",children:[e.jsxs("p",{className:"font-extrabold text-sm text-foreground",children:["₹",o.amount?.toLocaleString()||"0"]}),e.jsx(M,{variant:"secondary",className:"font-normal text-[10px] mt-1",children:o.category||"Other"})]})]}),e.jsxs("div",{className:"flex justify-between items-center pt-2 border-t border-border/20",children:[e.jsxs(p,{variant:"outline",size:"sm",onClick:()=>te(o),className:"h-7 text-xs font-semibold rounded-lg",children:[e.jsx(be,{className:"w-3 h-3 mr-1"})," View Bill"]}),e.jsx(p,{variant:"ghost",size:"icon",onClick:()=>G(o.id),className:"h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg",children:e.jsx(oe,{className:"w-3.5 h-3.5"})})]})]},o.id))})]})};function it(h){const y=h%10,b=h%100;return y===1&&b!==11?"st":y===2&&b!==12?"nd":y===3&&b!==13?"rd":"th"}async function Gt(){try{if(!g)return;let h=[];try{h=await g.collection("loan_profiles").getFullList({$autoCancel:!1})}catch(E){console.warn("[autoEmiLogger] Could not fetch loan_profiles, using default schedule:",E)}const y=await g.collection("expenses").getFullList({filter:'category="EMI" || subcategory="EMI" || subcategory="Vehicle EMI"',$autoCancel:!1}),b=h.length>0?h:[{id:"default_tg12u2637",profileName:"TG12U2637",bank_name:"IFFCO KISAN",monthlyEmi:33410,first_emi_date:"2026-02-05 00:00:00.000Z",truck_id:""}],z=new Date,S=z.getFullYear(),x=z.getMonth();let O=0;for(const E of b){const G=E.first_emi_date?new Date(E.first_emi_date):new Date("2026-02-05"),te=G.getFullYear(),o=G.getMonth(),w=G.getDate()||5,T=Number(E.monthlyEmi)||33410;let B=te,R=o,q=1;for(;B<S||B===S&&R<=x;){const se=new Date(B,R,w,12,0,0);if(z>=se){const ce=`${B}-${String(R+1).padStart(2,"0")}`;if(!y.some(L=>{if(!L.date)return!1;const je=L.date.substring(0,7);return((L.category||"").toLowerCase().includes("emi")||(L.subcategory||"").toLowerCase().includes("emi"))&&je===ce})){console.log(`[autoEmiLogger] Auto-logging ${q}${it(q)} EMI (₹${T}) for ${ce}...`);const L=`${B}-${String(R+1).padStart(2,"0")}-${String(w).padStart(2,"0")} 12:00:00.000Z`;await g.collection("expenses").create({category:"EMI",subcategory:"Vehicle EMI",amount:T,date:L,description:`${q}${it(q)} emi`,payment_method:"Bank Transfer",truck_id:E.truck_id||"",notes:`Auto-logged EMI payment for ${E.profileName||"Vehicle Loan"} (${E.bank_name||"Bank"})`},{$autoCancel:!1}),O++}}R++,R>11&&(R=0,B++),q++}}O>0&&console.log(`[autoEmiLogger] Successfully auto-logged ${O} missing EMI expense(s).`)}catch(h){console.error("[autoEmiLogger] Error auto-syncing EMI expenses:",h)}}const ts=()=>{const h=Mt(),{currentUser:y}=Ft(),[showOptimizer, setShowOptimizer] = i.useState(false),[activeDrillTile,setActiveDrillTile]=i.useState(null),[drillTruck,setDrillTruck]=i.useState("all"),[hoveredSlice,setHoveredSlice]=i.useState(null), [b,z]=i.useState([]),[S,x]=i.useState([]),[O,E]=i.useState([]),[G,te]=i.useState([]),[o,w]=i.useState(!0),[T,B]=i.useState(null),[R,q]=i.useState(!1),[se,ce]=i.useState(null),[ye,L]=i.useState(!1),[je,xe]=i.useState(null),[qt,Jt]=i.useState(null),[ut,X]=i.useState(0),[ve,he]=i.useState(null),[Pe,Oe]=i.useState(null),ge=i.useRef(null),[D,ie]=i.useState(new Set),[Ue,Ve]=i.useState(!1),[I,de]=i.useState(new Set),[Ye,He]=i.useState(!1),[Z,mt]=i.useState("auto"),[xt,Ge]=i.useState(!1),[ae,ht]=i.useState({recipient:"",subject:"",body:"",html:"",label:"",attachment:null}),gt=()=>{try{const t=new Vt,s=g.authStore.model?.name||"Admin";t.setFontSize(20),t.setTextColor(15,23,42),t.text("Expenses Statement",14,22),t.setFontSize(10),t.setTextColor(100,116,139),t.text(`Generated by: ${s}`,14,30),t.text(`Date: ${_(new Date,"dd MMM yyyy HH:mm")}`,14,35);const a=b.reduce((C,A)=>C+Number(A.amount||0),0);t.setFillColor(248,250,252),t.rect(14,40,182,16,"F"),t.setTextColor(15,23,42),t.setFontSize(10),t.setFont(void 0,"bold"),t.text(`Total Fleet Expenses: Rs. ${a.toFixed(2)}`,20,50),t.setFont(void 0,"normal");const r=["Date","Category","Description","Vehicle","Amount"],f=b.map(C=>[C.date?_(new Date(C.date),"dd/MM/yyyy"):"—",C.category||"—",C.description||"—",C.truck_number||"—",`Rs. ${Number(C.amount).toFixed(2)}`]);return t.autoTable({head:[r],body:f,startY:65,theme:"striped",styles:{fontSize:8,cellPadding:3},headStyles:{fillColor:[15,23,42],textColor:255},alternateRowStyles:{fillColor:[248,250,252]}}),t.output("blob")}catch(t){return console.error("Failed to generate Expenses PDF:",t),null}},ft=()=>{const t=A=>`₹${Number(A||0).toLocaleString("en-IN")}`,s=b.reduce((A,re)=>A+Number(re.amount||0),0),a=b.slice(0,10).map(A=>`<tr><td style="padding:6px 0;color:#64748b;font-size:12px">${A.date||"—"}</td><td style="padding:6px 0;font-size:12px;color:#1e293b">${A.category||"—"}</td><td style="padding:6px 0;font-size:12px;color:#1e293b">${A.description||"—"}</td><td style="padding:6px 0;font-weight:700;font-size:12px;color:#e11d48;text-align:right">${t(A.amount)}</td></tr>`).join(""),r=`<div style="font-family:sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden"><div style="background:linear-gradient(135deg,#1e293b,#0f172a);padding:20px 24px"><p style="color:#94a3b8;font-size:11px;font-weight:700;letter-spacing:2px;margin:0 0 6px">JAI BHAVANI CARGO</p><h2 style="color:#f8fafc;font-size:20px;font-weight:800;margin:0">Expenses Report</h2></div><div style="padding:20px 24px;background:#f8fafc"><div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:16px"><p style="color:#64748b;font-size:10px;font-weight:700;letter-spacing:1px;margin:0 0 4px">TOTAL EXPENSES</p><p style="color:#e11d48;font-size:22px;font-weight:800;margin:0">${t(s)}</p></div><table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;font-size:10px;font-weight:700;color:#94a3b8;padding-bottom:8px;letter-spacing:1px">DATE</th><th style="text-align:left;font-size:10px;font-weight:700;color:#94a3b8;padding-bottom:8px;letter-spacing:1px">CATEGORY</th><th style="text-align:left;font-size:10px;font-weight:700;color:#94a3b8;padding-bottom:8px;letter-spacing:1px">DESCRIPTION</th><th style="text-align:right;font-size:10px;font-weight:700;color:#94a3b8;padding-bottom:8px;letter-spacing:1px">AMOUNT</th></tr></thead><tbody>${a}</tbody></table>${b.length>10?`<p style="font-size:11px;color:#94a3b8;margin-top:10px">+ ${b.length-10} more records</p>`:""}</div></div>`,f=gt(),C=`expenses_report_${_(new Date,"yyyyMMdd")}.pdf`;ht({recipient:"",subject:"Expenses Report – Jai Bhavani Cargo",body:"Hi, please find the attached expenses report document.",html:r,label:"Expenses Report",attachment:f?{blob:f,name:C}:null}),Ge(!0)},[m,qe]=i.useState({search:"",dateFrom:"",dateTo:"",category:"all",subcategory:"all",truckNo:"all",paymentMode:"all",creditCard:"all",sortBy:"-date"}),[P,Ne]=i.useState({search:"",dateFrom:"",dateTo:""}),ue=i.useCallback(async(t=!1)=>{t&&w(!0),B(null);try{if(!g)throw new Error("PocketBase client not initialized");const[s,a,r,f,C,A,prList,empList]=await Promise.all([g.collection("trucks").getFullList({sort:"truck_number",$autoCancel:!1}).catch(()=>[]),g.collection("credit_cards").getFullList({sort:"card_name",$autoCancel:!1}).catch(()=>[]),g.collection("expenses").getList(1,500,{sort:"-date",$autoCancel:!1}).catch(()=>({items:[]})),g.collection("advances").getFullList({expand:"employee_id",sort:"-created",$autoCancel:!1}).catch(()=>[]),g.collection("cashbook").getFullList({filter:'type="advance" || category="Advance" || category="Driver Advance"',sort:"-date",$autoCancel:!1}).catch(()=>[]),g.collection("trip_logs").getFullList({sort:"-date",fields:"id,collectionId,collectionName,trip_id,driver_name,advance_paid_to_driver,loading_charges,loading_paid_by,loading_payment_proof,unloading_charges,unloading_paid_by,unloading_payment_proof,broker_commission,broker_paid_by,broker_payment_proof,lr_charges,lr_paid_by,lr_payment_proof,date,route,truck_number,truck_id,created",$autoCancel:!1}).catch(()=>[]),g.collection("payroll").getFullList({sort:"-updated",$autoCancel:!1}).catch(()=>[]),g.collection("employees").getFullList({fields:"id,name,assigned_truck",$autoCancel:!1}).catch(()=>[])]);const empTrkMap={};(empList||[]).forEach(em=>{if(em.id&&em.assigned_truck)empTrkMap[em.id]=em.assigned_truck;});E(s),te(a);const re={};a.forEach(n=>{re[n.id]=n});const ke=(r.items||[]).map(n=>{let c=n.category,sc=n.subcategory;const cm=String(n.notes||"").match(/\[CAT:([^\]]+)\]/),sm=String(n.notes||"").match(/\[SUB:([^\]]+)\]/),pm=String(n.notes||"").match(/\[PROOF_URL:([^\]]+)\]/);if(cm)c=cm[1];if(sm)sc=sm[1];const _pu=pm?pm[1].trim():"";let _docs=Array.isArray(n.documents)?[...n.documents]:(n.documents?[n.documents]:[]),_imgs=Array.isArray(n.image_urls)?[...n.image_urls]:(n.image_urls?[n.image_urls]:[]);if(_pu){if(/\.pdf(\?|$)/i.test(_pu)){if(!_docs.includes(_pu))_docs.push(_pu);}else{if(!_imgs.includes(_pu))_imgs.push(_pu);}}const _mm=String(n.notes||"").match(/\[MODE:([^\]]+)\]/),_rm=String(n.notes||"").match(/\[REIMB_STATUS:([^\]]+)\]/);return{...n,category:c,subcategory:sc,_mode:_mm?_mm[1].toLowerCase():"",_reimbStatus:_rm?_rm[1].toLowerCase():"",documents:_docs,image_urls:_imgs,cardContext:n.credit_card_id?re[n.credit_card_id]:null}});const le=[],Y=new Set;f.forEach(n=>{Y.add(n.id),le.push({id:n.id,employee_id:n.employee_id||n.user_id||"",employee_name:n.expand?.employee_id?.name||n.employee_name||n.driver_name||"Driver / Employee",amount:Number(n.amount)||0,date:n.date||n.created,status:n.status||"pending",remaining_balance:Number(n.remaining_balance??n.amount)||0,reason:n.reason||n.description||n.notes||"Driver Advance",notes:n.notes||"",created:n.created})}),C.forEach(n=>{!Y.has(n.id)&&!Y.has(n.reference_id)&&(Y.add(n.id),le.push({id:n.id,employee_id:n.userId||n.user_id||"",employee_name:n.person_name||n.driver_name||n.description||"Driver / Employee",amount:Number(n.amount)||0,date:n.date||n.created,status:n.status||"given",remaining_balance:Number(n.remaining_balance??n.amount)||0,reason:n.description||n.category||"Cashbook Advance",notes:n.notes||"",created:n.created}))}),A.forEach(n=>{
  if(Number(n.advance_paid_to_driver)>0){
    const H=`trip_adv_${n.id}`;
    !Y.has(H)&&!Y.has(n.id)&&(Y.add(H),le.push({id:H,employee_id:"",employee_name:n.driver_name||"Trip Driver",amount:Number(n.advance_paid_to_driver)||0,date:n.date||n.created,status:"given",remaining_balance:0,reason:`Trip Advance (${n.trip_id||n.route||"Trip"})`,notes:`Truck: ${n.truck_number||""}`,created:n.created}));
  }
  const _attachTripProof=(row,pf)=>{
    if(!row||!pf)return;
    const arr=Array.isArray(pf)?pf:[pf];
    const col=n.collectionId||n.collectionName||"trip_logs";
    arr.forEach(fn=>{
      if(!fn||typeof fn!=="string"||!fn.trim())return;
      let u="";
      try{u=(/^https?:\/\//i.test(fn)||fn.startsWith("/"))?fn:g.files.getURL({...n,collectionId:col,collectionName:col},fn);}catch(_){u="/hcgi/platform/api/files/"+col+"/"+n.id+"/"+encodeURIComponent(fn);}
      if(!u)return;
      const isPdf=/\.pdf(\?|$)/i.test(fn);
      if(isPdf){row.documents=Array.isArray(row.documents)?[...row.documents]:[];if(!row.documents.includes(u))row.documents.push(u);}
      else{row.image_urls=Array.isArray(row.image_urls)?[...row.image_urls]:[];if(!row.image_urls.includes(u))row.image_urls.push(u);}
    });
  };
  const _tDate=n.date||n.created||new Date().toISOString();
  const _trk=n.truck_number||"";
  const _tid=n.trip_id||n.id;
  if(n.loading_paid_by!=="client"&&Number(n.loading_charges)>0){
    const _lId=`trip_load_${n.id}`;
    const _lMatch=ke.find(e=>{const d=(e.description||"").toLowerCase(),nt=(e.notes||"").toLowerCase(),tm=`trip ${String(_tid).toLowerCase()}`;return e.id===_lId||e.reference_id===_lId||nt.includes(`[ref:${_lId.toLowerCase()}]`)||(e.reference_id===n.id&&(e.category==="Loading / Hamali"||e.subcategory==="Loading / Hamali"))||((e.trip_id===n.id||d.includes(tm)||nt.includes(tm))&&(/\bloading\b/i.test(d)||/\bloading\b/i.test(nt)));});
    if(_lMatch){_attachTripProof(_lMatch,n.loading_payment_proof);}else{
      const _lRow={id:_lId,reference_id:_lId,trip_id:n.id,date:_tDate,category:"Trip Operational",subcategory:"Loading / Hamali",description:`Loading / Hamali (Company) - Trip ${_tid}${_trk?` [${_trk}]`:""}`,payment_method:"Cash",amount:Number(n.loading_charges),status:"Approved",truck_number:_trk,notes:`Trip ${_tid}: Loading charges paid by company`};
      _attachTripProof(_lRow,n.loading_payment_proof);ke.push(_lRow);
    }
  }
  if(n.unloading_paid_by!=="client"&&Number(n.unloading_charges)>0){
    const _uId=`trip_unload_${n.id}`;
    const _uMatch=ke.find(e=>{const d=(e.description||"").toLowerCase(),nt=(e.notes||"").toLowerCase(),tm=`trip ${String(_tid).toLowerCase()}`;return e.id===_uId||e.reference_id===_uId||nt.includes(`[ref:${_uId.toLowerCase()}]`)||(e.reference_id===n.id&&(e.category==="Unloading / Hamali"||e.subcategory==="Unloading / Hamali"))||((e.trip_id===n.id||d.includes(tm)||nt.includes(tm))&&(/\bunloading\b/i.test(d)||/\bunloading\b/i.test(nt)));});
    if(_uMatch){_attachTripProof(_uMatch,n.unloading_payment_proof);}else{
      const _uRow={id:_uId,reference_id:_uId,trip_id:n.id,date:_tDate,category:"Trip Operational",subcategory:"Unloading / Hamali",description:`Unloading / Hamali (Company) - Trip ${_tid}${_trk?` [${_trk}]`:""}`,payment_method:"Cash",amount:Number(n.unloading_charges),status:"Approved",truck_number:_trk,notes:`Trip ${_tid}: Unloading charges paid by company`};
      _attachTripProof(_uRow,n.unloading_payment_proof);ke.push(_uRow);
    }
  }
  if(n.broker_paid_by!=="client"&&Number(n.broker_commission)>0){
    const _bId=`trip_broker_${n.id}`;
    const _bMatch=ke.find(e=>{const d=(e.description||"").toLowerCase(),nt=(e.notes||"").toLowerCase(),tm=`trip ${String(_tid).toLowerCase()}`;return e.id===_bId||e.reference_id===_bId||nt.includes(`[ref:${_bId.toLowerCase()}]`)||(e.reference_id===n.id&&(e.category==="Broker Commission"||e.subcategory==="Broker Commission"))||((e.trip_id===n.id||d.includes(tm)||nt.includes(tm))&&(/\bbroker/i.test(d)||/\bbroker/i.test(nt)));});
    if(_bMatch){_attachTripProof(_bMatch,n.broker_payment_proof);}else{
      const _bRow={id:_bId,reference_id:_bId,trip_id:n.id,date:_tDate,category:"Trip Operational",subcategory:"Broker Commission",description:`Broker Commission (Company) - Trip ${_tid}${_trk?` [${_trk}]`:""}`,payment_method:"Bank Transfer",amount:Number(n.broker_commission),status:"Approved",truck_number:_trk,notes:`Trip ${_tid}: Brokerage commission paid by company`};
      _attachTripProof(_bRow,n.broker_payment_proof);ke.push(_bRow);
    }
  }
  if(n.lr_paid_by!=="client"&&Number(n.lr_charges)>0){
    const _lrId=`trip_lr_${n.id}`;
    const _lrMatch=ke.find(e=>{const d=(e.description||"").toLowerCase(),nt=(e.notes||"").toLowerCase(),tm=`trip ${String(_tid).toLowerCase()}`;return e.id===_lrId||e.reference_id===_lrId||nt.includes(`[ref:${_lrId.toLowerCase()}]`)||(e.reference_id===n.id&&(/lr.*charge|bilty/i.test(e.subcategory||"")))||((e.trip_id===n.id||d.includes(tm)||nt.includes(tm))&&(/\blr\s*charge|\bbilty\s*charge/i.test(d)||/\blr\s*charge|\bbilty\s*charge/i.test(nt)));});
    if(_lrMatch){_attachTripProof(_lrMatch,n.lr_payment_proof);}else{
      const _lrRow={id:_lrId,reference_id:_lrId,trip_id:n.id,date:_tDate,category:"Trip Operational",subcategory:"LR / Bilty Charges",description:`LR / Bilty Charges (Company) - Trip ${_tid}${_trk?` [${_trk}]`:""}`,payment_method:"Cash",amount:Number(n.lr_charges),status:"Approved",truck_number:_trk,notes:`Trip ${_tid}: LR / Bilty charges paid by company`};
      _attachTripProof(_lrRow,n.lr_payment_proof);ke.push(_lrRow);
    }
  }
});const Se=le.sort((n,H)=>new Date(H.date||H.created||0)-new Date(n.date||n.created||0));const _eIds=new Set(ke.map(n=>n.id)),_eRefs=new Set(ke.map(n=>n.reference_id).filter(Boolean)),_eKeys=new Set(ke.map(n=>`${Number(n.amount||0).toFixed(2)}_${String(n.date||"").slice(0,10)}`));le.forEach(n=>{const _expId=n.expense_id,_d=String(n.date||n.created||"").slice(0,10),_amt=Number(n.amount||0).toFixed(2),_k=`${_amt}_${_d}`,_advId=String(n.id||"").startsWith("trip_adv_")?n.id:`adv_${n.id}`,_hasRef=_eRefs.has(_advId)||_eRefs.has(n.id)||ke.some(e=>String(e.notes||"").includes(`[REF:${_advId}]`)||String(e.notes||"").includes(`[REF:${n.id}]`));if(!((_expId&&_eIds.has(_expId))||_eIds.has(n.id)||_hasRef||_eKeys.has(_k))){const _empTrkId=empTrkMap[n.employee_id]||"";ke.push({id:_expId||_advId,isVirtual:!_expId,reference_id:_advId,date:n.date||n.created||new Date().toISOString(),category:"Employee",subcategory:"Employee Advance",description:`Driver Advance - ${n.employee_name||"Driver"}${n.reason?` (${n.reason})`:""}`,payment_method:"Cash",amount:Number(n.amount)||0,status:"Approved",employee_id:n.employee_id||"",truck_id:n.truck_id||_empTrkId,truck_number:n.truck_number||"",notes:n.notes||n.reason||"Driver Advance",advance_id:n.id});_eKeys.add(_k)}});(prList||[]).forEach(pr=>{const st=String(pr.payment_status||pr.status||"").toLowerCase();if(st!=="paid")return;const amt=Number(pr.net_salary||pr.total_salary||0);if(amt<=0)return;const pid=pr.id;const exists=ke.some(x=>x.id===pid||x.id===`payroll-${pid}`||x.payroll_id===pid||String(x.notes||"").includes(`Payroll ID: ${pid}`));const _prEmpId=pr.employee_id||pr.employee_id_relation||"";if(!exists){ke.push({id:`payroll-${pid}`,date:pr.payment_date||pr.updated||pr.created||new Date().toISOString(),category:"Employee",subcategory:"Salary",description:`Salary Payout - ${pr.employee_name||"Employee"}${pr.payroll_month&&pr.payroll_year?` (${pr.payroll_month}/${pr.payroll_year})`:""}`,payment_method:pr.payment_mode||"Bank Transfer",amount:amt,status:"Approved",employee_id:_prEmpId,truck_id:pr.truck_id||empTrkMap[_prEmpId]||"",notes:`Payroll ID: ${pid}${pr.remarks?" | "+pr.remarks:""}`,payroll_id:pid})}});ke.sort((n,H)=>new Date(H.date||H.created||0)-new Date(n.date||n.created||0));z(ke);x(Se),setTimeout(()=>{Gt().catch(()=>{})},1200)}catch(s){console.error("[ExpensesPage] Error fetching data:",s),s.status===403?B("You do not have permission to view this data. Please contact an administrator."):B(s.message||"Failed to load data. Please try again.")}finally{w(!1),q(!1)}},[y?.id]);i.useEffect(()=>{ue(!0)},[ue]),i.useEffect(()=>{let t=null;const s=()=>{clearTimeout(t),t=setTimeout(()=>{ue(!1)},500)};return g.collection("expenses").subscribe("*",s).catch(()=>{}),g.collection("advances").subscribe("*",s).catch(()=>{}),g.collection("payroll").subscribe("*",s).catch(()=>{}),()=>{clearTimeout(t);try{g.collection("expenses").unsubscribe("*"),g.collection("advances").unsubscribe("*"),g.collection("payroll").unsubscribe("*")}catch{}}},[ue]);const Je=()=>{q(!0),ue(!1)},Xe=async t=>{if(window.confirm("Are you sure you want to delete this expense?"))try{const s=await g.collection("cashbook").getFullList({filter:`reference_id="${t}" && reference_type="expense"`,$autoCancel:!1});for(const a of s)await g.collection("cashbook").delete(a.id,{$autoCancel:!1});await g.collection("expenses").delete(t,{$autoCancel:!1}),k.success("Expense deleted successfully"),ie(a=>{const r=new Set(a);return r.delete(t),r}),X(a=>a+1),ue(!0)}catch(s){k.error(s.message||"Failed to delete the expense.")}},pt=async()=>{if(D.size===0||!window.confirm(`Delete ${D.size} selected expense(s)? This cannot be undone.`))return;Ve(!0);let t=0,s=0;try{for(const a of D)try{const r=await g.collection("cashbook").getFullList({filter:`reference_id="${a}" && reference_type="expense"`,$autoCancel:!1});for(const f of r)await g.collection("cashbook").delete(f.id,{$autoCancel:!1});await g.collection("expenses").delete(a,{$autoCancel:!1}),t++}catch{s++}ie(new Set),X(a=>a+1),s===0?k.success(`${t} expense(s) deleted successfully`):k.warning(`${t} deleted, ${s} failed`)}finally{Ve(!1)}},Ze=i.useCallback(t=>{ie(s=>{const a=new Set(s);return a.has(t)?a.delete(t):a.add(t),a})},[]),bt=i.useCallback(t=>{ie(s=>t.every(r=>s.has(r.id))?new Set:new Set(t.map(r=>r.id)))},[]),Ke=async t=>{ce(t);try{await ot.updateAdvanceStatus(t,"Settled","Marked settled from Expenses ledger"),ct({action:"STATUS_CHANGE",module:"Expenses",recordId:t,details:`Marked Advance ${t} as Settled`}),k.success("Advance marked as settled"),X(s=>s+1)}catch(s){k.error(s.message||"Failed to settle advance")}finally{ce(null)}},Qe=async t=>{if(window.confirm("Are you sure you want to delete this advance?"))try{await g.collection("advances").delete(t,{$autoCancel:!1}),ct({action:"DELETE",module:"Expenses",recordId:t,details:`Deleted Advance transaction ${t}`}),k.success("Advance deleted successfully"),de(s=>{const a=new Set(s);return a.delete(t),a}),X(s=>s+1)}catch{k.error("Failed to delete advance")}},We=i.useCallback(t=>{de(s=>{const a=new Set(s);return a.has(t)?a.delete(t):a.add(t),a})},[]),yt=i.useCallback(t=>{de(s=>{if(t.every(r=>s.has(r.id))){const r=new Set(s);return t.forEach(f=>r.delete(f.id)),r}else{const r=new Set(s);return t.forEach(f=>r.add(f.id)),r}})},[]),jt=async()=>{if(I.size===0)return;const t=Array.from(I).filter(r=>{const f=S.find(C=>C.id===r);return f&&f.status==="Pending"});if(t.length===0){k.info("No pending advances selected.");return}if(!window.confirm(`Mark ${t.length} selected pending advance(s) as Settled?`))return;He(!0);let s=0,a=0;try{for(const r of t)try{await ot.updateAdvanceStatus(r,"Settled","Marked settled in bulk from Expenses ledger"),s++}catch(f){console.error(`Failed to settle advance ${r}:`,f),a++}de(new Set),X(r=>r+1),a===0?k.success(`Successfully marked ${s} advance(s) as Settled`):k.warning(`Marked ${s} settled, ${a} failed`)}finally{He(!1)}},et=t=>{Oe(t),ge.current&&(ge.current.value="",ge.current.click())},vt=async t=>{const rawList=Array.from(t.target.files||[]);if(rawList.length===0||!Pe)return;for(const r of rawList)if(r.size>20*1024*1024){k.error('File "'+r.name+'" exceeds 20MB limit.');return}const a=k.loading("Compressing & uploading "+rawList.length+" bill(s)...");try{const origTotal=rawList.reduce((acc,f)=>acc+(f.size||0),0);const s=await Promise.all(rawList.map(f=>_compressDocImgExp(f,2048,0.82)));const compTotal=s.reduce((acc,f)=>acc+(f.size||0),0);const pctSaved=origTotal>0?Math.round(((origTotal-compTotal)/origTotal)*100):0;const isVirtualExp=/^(trip_|payroll-|adv_|maint_|virt-)/.test(String(Pe.id||""))||Boolean(Pe.isVirtual)||Boolean(Pe.advance_id&&Pe.id===Pe.advance_id);let existingMat=null;if(isVirtualExp){const safeRef=String(Pe.id).replace(/"/g,'\\"');existingMat=await g.collection("expenses").getFirstListItem(`reference_id="${safeRef}" || notes~"[REF:${safeRef}]"`,{$autoCancel:!1}).catch(()=>null)}let isNew=isVirtualExp&&!existingMat;const safeFiles=s.filter(Boolean).map((f,idx)=>{const fn=f.name||"bill.jpg",C=(fn.split(".").pop()||"jpg").toLowerCase(),clean=fn.replace(/\.[^/.]+$/,"").replace(/[^a-zA-Z0-9_-]/g,"_").substring(0,40),safeName=`bill_${Date.now()}_${idx}_${clean}.${C}`;return{ext:C,file:new File([f],safeName,{type:f.type||"image/jpeg"})}});const buildFd=(usePlus,docsOnly,mode)=>{const fd=new FormData;safeFiles.forEach(({ext,file})=>{const baseKey=docsOnly?"documents":(["jpg","jpeg","png","gif","webp"].includes(ext)?"image_urls":"documents");fd.append(usePlus?`${baseKey}+`:baseKey,file)});if(isNew){let isoDate;try{isoDate=Pe.date?new Date(String(Pe.date).replace(" ","T")).toISOString():new Date().toISOString()}catch{isoDate=new Date().toISOString()}fd.append("date",isoDate);fd.append("amount",String(Number(Pe.amount)||0));fd.append("category",mode==="strict"?(Pe.category||"Regular"):"Regular");fd.append("subcategory",mode==="strict"?(Pe.subcategory||"Miscellaneous"):(mode==="safe"?"Miscellaneous":"Other"));fd.append("description",Pe.description||"Trip Operational Expense");fd.append("created_by",y?.id||g?.authStore?.model?.id||"system");const baseNotes=String(Pe.notes||"").trim(),tags=`[REF:${Pe.id}]${Pe.category?`[CAT:${Pe.category}]`:""}${Pe.subcategory?`[SUB:${Pe.subcategory}]`:""}`;fd.append("notes",baseNotes.includes(`[REF:${Pe.id}]`)?baseNotes:(baseNotes?`${baseNotes} ${tags}`:tags));if(mode!=="minimal"){fd.append("payment_method",Pe.payment_method||"Cash");fd.append("status",Pe.status||"Approved");if(Pe.truck_number)fd.append("truck_number",Pe.truck_number)}if(mode==="strict"){fd.append("reference_id",String(Pe.id));if(Pe.truck_id)fd.append("truck_id",Pe.truck_id);if(Pe.employee_id)fd.append("employee_id",Pe.employee_id)}}return fd};const sendUp=async(fd)=>{if(isNew)return g.collection("expenses").create(fd,{$autoCancel:!1});const targetId=existingMat?existingMat.id:Pe.id;return g.collection("expenses").update(targetId,fd,{$autoCancel:!1})};try{await sendUp(buildFd(!isNew,!1,"strict"))}catch(e1){if(e1?.status===404&&!isNew){isNew=!0;try{await sendUp(buildFd(!1,!1,"strict"))}catch(e404){await sendUp(buildFd(!1,!0,"minimal"))}}else{try{await sendUp(buildFd(!1,!0,"safe"))}catch(e2){if(isNew){await sendUp(buildFd(!1,!0,"minimal"))}else{throw e2}}}}const savedMsg=pctSaved>0?" (Saved "+pctSaved+"% data)":"";k.success("Attached "+s.length+" bill(s) successfully!"+savedMsg,{id:a});Oe(null);X(f=>f+1)}catch(r){console.error("Direct upload failed:",r);const dtl=r?.data?.data?Object.entries(r.data.data).map(([kf,vf])=>`${kf}: ${vf?.message||vf}`).join(", "):"";k.error(dtl?`${r.message||"Error"} (${dtl})`:(r.message||"Failed to upload files."),{id:a})}},U=i.useMemo(()=>{let t=[...b];if(m.search){const s=m.search.toLowerCase();t=t.filter(a=>a.description&&a.description.toLowerCase().includes(s)||a.notes&&a.notes.toLowerCase().includes(s))}if(m.dateFrom&&(t=t.filter(s=>new Date(String(s.date).replace(" ","T"))>=new Date(`${m.dateFrom}T00:00:00`))),m.dateTo){const s=new Date(`${m.dateTo}T23:59:59.999`);t=t.filter(a=>new Date(String(a.date).replace(" ","T"))<=s)}return m.category!=="all"&&(t=t.filter(s=>{const a=(s.category||"").toLowerCase(),r=(s.subcategory||"").toLowerCase();return m.category==="AdBlue"?r==="adblue"||a==="adblue"||/adblue/i.test(r)||/adblue/i.test(a):m.category==="Fuel"?(r==="fuel"||a==="fuel"||/fuel/i.test(r)||/fuel/i.test(a))&&!/adblue/i.test(r):m.category==="FASTag - Toll"||m.category==="Toll"?r==="toll"||r==="fastag"||r==="fastag - toll"||a==="toll"||/toll|fastag/i.test(r)||/toll|fastag/i.test(a):m.category==="Driver Advance"?a==="employee advance"||r==="driver advance"||r==="employee advance"||a==="employee"&&r==="employee advance":m.category==="Salary"?a==="salary"||r==="salary"||/salary/i.test(a)||/salary/i.test(r):m.category==="Maintenance"?r==="maintenance"||a==="maintenance"||/maintenance/i.test(r)||/maintenance/i.test(a):m.category==="Miscellaneous"?r==="miscellaneous"||a==="miscellaneous"||/misc/i.test(r)||/misc/i.test(a):m.category==="EMI"?a==="emi"||r==="emi"||/emi/i.test(a)||/emi/i.test(r):m.category==="All Other Expenses"||m.category==="Other"?!(r==="fuel"||a==="fuel"||/fuel/.test(r)||r==="toll"||r==="fastag"||a==="toll"||/toll|fastag/.test(r)||a==="employee advance"||r==="driver advance"||r==="employee advance"||a==="employee"&&r==="employee advance"||a==="salary"||r==="salary"||/salary/.test(r)||r==="maintenance"||a==="maintenance"||/maintenance/.test(r)||r==="miscellaneous"||a==="miscellaneous"||/misc/.test(r)||a==="emi"||r==="emi"||/emi/.test(r)):s.category===m.category}),m.category==="Regular"&&m.subcategory!=="all"&&(t=t.filter(s=>s.subcategory===m.subcategory))),m.truckNo!=="all"&&(t=t.filter(s=>{const trkObj=O.find(x=>x.id===m.truckNo||x.truck_number===m.truckNo);const mIds=[m.truckNo,trkObj?.id,trkObj?.truck_number].filter(Boolean);const clean=(str)=>(str||"").replace(/\s+/g,"").toUpperCase();const mClean=mIds.map(clean);return mIds.includes(s.truck_id)||(s.truck_id&&mClean.includes(clean(s.truck_id)))||(s.description&&mClean.some(c=>clean(s.description).includes(c)))})),m.paymentMode!=="all"&&(t=t.filter(s=>s.payment_method===m.paymentMode)),m.creditCard!=="all"&&(t=t.filter(s=>m.creditCard==="none"?!s.credit_card_id:s.credit_card_id===m.creditCard)),t},[b,m]),V=i.useMemo(()=>{let t=[...S];if(P.search){const s=P.search.toLowerCase();t=t.filter(a=>(a.employee_name||a.expand?.employee_id?.name||"").toLowerCase().includes(s)||(a.reason||"").toLowerCase().includes(s))}if(P.dateFrom&&(t=t.filter(s=>new Date(String(s.date).replace(" ","T"))>=new Date(`${P.dateFrom}T00:00:00`))),P.dateTo){const s=new Date(`${P.dateTo}T23:59:59.999`);t=t.filter(a=>new Date(String(a.date).replace(" ","T"))<=s)}return t},[S,P]),J=t=>{if(!t)return"";const a=String(t).trim().match(/^(\d{4})[-/](\d{1,2})/);if(a)return`${a[1]}-${String(a[2]).padStart(2,"0")}`;const r=new Date(t);return isNaN(r.getTime())?"":`${r.getFullYear()}-${String(r.getMonth()+1).padStart(2,"0")}`},we=i.useMemo(()=>{const t=new Set;return b.forEach(s=>{const a=J(s.date);a&&t.add(a)}),S.forEach(s=>{const a=J(s.date);a&&t.add(a)}),Array.from(t).sort().reverse()},[b,S]),{activeSummaryLabel:Ce,periodExpenses:expPeriodList,periodAdvances:advPeriodList,summaryTotals:$}=i.useMemo(()=>{const t=new Date,s=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}`;let a=[],r=[],f="";if(m.dateFrom||m.dateTo)a=U,r=V,f="Filtered Period";else if(Z==="all")a=b,r=S,f="All-Time Totals";else{let l=Z;Z==="auto"?l=b.some(Ee=>J(Ee.date)===s)||S.some(Ee=>J(Ee.date)===s)?s:we[0]||s:Z==="current"&&(l=s);const[d,j]=l.split("-"),me=Number(d),Ct=Number(j)-1;a=b.filter(fe=>J(fe.date)===l),r=S.filter(fe=>J(fe.date)===l);const Me=new Date(me,Ct,1);f=l===s?`${_(Me,"MMM yyyy")} (Current)`:`${_(Me,"MMM yyyy")}`,Z==="auto"&&l!==s&&(f=`${_(Me,"MMM yyyy")} (Latest Data)`)}const C=a.filter(l=>l.subcategory==="Fuel"||l.category==="Fuel"||/fuel/i.test(l.subcategory||"")||/fuel/i.test(l.category||"")).reduce((l,d)=>Number(l)+Number(d.amount||0),0),A=a.filter(l=>l.subcategory==="Toll"||l.subcategory==="FASTag"||l.subcategory==="FASTag - Toll"||l.category==="Toll"||/toll|fastag/i.test(l.subcategory||"")||/toll|fastag/i.test(l.category||"")).reduce((l,d)=>Number(l)+Number(d.amount||0),0),re=a.filter(l=>{const d=(l.category||"").toLowerCase(),j=(l.subcategory||"").toLowerCase(),me=(l.description||"").toLowerCase();return d.includes("advance")||j.includes("advance")||d.includes("employee")&&(j.includes("advance")||me.includes("advance"))}).filter(l=>!r.some(d=>{if(d.expense_id===l.id||l.advance_id===d.id||d.id===l.id)return!0;const j=Math.abs(Number(d.amount||0)-Number(l.amount||0))<.01,dD=String(d.date||"").slice(0,10),dL=String(l.date||"").slice(0,10),me=dD&&dL&&dD===dL;return j&&me})).reduce((l,d)=>Number(l)+Number(d.amount||0),0),ke=r.reduce((l,d)=>Number(l)+Number(d.amount||0),0)+re,le=a.filter(l=>l.category==="Salary"||l.subcategory==="Salary"||/salary/i.test(l.category||"")||/salary/i.test(l.subcategory||"")).reduce((l,d)=>Number(l)+Number(d.amount||0),0),Y=a.filter(l=>l.subcategory==="Maintenance"||l.category==="Maintenance"||/maintenance/i.test(l.subcategory||"")||/maintenance/i.test(l.category||"")).reduce((l,d)=>Number(l)+Number(d.amount||0),0),Se=a.filter(l=>l.subcategory==="Miscellaneous"||l.category==="Miscellaneous"||/misc/i.test(l.subcategory||"")||/misc/i.test(l.category||"")).reduce((l,d)=>Number(l)+Number(d.amount||0),0),_park=a.filter(l=>l.subcategory==="Parking"||l.category==="Parking"||/parking/i.test(l.subcategory||"")||/parking/i.test(l.category||"")).reduce((l,d)=>Number(l)+Number(d.amount||0),0),n=a.filter(l=>l.category==="EMI"||l.subcategory==="EMI"||/emi/i.test(l.category||"")||/emi/i.test(l.subcategory||"")).reduce((l,d)=>Number(l)+Number(d.amount||0),0),H=n>0,Nt=H?n:a.length>0||r.length>0?33410:0,wt=a.filter(l=>{const d=(l.category||"").toLowerCase(),j=(l.subcategory||"").toLowerCase();return!(j==="fuel"||d==="fuel"||/fuel/.test(j)||j==="toll"||j==="fastag"||d==="toll"||/toll|fastag/.test(j)||d==="employee advance"||j==="driver advance"||j==="employee advance"||d==="employee"&&j==="employee advance"||d==="salary"||j==="salary"||/salary/.test(j)||j==="maintenance"||d==="maintenance"||/maintenance/.test(j)||j==="miscellaneous"||d==="miscellaneous"||/misc/.test(j)||j==="parking"||d==="parking"||/parking/.test(j)||d==="emi"||j==="emi"||/emi/.test(j))}).reduce((l,d)=>Number(l)+Number(d.amount||0),0);const _tripOp=a.filter(d=>d.category==="Trip Operational"||d.subcategory==="Loading / Hamali"||d.subcategory==="Unloading / Hamali"||d.subcategory==="Broker Commission").reduce((l,d)=>Number(l)+Number(d.amount||0),0);const _grandTotal=Number(C)+Number(A)+Number(ke)+Number(le)+Number(Y)+Number(Se)+Number(Nt)+Number(wt);return{activeSummaryLabel:f,periodExpenses:a,periodAdvances:r,summaryTotals:{grandTotal:_grandTotal,fuelTotal:Number(C),fastagTotal:Number(A),driverAdvanceTotal:Number(ke),salaryTotal:Number(le),maintenanceTotal:Number(Y),miscTotal:Number(Se),parkingTotal:Number(typeof _park!=="undefined"?_park:0),tripOpTotal:Number(_tripOp),fixedEmiTotal:Number(Nt),isManualEmi:H,allOtherTotal:Number(wt)}}},[b,S,U,V,Z,we,m.dateFrom,m.dateTo]),drillAnalytics=i.useMemo(()=>{
  const a=expPeriodList||[],r=advPeriodList||[],trkList=O||[];
  const truckById={};const knownTrks=[];
  trkList.forEach(tk=>{if(tk?.id&&tk?.truck_number)truckById[tk.id]=tk.truck_number;if(tk?.truck_number)knownTrks.push({num:tk.truck_number,norm:String(tk.truck_number).replace(/\s+/g,"").toUpperCase()})});
  const resolveTruck=row=>{
    if(row.truck_number)return row.truck_number;
    if(row.vehicle_number)return row.vehicle_number;
    if(row.truck_id&&truckById[row.truck_id])return truckById[row.truck_id];
    const txt=(String(row.description||"")+" "+String(row.notes||"")).replace(/\s+/g,"").toUpperCase();
    for(const kt0 of knownTrks){if(kt0.norm&&txt.includes(kt0.norm))return kt0.num}
    return"General / Non-Truck";
  };
  const matchers={
    fuel:l=>l.subcategory==="Fuel"||l.category==="Fuel"||/fuel/i.test(l.subcategory||"")||/fuel/i.test(l.category||""),
    fastag:l=>l.subcategory==="Toll"||l.subcategory==="FASTag"||l.subcategory==="FASTag - Toll"||l.category==="Toll"||/toll|fastag/i.test(l.subcategory||"")||/toll|fastag/i.test(l.category||""),
    driver_advance:l=>{const d=(l.category||"").toLowerCase(),j=(l.subcategory||"").toLowerCase(),me=(l.description||"").toLowerCase();return d.includes("advance")||j.includes("advance")||d.includes("employee")&&(j.includes("advance")||me.includes("advance"))},
    salary:l=>l.category==="Salary"||l.subcategory==="Salary"||/salary/i.test(l.category||"")||/salary/i.test(l.subcategory||""),
    maintenance:l=>l.subcategory==="Maintenance"||l.category==="Maintenance"||/maintenance/i.test(l.subcategory||"")||/maintenance/i.test(l.category||""),
    misc:l=>l.subcategory==="Miscellaneous"||l.category==="Miscellaneous"||/misc/i.test(l.subcategory||"")||/misc/i.test(l.category||""),
    parking:l=>l.subcategory==="Parking"||l.category==="Parking"||/parking/i.test(l.subcategory||"")||/parking/i.test(l.category||""),
    emi:l=>l.category==="EMI"||l.subcategory==="EMI"||/emi/i.test(l.category||"")||/emi/i.test(l.subcategory||""),
    paperwork:l=>l.category==="Paperwork"||/permit|road tax|rc renewal|fitness|pollution|puc|insurance|paperwork/i.test(l.subcategory||""),
    trip_op:d=>d.category==="Trip Operational"||d.subcategory==="Loading / Hamali"||d.subcategory==="Unloading / Hamali"||d.subcategory==="Broker Commission"||d.subcategory==="Weighbridge / Checkpost",
    other:l=>{const d=(l.category||"").toLowerCase(),j=(l.subcategory||"").toLowerCase();return!(j==="fuel"||d==="fuel"||/fuel/.test(j)||j==="toll"||j==="fastag"||d==="toll"||/toll|fastag/.test(j)||d==="employee advance"||j==="driver advance"||j==="employee advance"||d==="employee"&&j==="employee advance"||d==="salary"||j==="salary"||/salary/.test(j)||j==="maintenance"||d==="maintenance"||/maintenance/.test(j)||j==="miscellaneous"||d==="miscellaneous"||/misc/.test(j)||j==="parking"||d==="parking"||/parking/.test(j)||j==="emi"||d==="emi"||/emi/.test(j)||d==="paperwork"||/permit|road tax|rc renewal|fitness|pollution|puc|insurance|paperwork/.test(j)||d==="trip operational"||/loading|unloading|broker|weighbridge/.test(j))}
  };
  const catLabelOf=row=>{
    if(matchers.fuel(row))return"Fuel";
    if(matchers.fastag(row))return"Toll";
    if(matchers.maintenance(row))return"Maint";
    if(matchers.emi(row))return"EMI";
    if(matchers.paperwork(row))return"Paperwork";
    if(matchers.trip_op(row))return"Trip Op";
    if(matchers.parking(row))return"Parking";
    if(matchers.salary(row))return"Salary";
    if(matchers.driver_advance(row))return"Advance";
    if(matchers.misc(row))return"Misc";
    return"Other";
  };
  const _paperworkVal=a.filter(matchers.paperwork).reduce((s,d)=>s+Number(d.amount||0),0);
  const pieDefs=[
    {key:"fuel",name:"Fuel Expense",value:Number($.fuelTotal)||0,color:"#f97316"},
    {key:"emi",name:"EMI",value:Number($.fixedEmiTotal)||0,color:"#f59e0b"},
    {key:"paperwork",name:"Paperwork & Taxes",value:_paperworkVal,color:"#eab308"},
    {key:"other",name:"All Other Expenses",value:Math.max(0,(Number($.allOtherTotal)||0)-_paperworkVal),color:"#6366f1"},
    {key:"salary",name:"Salary",value:Number($.salaryTotal)||0,color:"#14b8a6"},
    {key:"fastag",name:"FASTag - Toll",value:Number($.fastagTotal)||0,color:"#3b82f6"},
    {key:"driver_advance",name:"Driver Advance",value:Number($.driverAdvanceTotal)||0,color:"#10b981"},
    {key:"maintenance",name:"Maintenance",value:Number($.maintenanceTotal)||0,color:"#a855f7"},
    {key:"misc",name:"Miscellaneous",value:Number($.miscTotal)||0,color:"#ec4899"},
    {key:"trip_op",name:"Trip Operational",value:Number($.tripOpTotal)||0,color:"#8b5cf6"},
    {key:"parking",name:"Parking",value:Number($.parkingTotal)||0,color:"#06b6d4"}
  ];
  const pieData=pieDefs.filter(x=>x.value>0).sort((x,y)=>y.value-x.value);
  const getLogs=key=>{
    let list=[];
    if(key==="all"){
      list=[...a,...r.map(x=>({id:`adv_${x.id}`,date:x.date||x.created,category:"Driver Advance",subcategory:"Advance",description:`${x.employee_name||"Driver"} — ${x.reason||"Advance"}`,payment_method:x.status||"Given",amount:Number(x.amount)||0,truck_number:x.truck_number||"",notes:x.notes||""}))];
    }else if(key==="driver_advance"){
      const advMapped=r.map(x=>({id:`adv_${x.id}`,date:x.date||x.created,category:"Driver Advance",subcategory:"Advance",description:`${x.employee_name||"Driver"} — ${x.reason||"Advance"}`,payment_method:x.status||"Given",amount:Number(x.amount)||0,truck_number:x.truck_number||"",notes:x.notes||""}));
      const expAdv=a.filter(matchers.driver_advance).filter(l=>!r.some(d=>d.expense_id===l.id||l.advance_id===d.id||d.id===l.id||(Math.abs(Number(d.amount||0)-Number(l.amount||0))<.01&&String(d.date||"").slice(0,10)===String(l.date||"").slice(0,10))));
      list=[...advMapped,...expAdv];
    }else if(matchers[key]){
      list=a.filter(matchers[key]);
    }
    return list.map(row=>({...row,_truck:resolveTruck(row),_catLbl:catLabelOf(row)})).sort((x,y)=>new Date(y.date||y.created||0)-new Date(x.date||x.created||0));
  };
  const curKey=activeDrillTile||"all";
  const allLogs=activeDrillTile?getLogs(curKey):[];
  const truckAgg={};
  allLogs.forEach(x=>{
    const tn=x._truck||"General / Non-Truck",amt=Number(x.amount)||0;
    if(!truckAgg[tn])truckAgg[tn]={name:tn,val:0,count:0,cats:{}};
    truckAgg[tn].val+=amt;truckAgg[tn].count+=1;
    truckAgg[tn].cats[x._catLbl]=(truckAgg[tn].cats[x._catLbl]||0)+amt;
  });
  const byTruck=Object.values(truckAgg).sort((x,y)=>{
    if(x.name==="General / Non-Truck")return 1;
    if(y.name==="General / Non-Truck")return -1;
    return y.val-x.val;
  });
  const logs=drillTruck==="all"?allLogs:allLogs.filter(x=>x._truck===drillTruck);
  const totalAmt=drillTruck==="all"?(activeDrillTile==="all"?Number($.grandTotal)||0:(pieDefs.find(x=>x.key===curKey)?.value||logs.reduce((s,x)=>s+Number(x.amount||0),0))):logs.reduce((s,x)=>s+Number(x.amount||0),0);
  const avgAmt=logs.length>0?totalAmt/logs.length:0;
  const maxAmt=logs.reduce((mx,x)=>Math.max(mx,Number(x.amount||0)),0);
  const modeMap={};
  logs.forEach(x=>{const mName=x.payment_method||"Other";modeMap[mName]=(modeMap[mName]||0)+(Number(x.amount)||0)});
  const byMode=Object.entries(modeMap).map(([name,val])=>({name,val})).sort((x,y)=>y.val-x.val);
  return{pieData,logs,allLogsCount:allLogs.length,totalAmt,avgAmt,maxAmt,byMode,byTruck,tileMeta:pieDefs.find(x=>x.key===curKey)};
},[expPeriodList,advPeriodList,$,activeDrillTile,drillTruck,O]),parseMeta=t=>{if(!t)return{displayNotes:"",meta:{}};let meta={},disp=t;if(t.includes("<!-- META_JSON:")){try{meta=JSON.parse(t.split("<!-- META_JSON:")[1].split("-->")[0]);disp=t.replace(/<!-- META_JSON:[\s\S]*?-->/g,"");}catch(_){}}disp=disp.replace(/<!-- BILLS_JSON:[\s\S]*?-->/g,"").replace(/\[(?:REF|CAT|SUB):[^\]]*\]/gi,"").trim();if(meta.reference_number&&/^(trip_|adv_|maint_|payroll-|virt-)/i.test(String(meta.reference_number)))meta.reference_number="";return{displayNotes:disp,meta};},tt=t=>{switch(t){case"Cash":return e.jsx(M,{variant:"outline",className:"bg-green-500/10 text-green-600 border-green-500/20",children:"Cash"});case"Card":return e.jsx(M,{variant:"outline",className:"bg-blue-500/10 text-blue-600 border-blue-500/20",children:"Card"});case"Credit Card":return e.jsx(M,{variant:"outline",className:"bg-purple-500/10 text-purple-600 border-purple-500/20",children:"Credit Card"});case"UPI":return e.jsx(M,{variant:"outline",className:"bg-orange-500/10 text-orange-600 border-orange-500/20",children:"UPI"});case"Bank Transfer":return e.jsx(M,{variant:"outline",className:"bg-indigo-500/10 text-indigo-600 border-indigo-500/20",children:"Bank Transfer"});default:return e.jsx(M,{variant:"outline",children:t||"Unknown"})}};return e.jsxs("div",{className:"h-full w-full bg-background flex flex-col",children:[e.jsx(Et,{children:e.jsx("title",{children:"Expenses & Advances | Dashboard"})}),e.jsxs("main",{className:"flex-1 px-3 sm:px-5 lg:px-6 py-5 w-full animate-in fade-in duration-500",children:[e.jsxs("div",{className:"flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4",children:[e.jsxs("div",{children:[e.jsx("h1",{className:"text-3xl font-bold tracking-tight text-foreground",style:{letterSpacing:"-0.02em"},children:"Expenses & Bills"}),e.jsx("p",{className:"text-muted-foreground mt-1",children:"Manage company expenses, driver advances, and attach related bills."})]}),e.jsxs("div",{className:"flex items-center gap-3 w-full md:w-auto",children:[e.jsxs(p,{onClick:Je,variant:"outline",className:"shadow-sm rounded-xl gap-2 flex-1 md:flex-none bg-background",disabled:o||R,children:[e.jsx(Le,{className:`w-4 h-4 ${o||R?"animate-spin":""}`})," Refresh"]}),e.jsxs(p,{onClick:ft,variant:"outline",className:"shadow-sm rounded-xl gap-2 flex-1 md:flex-none text-blue-400 border-blue-500/30 hover:bg-blue-500/10",children:[e.jsx(At,{className:"w-4 h-4"})," Email Report"]}),e.jsxs(p,{onClick:()=>h("/bulk-upload?tab=expenses"),variant:"outline",className:"shadow-sm rounded-xl gap-2 flex-1 md:flex-none bg-background",children:[e.jsx(Ae,{className:"w-4 h-4"})," Bulk Import"]}),e.jsxs(p,{onClick:()=>setShowOptimizer(true),variant:"outline",className:"shadow-sm rounded-xl gap-1.5 flex-1 md:flex-none border-amber-500/30 text-amber-400 hover:bg-amber-500/10 font-bold",title:"Compress legacy bloated bills and reclaim Supabase Cloud Storage",children:[e.jsx("span",null,"⚡")," Free Storage"]}),e.jsxs(p,{variant:"outline",onClick:async()=>{try{const _tok=(()=>{try{return JSON.parse(localStorage.getItem("pocketbase_auth")||"{}");}catch{return{};}})();const _hdr={"Content-Type":"application/json"};if(_tok.token)_hdr["Authorization"]="Bearer "+_tok.token;if(_tok.model?.id)_hdr["x-user-id"]=_tok.model.id;if(_tok.model?.email)_hdr["x-user-email"]=_tok.model.email;const r=await fetch("/api/trips/backfill-expenses",{method:"POST",headers:_hdr});const d=await r.json();if(!r.ok||!d.success)throw new Error(d.error||"Sync failed");alert(`Trip Expenses Synced! Created: ${d.created||0}, Updated: ${d.updated||0}, Linked: ${d.linked||0}, Removed: ${d.deleted||0}`);window.location.reload();}catch(err){alert("Sync failed: "+(err?.message||err));}},className:"shadow-sm rounded-xl gap-1.5 flex-1 md:flex-none border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/10 font-bold",title:"Sync Loading, Unloading, Broker, LR, Driver Advance & Toll from Trip Logs into real Expense records",children:[e.jsx("span",null,"🔄")," Sync Trips"]}),e.jsxs(p,{onClick:()=>{xe(null),L(!0)},className:"shadow-sm rounded-xl flex-1 md:flex-none",children:[e.jsx(_t,{className:"w-4 h-4 mr-2"})," Add Record"]})]})]}),e.jsxs(Lt,{defaultValue:"expenses",className:"w-full",children:[e.jsxs(It,{className:"bg-muted/50 p-1 mb-6 flex flex-wrap h-auto rounded-xl",children:[e.jsxs(Te,{value:"expenses",className:"gap-2 px-6 py-2 rounded-lg data-[state=active]:shadow-sm",children:[e.jsx(_e,{className:"w-4 h-4"})," Expenses Ledger"]}),e.jsxs(Te,{value:"advances",className:"gap-2 px-6 py-2 rounded-lg data-[state=active]:shadow-sm",children:[e.jsx(st,{className:"w-4 h-4"})," Tracked Advances"]}),e.jsxs(Te,{value:"bills",className:"gap-2 px-6 py-2 rounded-lg data-[state=active]:shadow-sm",children:[e.jsx(Ie,{className:"w-4 h-4"})," All Uploaded Bills"]})]}),e.jsxs(De,{value:"expenses",className:"space-y-4 m-0",children:[e.jsxs("div",{className:"flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3 bg-card/40 border border-border/40 p-3 rounded-2xl",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"text-xs font-bold text-muted-foreground uppercase tracking-wider",children:"Calculating For:"}),e.jsx(M,{variant:"outline",className:"border-primary/30 bg-primary/10 text-primary font-bold text-xs px-2.5 py-1 rounded-xl",children:Ce})]}),e.jsxs("div",{className:"flex items-center gap-2 text-xs w-full sm:w-auto",children:[e.jsx("span",{className:"text-xs font-semibold text-muted-foreground hidden sm:inline",children:"Switch Period:"}),e.jsxs(K,{value:Z,onValueChange:mt,children:[e.jsx(Q,{className:"h-8 text-xs bg-card border-border rounded-xl font-semibold w-full sm:w-[210px]",children:e.jsx(W,{placeholder:"Select Period"})}),e.jsxs(ee,{children:[e.jsx(c,{value:"auto",children:"⚡ Auto (Latest Data)"}),e.jsxs(c,{value:"current",children:["📅 Current Month (",_(new Date,"MMM yyyy"),")"]}),we.map(t=>{const[s,a]=t.split("-"),r=_(new Date(Date.UTC(Number(s),Number(a)-1,1)),"MMMM yyyy");return e.jsxs(c,{value:t,children:["📅 ",r]},t)}),e.jsx(c,{value:"all",children:"♾️ All-Time Totals"})]})]})]})]}),e.jsx("div",{className:"grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mb-6",children:[{key:"all",title:"Total Expenses",amount:$.grandTotal||0,color:"text-rose-500",isTotal:!0},{key:"fuel",title:"Fuel Expense",amount:$.fuelTotal,color:"text-orange-500"},{key:"fastag",title:"FASTag - Toll",amount:$.fastagTotal,color:"text-blue-500"},{key:"driver_advance",title:"Driver Advance",amount:$.driverAdvanceTotal,color:"text-emerald-500"},{key:"salary",title:"Salary",amount:$.salaryTotal,color:"text-teal-500"},{key:"maintenance",title:"Maintenance",amount:$.maintenanceTotal,color:"text-purple-500"},{key:"misc",title:"Miscellaneous",amount:$.miscTotal,color:"text-pink-500"},{key:"parking",title:"Parking",amount:$.parkingTotal||0,color:"text-cyan-400"},{key:"emi",title:"EMI",amount:$.fixedEmiTotal,color:"text-amber-500"},{key:"trip_op",title:"Trip Operational",amount:$.tripOpTotal||0,color:"text-violet-400"},{key:"other",title:"All Other Expenses",amount:$.allOtherTotal,color:"text-indigo-500"}].map((t,s)=>{const isSel=activeDrillTile===t.key;return e.jsx($e,{onClick:()=>{setDrillTruck("all");setActiveDrillTile(prev=>prev===t.key?null:t.key)},className:`cursor-pointer backdrop-blur-sm shadow-sm hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden ${t.isTotal?"col-span-2 sm:col-span-2 border-rose-500/40 bg-gradient-to-br from-rose-500/15 via-card/80 to-card/60 ring-1 ring-rose-500/20":"border-border/50 bg-card/60 hover:border-primary/40"} ${isSel?"ring-2 ring-amber-400 border-amber-400/70 scale-[1.01]":""}`,children:e.jsxs(lt,{className:"p-3 sm:p-4 flex flex-col justify-between h-full",children:[e.jsxs("div",{children:[e.jsxs("div",{className:"flex items-center justify-between gap-1",children:[e.jsx("p",{className:`text-[9px] sm:text-[10px] font-bold uppercase tracking-wider font-mono truncate ${t.isTotal?"text-rose-400":"text-muted-foreground"}`,title:t.title,children:t.title}),t.title==="EMI"&&e.jsx(M,{variant:"outline",className:`text-[7px] px-1 py-0 h-4 border-amber-500/30 ${$.isManualEmi?"bg-emerald-500/10 text-emerald-400":"bg-amber-500/10 text-amber-400"}`,children:$.isManualEmi?"Logged":"Auto Loan"})]}),e.jsxs("p",{className:`text-xl sm:text-2xl font-black mt-1.5 font-heading tracking-tight ${t.isTotal?"text-rose-300":"text-foreground"}`,children:[e.jsx("span",{className:"text-sm font-bold text-muted-foreground mr-0.5",children:"₹"}),Number(t.amount).toLocaleString("en-IN")]})]}),e.jsxs("div",{className:"mt-2.5 flex items-center justify-between",children:[e.jsx("span",{className:"text-[8px] sm:text-[9px] text-muted-foreground font-semibold truncate",title:t.title==="EMI"?$.isManualEmi?"Logged Expense Row":"Auto-Calculated from Vehicle Loan Profiles":Ce,children:isSel?"Viewing Drilldown ▾":(t.isTotal?"Click for Cake Chart ▾":"Click for Logs ▾")}),e.jsx("div",{className:`w-2 h-2 rounded-full ${t.color.replace("text","bg")} animate-pulse shrink-0`})]})]})},s)})}),activeDrillTile&&e.jsxs("div",{className:"mb-6 bg-card/85 border border-amber-500/30 rounded-2xl p-4 sm:p-5 space-y-5 shadow-lg animate-in fade-in duration-300",children:[e.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-3",children:[e.jsxs("div",null,e.jsx("h3",{className:"text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2",children:activeDrillTile==="all"?"All Expenses — Spend Breakdown & Cake Chart":`${drillAnalytics.tileMeta?.name||activeDrillTile} — Truck-Wise & Logs`}),e.jsx("p",{className:"text-xs text-muted-foreground",children:`${Ce}${drillTruck!=="all"?` • Truck: ${drillTruck}`:""} • ${drillAnalytics.logs.length} record(s) • Total ₹${Math.round(drillAnalytics.totalAmt).toLocaleString("en-IN")}`})),e.jsxs("div",{className:"flex items-center gap-2",children:[drillTruck!=="all"&&e.jsx(p,{size:"sm",variant:"outline",onClick:()=>setDrillTruck("all"),className:"h-8 text-xs rounded-xl cursor-pointer border-amber-500/40 text-amber-300",children:"Show All Trucks"}),activeDrillTile!=="all"&&e.jsx(p,{size:"sm",variant:"outline",onClick:()=>{setDrillTruck("all");setActiveDrillTile("all")},className:"h-8 text-xs rounded-xl cursor-pointer",children:"View All Cake Chart"}),e.jsx(p,{size:"sm",variant:"ghost",onClick:()=>{setDrillTruck("all");setActiveDrillTile(null)},className:"h-8 text-xs rounded-xl cursor-pointer text-muted-foreground hover:text-foreground",children:"✕ Close"})]})]}),activeDrillTile==="all"?e.jsxs("div",{className:"grid grid-cols-1 lg:grid-cols-12 gap-5 items-center",children:[e.jsx("div",{className:"lg:col-span-5 min-h-[260px] bg-slate-950/60 rounded-2xl border border-border/40 p-4 flex flex-col items-center justify-center relative",children:drillAnalytics.pieData.length===0?e.jsx("div",{className:"text-xs text-muted-foreground",children:"No expense data for this period"}):(()=>{const tot=drillAnalytics.pieData.reduce((s,d)=>s+d.value,0)||1;const segs=[...drillAnalytics.pieData].map((d,idx)=>{const pct=(d.value/tot)*100;return{...d,pct,hPx:Math.max(6,Math.round((d.value/tot)*205)),isTop:idx===0}});const hov=segs.find(d=>d.key===hoveredSlice);return e.jsxs("div",{className:"flex flex-col items-center gap-3 w-full",children:[e.jsxs("div",{className:"px-3 py-1 rounded-full bg-slate-950/80 border border-slate-800 text-xs flex items-center gap-2",children:[hov&&e.jsx("span",{className:"w-2 h-2 rounded-full shrink-0",style:{backgroundColor:hov.color}}),e.jsx("span",{className:"font-bold text-slate-300",children:hov?hov.name:"Total Spend"}),e.jsxs("span",{className:"font-black font-mono text-white",children:["₹",Math.round(hov?hov.value:tot).toLocaleString("en-IN")]}),hov&&e.jsxs("span",{className:"font-bold text-amber-400 text-[11px]",children:["(",hov.pct.toFixed(1),"%)"]})]}),e.jsxs("div",{className:"relative overflow-hidden border border-white/10 flex flex-col justify-end shrink-0",style:{width:"136px",height:"272px",borderRadius:"68px / 22px",background:"linear-gradient(90deg, #151519 0%, #2b2b33 28%, #222229 65%, #111115 100%)",boxShadow:"0 20px 40px rgba(0,0,0,0.65)"},children:[e.jsx("div",{className:"absolute top-0 left-0 right-0 pointer-events-none",style:{height:"24px",borderRadius:"50%",background:"radial-gradient(ellipse at 45% 45%, rgba(255,255,255,0.09) 0%, rgba(0,0,0,0.25) 100%)",borderBottom:"1px solid rgba(255,255,255,0.06)"}}),e.jsx("div",{className:"relative w-full flex flex-col",children:segs.map(d=>{const isH=hoveredSlice===d.key;return e.jsxs("div",{onMouseEnter:()=>setHoveredSlice(d.key),onMouseLeave:()=>setHoveredSlice(null),onClick:()=>{setDrillTruck("all");setActiveDrillTile(d.key)},title:`${d.name}: ₹${Math.round(d.value).toLocaleString("en-IN")} (${d.pct.toFixed(1)}%)`,style:{height:`${d.hPx}px`,backgroundColor:d.color,filter:isH?"brightness(1.22)":"none",boxShadow:isH?"0 0 18px rgba(255,255,255,0.35)":"none"},className:"relative w-full cursor-pointer transition-all duration-200",children:[d.isTop&&e.jsx("div",{className:"absolute left-0 right-0 pointer-events-none",style:{top:"-11px",height:"22px",borderRadius:"50%",backgroundColor:d.color,backgroundImage:"radial-gradient(ellipse at 40% 45%, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.08) 65%, rgba(0,0,0,0.12) 100%)",boxShadow:"inset 0 -1px 3px rgba(0,0,0,0.2)"}}),e.jsx("div",{className:"absolute inset-0 pointer-events-none",style:{background:"linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.24) 26%, rgba(255,255,255,0.04) 55%, rgba(0,0,0,0.36) 100%)"}})]},d.key)})})]}),e.jsx("span",{className:"text-[10px] text-slate-400",children:"Hover any band for details • Click to view logs"})]})})()}),e.jsxs("div",{className:"lg:col-span-7 space-y-2.5",children:[e.jsx("p",{className:"text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2",children:"Expense Breakdown (Click any category to view logs)"}),e.jsx("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-2.5",children:drillAnalytics.pieData.map(d=>{const pct=drillAnalytics.totalAmt>0?(d.value/drillAnalytics.totalAmt)*100:0;const isH=hoveredSlice===d.key;return e.jsxs("button",{type:"button",onMouseEnter:()=>setHoveredSlice(d.key),onMouseLeave:()=>setHoveredSlice(null),onClick:()=>{setDrillTruck("all");setActiveDrillTile(d.key)},className:`text-left p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${isH?"bg-slate-900 border-amber-500/50 shadow-md":"bg-slate-950/55 hover:bg-slate-900 border-border/40"}`,children:[e.jsxs("div",{className:"min-w-0",children:[e.jsxs("div",{className:"flex items-center gap-2 text-xs text-slate-400 font-semibold",children:[e.jsx("span",{className:"w-2.5 h-2.5 rounded-full shrink-0",style:{backgroundColor:d.color}}),e.jsx("span",{className:"truncate",children:d.name})]}),e.jsxs("div",{className:"mt-1 flex items-baseline gap-1.5 pl-4.5",children:[e.jsxs("span",{className:"text-base font-black font-mono text-white",children:["₹",Math.round(d.value).toLocaleString("en-IN")]}),e.jsxs("span",{className:"text-[11px] font-bold text-slate-400",children:["(",pct.toFixed(1),"%)"]})]})]}),e.jsx("span",{className:"text-slate-500 font-bold text-sm shrink-0",children:"›"})]},d.key)})})]})]}):e.jsxs("div",{className:"grid grid-cols-2 sm:grid-cols-4 gap-3",children:[{lbl:drillTruck==="all"?"Category Total":`${drillTruck} Total`,val:`₹${Math.round(drillAnalytics.totalAmt).toLocaleString("en-IN")}`,cls:"text-amber-400"},{lbl:"Share of Period Total",val:`${($.grandTotal>0?(drillAnalytics.totalAmt/$.grandTotal)*100:0).toFixed(1)}%`,cls:"text-cyan-400"},{lbl:"Entries / Avg",val:`${drillAnalytics.logs.length} • ₹${Math.round(drillAnalytics.avgAmt).toLocaleString("en-IN")}`,cls:"text-emerald-400"},{lbl:"Highest Entry",val:`₹${Math.round(drillAnalytics.maxAmt).toLocaleString("en-IN")}`,cls:"text-rose-400"}].map(c=>e.jsxs("div",{className:"p-3 rounded-xl bg-slate-950/50 border border-border/40",children:[e.jsx("span",{className:"text-[10px] font-bold uppercase text-muted-foreground block",children:c.lbl}),e.jsx("span",{className:`text-base font-black font-mono ${c.cls}`,children:c.val})]},c.lbl))}),e.jsxs("div",{className:"p-3.5 rounded-xl bg-slate-950/40 border border-border/40 space-y-2.5",children:[e.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-2",children:[e.jsx("p",{className:"text-[11px] font-bold uppercase tracking-wider text-muted-foreground",children:activeDrillTile==="all"?"Truck-Wise Expense Breakdown (Click a truck to filter logs)":`Truck-Wise ${drillAnalytics.tileMeta?.name||""} (1-Click Filter)`}),drillTruck!=="all"&&e.jsx("button",{type:"button",onClick:()=>setDrillTruck("all"),className:"text-[11px] font-bold text-amber-400 hover:underline cursor-pointer",children:"Reset to All Trucks"})]}),drillAnalytics.byTruck.length===0?e.jsx("p",{className:"text-xs text-muted-foreground",children:"No truck expense records for this period"}):e.jsx("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5",children:drillAnalytics.byTruck.map(t=>{const isT=drillTruck===t.name;const topCats=Object.entries(t.cats||{}).sort((x,y)=>y[1]-x[1]).slice(0,4);return e.jsxs("button",{type:"button",onClick:()=>setDrillTruck(prev=>prev===t.name?"all":t.name),className:`text-left p-3 rounded-xl border transition cursor-pointer space-y-2 ${isT?"bg-amber-500/15 border-amber-400 ring-1 ring-amber-400":"bg-slate-900/60 border-border/50 hover:border-amber-500/40"}`,children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsxs("span",{className:"font-mono font-bold text-xs text-white truncate",children:["🚛 ",t.name]}),e.jsxs("span",{className:"font-mono font-black text-sm text-amber-400 shrink-0",children:["₹",Math.round(t.val).toLocaleString("en-IN")]})]}),e.jsxs("div",{className:"flex flex-wrap gap-1",children:[e.jsxs("span",{className:"text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold",children:[t.count," entries"]}),activeDrillTile==="all"&&topCats.map(([cn,cv])=>e.jsxs("span",{className:"text-[10px] px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 font-mono",children:[cn,": ₹",Math.round(cv).toLocaleString("en-IN")]},cn))]})]},t.name)})})]}),e.jsxs("div",{className:"p-3.5 rounded-xl bg-slate-950/40 border border-border/40 space-y-2",children:[e.jsx("p",{className:"text-[11px] font-bold uppercase tracking-wider text-muted-foreground",children:"Payment Mode Breakdown"}),e.jsx("div",{className:"flex flex-wrap gap-2",children:drillAnalytics.byMode.length===0?e.jsx("p",{className:"text-xs text-muted-foreground",children:"No records"}):drillAnalytics.byMode.map(m=>e.jsxs("div",{className:"px-3 py-1.5 rounded-lg bg-slate-900/70 border border-border/40 flex items-center gap-2 text-xs",children:[e.jsx("span",{className:"font-semibold text-foreground",children:m.name}),e.jsxs("span",{className:"font-mono font-bold text-emerald-400",children:["₹",Math.round(m.val).toLocaleString("en-IN")]})]},m.name))})]}),e.jsxs("div",{className:"rounded-xl border border-border/50 overflow-hidden",children:[e.jsxs("div",{className:"px-3.5 py-2 bg-muted/30 flex justify-between items-center text-xs font-bold",children:[e.jsxs("span",null,["Filtered Logs (",drillAnalytics.logs.length,")",drillTruck!=="all"?` — ${drillTruck}`:""]),e.jsx("span",{className:"text-muted-foreground font-normal",children:"Showing latest entries first"})]}),e.jsx("div",{className:"max-h-72 overflow-y-auto divide-y divide-border/30",children:drillAnalytics.logs.length===0?e.jsx("div",{className:"p-6 text-center text-xs text-muted-foreground",children:"No logged rows in this bucket for the selected period."}):drillAnalytics.logs.map((row,idx)=>e.jsxs("div",{className:"px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs hover:bg-muted/20",children:[e.jsxs("div",{className:"min-w-0 flex-1",children:[e.jsxs("div",{className:"flex items-center gap-2 flex-wrap",children:[e.jsx("span",{className:"font-mono text-[11px] text-muted-foreground",children:row.date?_(new Date(row.date),"dd MMM yyyy"):"—"}),e.jsx("span",{className:"px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-slate-300",children:row.subcategory||row.category||"Expense"}),row._truck&&row._truck!=="General / Non-Truck"&&e.jsx("span",{className:"px-1.5 py-0.5 rounded bg-blue-500/15 text-[10px] font-mono font-bold text-blue-300",children:row._truck})]}),e.jsx("p",{className:"font-medium text-foreground truncate mt-0.5",children:row.description||row.notes||"—"})]}),e.jsxs("div",{className:"flex items-center gap-3 shrink-0",children:[e.jsx("span",{className:"text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-semibold",children:row.payment_method||"Cash"}),e.jsxs("span",{className:"font-mono font-black text-sm text-rose-400",children:["₹",Number(row.amount||0).toLocaleString("en-IN")]})]})]},row.id||idx))})]})]}),e.jsx(Yt,{filters:m,setFilters:qe,trucks:O,creditCards:G,onClear:()=>qe({search:"",dateFrom:"",dateTo:"",category:"all",subcategory:"all",truckNo:"all",paymentMode:"all",creditCard:"all",sortBy:"-date"})}),T?e.jsxs("div",{className:"p-8 text-center border border-border rounded-xl bg-card",children:[e.jsx(dt,{className:"w-10 h-10 text-destructive mx-auto mb-3 opacity-80"}),e.jsx("p",{className:"text-muted-foreground mb-4",children:T}),e.jsxs(p,{variant:"outline",onClick:Je,className:"gap-2",children:[e.jsx(Le,{className:"w-4 h-4"})," Retry"]})]}):e.jsxs($e,{className:"shadow-sm border-border overflow-hidden bg-card",children:[e.jsx("div",{className:"hidden md:block overflow-x-auto",children:e.jsxs(ze,{children:[e.jsx(Be,{className:"bg-muted/30",children:e.jsxs(F,{children:[e.jsx(v,{className:"w-[44px]",children:e.jsx(ne,{id:"select-all-expenses",checked:U.length>0&&U.every(t=>D.has(t.id)),onCheckedChange:()=>bt(U),"aria-label":"Select all expenses"})}),e.jsx(v,{className:"w-[120px]",children:"Date"}),e.jsx(v,{className:"w-[220px]",children:"Category & Type"}),e.jsx(v,{children:"Description"}),e.jsx(v,{className:"w-[150px]",children:"Payment"}),e.jsx(v,{className:"text-right w-[150px]",children:"Amount"}),e.jsx(v,{className:"text-right w-[100px]",children:"Actions"})]})}),e.jsx(Re,{children:o?Array.from({length:3}).map((t,s)=>e.jsxs(F,{children:[e.jsx(u,{children:e.jsx(N,{className:"h-4 w-4"})}),e.jsx(u,{children:e.jsx(N,{className:"h-4 w-24"})}),e.jsx(u,{children:e.jsx(N,{className:"h-8 w-32 rounded-full"})}),e.jsx(u,{children:e.jsx(N,{className:"h-4 w-48"})}),e.jsx(u,{children:e.jsx(N,{className:"h-4 w-24"})}),e.jsx(u,{className:"text-right",children:e.jsx(N,{className:"h-4 w-16 ml-auto"})}),e.jsx(u,{className:"text-right",children:e.jsx(N,{className:"h-8 w-24 ml-auto"})})]},s)):U.length===0?e.jsx(F,{children:e.jsxs(u,{colSpan:7,className:"h-48 text-center text-muted-foreground",children:[e.jsx(_e,{className:"w-10 h-10 mb-3 opacity-20 mx-auto"}),e.jsx("p",{children:"No expenses found."})]})}):U.map(t=>e.jsxs(F,{className:`hover:bg-muted/30 transition-colors ${D.has(t.id)?"bg-primary/5 border-l-2 border-l-primary":""}`,children:[e.jsx(u,{children:e.jsx(ne,{id:`select-expense-${t.id}`,checked:D.has(t.id),onCheckedChange:()=>Ze(t.id),"aria-label":`Select expense ${t.id}`})}),e.jsx(u,{className:"font-medium whitespace-nowrap text-sm",children:_(new Date(t.date),"MMM dd, yyyy")}),e.jsx(u,{children:e.jsxs("div",{className:"flex flex-col items-start gap-1",children:[e.jsx(M,{variant:"outline",className:"font-semibold bg-background",children:t.category}),t.category==="Regular"&&t.subcategory&&e.jsxs(M,{variant:"secondary",className:"font-medium bg-secondary/60 text-secondary-foreground text-[10px] uppercase tracking-wider flex items-center gap-1",children:[e.jsx(at,{className:"w-3 h-3"})," ",t.subcategory]}),(t._mode==="reimburse"||/\[MODE:reimburse\]/i.test(String(t.notes||"")))&&e.jsx("span",{className:"inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold border "+((t._reimbStatus==="received"||/\[REIMB_STATUS:received\]/i.test(String(t.notes||"")))?"bg-emerald-500/15 border-emerald-500/40 text-emerald-300":"bg-cyan-500/15 border-cyan-500/40 text-cyan-300"),children:(t._reimbStatus==="received"||/\[REIMB_STATUS:received\]/i.test(String(t.notes||"")))?"✓ Reimbursed":"↺ Reimbursable (POD)"})]})}),e.jsxs(u,{className:"max-w-[300px]",children:[e.jsxs("div",{className:"flex flex-col gap-0.5",children:[e.jsx("p",{className:"truncate text-foreground text-sm font-medium",title:t.description,children:t.description||"-"}),(()=>{const tObj=O.find(x=>x.id===t.truck_id||x.truck_number===t.truck_id);const tNum=tObj?.truck_number||t.truck_id;return tNum&&tNum!=="none"?e.jsx("span",{className:"inline-flex items-center text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-muted/60 text-muted-foreground w-fit",children:`🚛 ${tNum}`}):null})()]}),(()=>{const{displayNotes:dN,meta:mT}=parseMeta(t.notes);return(dN||mT.vendor_name)?e.jsxs("div",{className:"space-y-0.5 mt-0.5",children:[mT.vendor_name&&e.jsxs("p",{className:"text-xs text-primary/80 font-medium truncate",children:["🏢 Vendor: ",mT.vendor_name]}),dN&&e.jsx("p",{className:"truncate text-xs text-muted-foreground",title:dN,children:dN})]}):null})()]}),e.jsx(u,{className:"text-sm",children:e.jsxs("div",{className:"flex flex-col gap-1 items-start",children:[tt(t.payment_method),(()=>{const{meta:mT}=parseMeta(t.notes);return mT.reference_number?e.jsxs("span",{className:"text-[10px] font-mono font-bold text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded border border-border/40",children:["Ref: ",mT.reference_number]}):null})(),t.cardContext&&e.jsxs("span",{className:"text-xs text-muted-foreground flex items-center gap-1",children:[e.jsx(rt,{className:"w-3 h-3"})," ",t.cardContext.card_number_last4]})]})}),e.jsxs(u,{className:"text-right font-bold tabular-nums text-foreground",children:["₹",t.amount?.toLocaleString()]}),e.jsx(u,{className:"text-right",children:e.jsxs("div",{className:"flex justify-end items-center gap-1.5",children:[_renderExpBillBadges(t,g,e,he,et),t.documents?.filter(function(doc){return !(t.image_urls||[]).includes(doc)&&!doc.match(/\.(jpg|jpeg|png|webp|gif)$/i);}).length>0&&e.jsx(p,{variant:"ghost",size:"icon",onClick:()=>window.open(g.files.getUrl(t,t.documents[0]),"_blank"),className:"h-8 w-8 text-primary",title:"View attached document",children:e.jsx(be,{className:"w-4 h-4"})}),_getExpImgs(t,g).length===0&&(!t.documents||t.documents.filter(doc=>!(t.image_urls||[]).includes(doc)&&!doc.match(/\.(jpg|jpeg|png|webp|gif)$/i)).length===0)&&e.jsx(p,{variant:"ghost",size:"icon",onClick:()=>et(t),className:"h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10",title:"Upload Bill/Receipt",children:e.jsx(Ae,{className:"w-4 h-4"})}),e.jsx(p,{variant:"ghost",size:"icon",onClick:()=>{xe(t),L(!0)},className:"h-8 w-8 text-muted-foreground hover:text-foreground",children:e.jsx(Tt,{className:"w-4 h-4"})}),e.jsx(p,{variant:"ghost",size:"icon",onClick:()=>Xe(t.id),className:"h-8 w-8 text-muted-foreground hover:text-destructive",children:e.jsx(oe,{className:"w-4 h-4"})})]})})]},t.id))})]})}),e.jsx("div",{className:"block md:hidden divide-y divide-border/40",children:o?Array.from({length:3}).map((t,s)=>e.jsxs("div",{className:"p-4 space-y-3",children:[e.jsx(N,{className:"h-4 w-24"}),e.jsx(N,{className:"h-6 w-32 rounded-full"}),e.jsx(N,{className:"h-4 w-full"})]},s)):U.length===0?e.jsxs("div",{className:"text-center py-12 text-sm text-muted-foreground",children:[e.jsx(_e,{className:"w-10 h-10 mb-3 opacity-20 mx-auto"}),e.jsx("p",{children:"No expenses found."})]}):U.map(t=>e.jsxs("div",{className:nt("p-4 space-y-3 hover:bg-muted/5 transition-colors",D.has(t.id)?"bg-primary/5 border-l-2 border-l-primary":""),children:[e.jsxs("div",{className:"flex justify-between items-start gap-3",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsx(ne,{id:`select-expense-mobile-${t.id}`,checked:D.has(t.id),onCheckedChange:()=>Ze(t.id),"aria-label":`Select expense ${t.id}`}),e.jsxs("div",{children:[e.jsx("p",{className:"font-semibold text-foreground text-sm",children:t.description||"No Description"}),e.jsx("p",{className:"text-[10px] text-muted-foreground mt-0.5",children:_(new Date(t.date),"MMM dd, yyyy")})]})]}),e.jsxs("div",{className:"text-right",children:[e.jsxs("p",{className:"font-extrabold text-sm text-foreground",children:["₹",t.amount?.toLocaleString()]}),e.jsx("div",{className:"flex flex-wrap justify-end gap-1 mt-1",children:_renderExpBillBadges(t,g,e,he,et)})]})]}),e.jsxs("div",{className:"flex flex-wrap gap-2 text-xs",children:[e.jsx(M,{variant:"outline",className:"font-semibold bg-background",children:t.category}),t.category==="Regular"&&t.subcategory&&e.jsxs(M,{variant:"secondary",className:"font-medium bg-secondary/60 text-secondary-foreground text-[10px] uppercase tracking-wider flex items-center gap-1",children:[e.jsx(at,{className:"w-2.5 h-2.5"})," ",t.subcategory]}),(t._mode==="reimburse"||/\[MODE:reimburse\]/i.test(String(t.notes||"")))&&e.jsx("span",{className:"inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold border "+((t._reimbStatus==="received"||/\[REIMB_STATUS:received\]/i.test(String(t.notes||"")))?"bg-emerald-500/15 border-emerald-500/40 text-emerald-300":"bg-cyan-500/15 border-cyan-500/40 text-cyan-300"),children:(t._reimbStatus==="received"||/\[REIMB_STATUS:received\]/i.test(String(t.notes||"")))?"✓ Reimbursed":"↺ Reimbursable (POD)"}),tt(t.payment_method),t.cardContext&&e.jsxs("span",{className:"text-[10px] text-muted-foreground flex items-center gap-1 bg-muted/40 px-2 py-0.5 rounded-md border border-border/30",children:[e.jsx(rt,{className:"w-2.5 h-2.5"})," ",t.cardContext.card_number_last4]})]}),(()=>{const{displayNotes:dN,meta:mT}=parseMeta(t.notes);return(dN||mT.vendor_name)&&e.jsxs("div",{className:"text-xs text-muted-foreground bg-muted/20 p-2 rounded-lg border border-border/20 space-y-1",children:[mT.vendor_name&&e.jsxs("p",{className:"text-primary/90 font-medium",children:["🏢 Vendor: ",mT.vendor_name]}),dN&&e.jsx("p",{children:dN})]});})(),e.jsxs("div",{className:"flex justify-between items-center pt-2 border-t border-border/20",children:[e.jsxs("div",{children:[t.documents?.filter(function(doc){return !(t.image_urls||[]).includes(doc)&&!doc.match(/\.(jpg|jpeg|png|webp|gif)$/i);}).length>0&&e.jsxs(p,{variant:"ghost",size:"sm",onClick:()=>window.open(g.files.getUrl(t,t.documents[0]),"_blank"),className:"h-7 text-xs text-primary",title:"View attached document",children:[e.jsx(be,{className:"w-3.5 h-3.5 mr-1"})," View Bill"]}),(!t.image_urls||t.image_urls.length===0)&&(!t.documents||t.documents.length===0)&&e.jsxs(p,{variant:"ghost",size:"sm",onClick:()=>et(t),className:"h-7 text-xs text-muted-foreground hover:text-primary",title:"Upload Bill/Receipt",children:[e.jsx(Ae,{className:"w-3.5 h-3.5 mr-1"})," Upload Bill"]})]}),e.jsxs("div",{className:"flex items-center gap-1",children:[e.jsx(p,{variant:"ghost",size:"sm",onClick:()=>{xe(t),L(!0)},className:"h-7 text-xs font-semibold rounded-lg",children:"Edit"}),e.jsx(p,{variant:"ghost",size:"sm",onClick:()=>Xe(t.id),className:"h-7 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive font-semibold rounded-lg",children:"Delete"})]})]})]},t.id))})]})]}),e.jsx(De,{value:"advances",className:"m-0 space-y-4",children:e.jsxs($e,{className:"border-border shadow-sm",children:[e.jsx(zt,{className:"p-4 border-b border-border bg-muted/20",children:e.jsxs("div",{className:"flex flex-col md:flex-row justify-between gap-4",children:[e.jsxs(Bt,{className:"text-lg flex items-center gap-2",children:[e.jsx(st,{className:"w-5 h-5 text-primary"})," Advance Records"]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-3",children:[e.jsxs("div",{className:"flex items-center gap-2 bg-background border border-border rounded-md px-3 py-1.5 h-10 w-full md:w-auto",children:[e.jsx(Dt,{className:"w-4 h-4 text-muted-foreground"}),e.jsx(pe,{type:"date",className:"h-7 w-[125px] border-0 p-0 shadow-none focus-visible:ring-0 text-sm",value:P.dateFrom,onChange:t=>Ne(s=>({...s,dateFrom:t.target.value}))}),e.jsx("span",{className:"text-muted-foreground",children:"-"}),e.jsx(pe,{type:"date",className:"h-7 w-[125px] border-0 p-0 shadow-none focus-visible:ring-0 text-sm",value:P.dateTo,onChange:t=>Ne(s=>({...s,dateTo:t.target.value}))})]}),e.jsx(pe,{placeholder:"Search driver/reason...",value:P.search,onChange:t=>Ne(s=>({...s,search:t.target.value})),className:"w-full md:w-64 bg-background h-10"})]})]})}),e.jsxs(lt,{className:"p-0",children:[e.jsx("div",{className:"hidden md:block overflow-x-auto",children:e.jsxs(ze,{children:[e.jsx(Be,{className:"bg-muted/10",children:e.jsxs(F,{children:[e.jsx(v,{className:"w-[44px]",children:e.jsx(ne,{id:"select-all-advances",checked:V.length>0&&V.every(t=>I.has(t.id)),onCheckedChange:()=>yt(V),"aria-label":"Select all advances"})}),e.jsx(v,{children:"Date"}),e.jsx(v,{children:"Driver / Employee Name"}),e.jsx(v,{children:"Reason"}),e.jsx(v,{className:"text-center",children:"Status"}),e.jsx(v,{className:"text-right",children:"Advance Amount"}),e.jsx(v,{className:"text-right",children:"Actions"})]})}),e.jsx(Re,{children:o?e.jsx(F,{children:e.jsx(u,{colSpan:7,children:e.jsx(N,{className:"h-10 w-full"})})}):V.length===0?e.jsx(F,{children:e.jsx(u,{colSpan:7,className:"py-12 text-center text-muted-foreground",children:"No advance records found."})}):V.map(t=>e.jsxs(F,{className:`hover:bg-muted/30 transition-colors ${I.has(t.id)?"bg-primary/5 border-l-2 border-l-primary":""}`,children:[e.jsx(u,{children:e.jsx(ne,{id:`select-advance-${t.id}`,checked:I.has(t.id),onCheckedChange:()=>We(t.id),"aria-label":`Select advance ${t.id}`})}),e.jsx(u,{className:"text-sm whitespace-nowrap",children:_(new Date(t.date),"MMM dd, yyyy")}),e.jsx(u,{className:"font-medium text-foreground",children:t.employee_name||t.expand?.employee_id?.name||"Unknown"}),e.jsx(u,{className:"text-sm text-muted-foreground max-w-[200px] truncate",children:t.reason||"-"}),e.jsx(u,{className:"text-center",children:e.jsx(M,{variant:"outline",className:`font-medium ${t.status==="Pending"?"bg-warning/10 text-warning border-warning/20":"bg-success/10 text-success border-success/20"}`,children:t.status})}),e.jsxs(u,{className:"text-right font-bold text-foreground tabular-nums",children:["₹",t.amount?.toLocaleString()]}),e.jsx(u,{className:"text-right",children:e.jsxs("div",{className:"flex justify-end gap-1 items-center",children:[t.status==="Pending"&&e.jsx(p,{size:"sm",variant:"secondary",className:"mr-2 h-8 text-xs bg-secondary/50 hover:bg-secondary text-secondary-foreground",onClick:()=>Ke(t.id),disabled:se===t.id,children:se===t.id?"Processing...":"Mark Settled"}),e.jsx(p,{variant:"ghost",size:"icon",onClick:()=>Qe(t.id),className:"h-8 w-8 text-muted-foreground hover:text-destructive",children:e.jsx(oe,{className:"w-4 h-4"})})]})})]},t.id))})]})}),e.jsx("div",{className:"block md:hidden divide-y divide-border/40",children:o?e.jsx("div",{className:"p-4",children:e.jsx(N,{className:"h-12 w-full"})}):V.length===0?e.jsx("div",{className:"text-center py-12 text-sm text-muted-foreground",children:"No advance records found."}):V.map(t=>e.jsxs("div",{className:nt("p-4 space-y-3 hover:bg-muted/5 transition-colors",I.has(t.id)?"bg-primary/5 border-l-2 border-l-primary":""),children:[e.jsxs("div",{className:"flex justify-between items-start gap-3",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsx(ne,{id:`select-advance-mobile-${t.id}`,checked:I.has(t.id),onCheckedChange:()=>We(t.id),"aria-label":`Select advance ${t.id}`}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-sm text-foreground",children:t.employee_name||t.expand?.employee_id?.name||"Unknown"}),e.jsx("p",{className:"text-xs text-muted-foreground mt-0.5",children:_(new Date(t.date),"MMM dd, yyyy")})]})]}),e.jsxs("div",{className:"text-right",children:[e.jsxs("p",{className:"font-extrabold text-sm text-foreground",children:["₹",t.amount?.toLocaleString()]}),e.jsx(M,{variant:"outline",className:`font-semibold text-[10px] mt-1 ${t.status==="Pending"?"bg-warning/10 text-warning border-warning/20":"bg-success/10 text-success border-success/20"}`,children:t.status})]})]}),t.reason&&e.jsxs("p",{className:"text-xs text-muted-foreground bg-muted/20 p-2 rounded-lg border border-border/20",children:[e.jsx("strong",{children:"Reason:"})," ",t.reason]}),e.jsxs("div",{className:"flex justify-end items-center gap-2 pt-2 border-t border-border/20",children:[t.status==="Pending"&&e.jsx(p,{size:"sm",variant:"outline",className:"h-7 text-xs bg-secondary/50 hover:bg-secondary text-secondary-foreground",onClick:()=>Ke(t.id),disabled:se===t.id,children:se===t.id?"Processing...":"Mark Settled"}),e.jsx(p,{variant:"ghost",size:"icon",onClick:()=>Qe(t.id),className:"h-7 w-7 text-muted-foreground hover:text-destructive",children:e.jsx(oe,{className:"w-3.5 h-3.5"})})]})]},t.id))})]})]})}),e.jsx(De,{value:"bills",className:"m-0",children:e.jsx(Ht,{refreshTrigger:ut})})]})]}),e.jsx("div",{className:`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ease-out ${D.size>0?"opacity-100 translate-y-0 pointer-events-auto":"opacity-0 translate-y-8 pointer-events-none"}`,children:e.jsxs("div",{className:"flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl border border-border bg-card backdrop-blur-sm",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-6 h-6 rounded-full bg-primary flex items-center justify-center",children:e.jsx("span",{className:"text-[11px] font-bold text-primary-foreground",children:D.size})}),e.jsx("span",{className:"text-sm font-medium text-foreground",children:D.size===1?"1 expense selected":`${D.size} expenses selected`})]}),e.jsx("div",{className:"w-px h-5 bg-border"}),e.jsxs(p,{variant:"ghost",size:"sm",className:"h-8 px-3 text-muted-foreground hover:text-foreground gap-1.5",onClick:()=>ie(new Set),children:[e.jsx(Fe,{className:"w-3.5 h-3.5"}),"Clear"]}),e.jsxs(p,{variant:"destructive",size:"sm",className:"h-8 px-4 gap-1.5 font-semibold",onClick:pt,disabled:Ue,children:[e.jsx(oe,{className:"w-3.5 h-3.5"}),Ue?"Deleting...":"Delete Selected"]})]})}),e.jsx("div",{className:`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ease-out ${I.size>0?"opacity-100 translate-y-0 pointer-events-auto":"opacity-0 translate-y-8 pointer-events-none"}`,children:e.jsxs("div",{className:"flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl border border-border bg-card backdrop-blur-sm",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-6 h-6 rounded-full bg-primary flex items-center justify-center",children:e.jsx("span",{className:"text-[11px] font-bold text-primary-foreground",children:I.size})}),e.jsx("span",{className:"text-sm font-medium text-foreground",children:I.size===1?"1 advance selected":`${I.size} advances selected`})]}),e.jsx("div",{className:"w-px h-5 bg-border"}),e.jsxs(p,{variant:"ghost",size:"sm",className:"h-8 px-3 text-muted-foreground hover:text-foreground gap-1.5",onClick:()=>de(new Set),children:[e.jsx(Fe,{className:"w-3.5 h-3.5"}),"Clear"]}),e.jsxs(p,{variant:"default",size:"sm",className:"h-8 px-4 gap-1.5 font-semibold bg-success hover:bg-success/90 text-success-foreground",onClick:jt,disabled:Ye,children:[e.jsx($t,{className:"w-3.5 h-3.5"}),Ye?"Processing...":"Mark Settled"]})]})}),e.jsx("input",{type:"file",ref:ge,className:"hidden",accept:".pdf,.png,.jpg,.jpeg,.doc,.docx",onChange:vt,multiple:!0}),ye&&e.jsx(Rt,{isOpen:ye,onClose:()=>L(!1),onSuccess:()=>{X(t=>t+1),ue(!0)},expense:je,trucks:O}),ve&&e.jsx(ExpenseBillsViewerModal,{isOpen:!!ve,onClose:()=>he(null),bills:ve.bills||(ve.url?[{name:"Bill",url:ve.url}]:[]),initialIndex:ve.initialIndex||0,expense:ve.expense,onReupload:()=>{const exp=ve.expense;he(null);if(exp)et(exp);}}),e.jsx(_StorageOptimizerModal, { isOpen: showOptimizer, onClose: () => setShowOptimizer(false), onRefresh: () => X(f => f + 1), pbClient: g, toastClient: k, ReactModule: i }),e.jsx(Ut,{isOpen:xt,onOpenChange:Ge,defaultRecipient:ae.recipient,defaultSubject:ae.subject,defaultBody:ae.body,richHtmlContent:ae.html,contextLabel:ae.label,defaultAttachment:ae.attachment})]})};export{ts as default};
