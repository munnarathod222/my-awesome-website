import { r as d } from "./vendor-react-Bs5V2qFE.js";
import { p as B, t as u } from "./index-DLxf9dwO.js";

const h = d.createElement;

const FY_OPTIONS = ["2026-27", "2025-26", "2024-25"];
const FY_MONTHS = [
  { month: 4, label: "Apr", quarter: "Q1" },
  { month: 5, label: "May", quarter: "Q1" },
  { month: 6, label: "Jun", quarter: "Q1" },
  { month: 7, label: "Jul", quarter: "Q2" },
  { month: 8, label: "Aug", quarter: "Q2" },
  { month: 9, label: "Sep", quarter: "Q2" },
  { month: 10, label: "Oct", quarter: "Q3" },
  { month: 11, label: "Nov", quarter: "Q3" },
  { month: 12, label: "Dec", quarter: "Q3" },
  { month: 1, label: "Jan", quarter: "Q4" },
  { month: 2, label: "Feb", quarter: "Q4" },
  { month: 3, label: "Mar", quarter: "Q4" }
];
const QUARTERS = [
  { id: "Q1", label: "Q1 (Apr – Jun)" },
  { id: "Q2", label: "Q2 (Jul – Sep)" },
  { id: "Q3", label: "Q3 (Oct – Dec)" },
  { id: "Q4", label: "Q4 (Jan – Mar)" }
];
const ITR_CARDS = [
  { key: "ITR-V", title: "ITR-V Acknowledgment", category: "ITR", return_type: "ITR-V" },
  { key: "COMPUTATION", title: "Computation of Income", category: "ITR", return_type: "COMPUTATION" },
  { key: "AUDIT_REPORT", title: "Audited Balance Sheet & P&L", category: "BANKING", return_type: "AUDIT_REPORT" },
  { key: "FORM_26AS", title: "Form 26AS / AIS", category: "BANKING", return_type: "FORM_26AS" }
];
const CATEGORY_LABELS = {
  ALL: "All Categories",
  KYC: "Company KYC & Reg",
  BANKING: "Banking & Financials",
  FLEET_RC: "Fleet RCs",
  DIRECTOR_KYC: "Director KYC",
  ITR: "ITR Filings",
  GST_RETURN: "GST Returns",
  AGREEMENT: "Agreements & Contracts"
};

function getAuthHeaders() {
  try {
    const raw = localStorage.getItem("pocketbase_auth");
    if (raw) {
      const t = JSON.parse(raw)?.token;
      if (t) return { Authorization: "Bearer " + t };
    }
  } catch (_) {}
  return {};
}

function getAssessmentYear(fy) {
  const m = String(fy || "").match(/^(\d{4})-(\d{2})$/);
  if (!m) return "AY —";
  const y1 = Number(m[1]) + 1;
  const y2 = String(Number(m[2]) + 1).padStart(2, "0");
  return `AY ${y1}-${y2}`;
}

function maskSensitive(val, keepEnd = 4) {
  const s = String(val || "").trim();
  if (!s) return "Not Configured";
  if (s.length <= keepEnd) return "••••";
  return "•".repeat(Math.max(4, s.length - keepEnd)) + s.slice(-keepEnd);
}

function PublicShareDossierView({ token }) {
  const [loading, setLoading] = d.useState(true);
  const [error, setError] = d.useState("");
  const [payload, setPayload] = d.useState(null);

  d.useEffect(() => {
    setLoading(true);
    fetch(`/api/vault/shares/${encodeURIComponent(token)}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok || !j.success) throw new Error(j.error || "Unable to load dossier");
        setPayload(j);
      })
      .catch((e) => setError(e.message || "Invalid or expired dossier link"))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return h("div", { className: "min-h-screen bg-[#070b14] text-slate-200 flex items-center justify-center p-6" },
      h("div", { className: "text-sm font-semibold animate-pulse" }, "Verifying secure Corporate Vault dossier...")
    );
  }
  if (error || !payload) {
    return h("div", { className: "min-h-screen bg-[#070b14] text-slate-200 flex items-center justify-center p-6" },
      h("div", { className: "max-w-md w-full rounded-2xl border border-rose-500/30 bg-slate-900/90 p-6 text-center space-y-2" },
        h("div", { className: "text-lg font-bold text-rose-400" }, "Dossier Unavailable"),
        h("div", { className: "text-xs text-slate-400" }, error || "This share link is invalid or expired.")
      )
    );
  }

  return h("div", { className: "min-h-screen bg-[#070b14] text-slate-100 p-4 md:p-8" },
    h("div", { className: "max-w-4xl mx-auto space-y-5" },
      h("div", { className: "rounded-2xl border border-slate-800 bg-[#0d1424] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" },
        h("div", null,
          h("div", { className: "text-[11px] font-bold uppercase tracking-wider text-emerald-400" }, "JAI BHAVANI CARGO • VERIFIED COMPLIANCE DOSSIER"),
          h("h1", { className: "text-xl font-extrabold text-white mt-1" }, payload.share?.label || "Corporate Vault Dossier"),
          h("p", { className: "text-xs text-slate-400 mt-1" },
            `Expires: ${new Date(payload.share?.expires_at).toLocaleString("en-IN")} · Views: ${payload.share?.view_count || 1}`
          )
        ),
        h("span", { className: "px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 self-start" }, "Signed & Time-Limited")
      ),
      h("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3" },
        (payload.documents || []).map((doc) =>
          h("div", { key: doc.id, className: "rounded-2xl border border-slate-800 bg-[#0d1424] p-4 flex items-center justify-between gap-3" },
            h("div", { className: "min-w-0" },
              h("div", { className: "text-sm font-bold text-white truncate" }, doc.title),
              h("div", { className: "text-[11px] text-slate-400 mt-0.5" },
                [doc.category, doc.return_type, doc.financial_year && doc.financial_year !== "N/A" ? `FY ${doc.financial_year}` : ""].filter(Boolean).join(" · ")
              ),
              doc.arn_or_ack_no && h("div", { className: "text-[11px] text-emerald-400 font-mono mt-1" }, `Ack/ARN: ${doc.arn_or_ack_no}`)
            ),
            doc.signed_url
              ? h("a", {
                  href: doc.signed_url,
                  target: "_blank",
                  rel: "noreferrer",
                  className: "shrink-0 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                }, "View PDF")
              : h("span", { className: "text-[11px] text-slate-500" }, "No file")
          )
        )
      )
    )
  );
}

function CompanyVaultPage() {
  const pathMatch = typeof window !== "undefined" ? window.location.pathname.match(/^\/vault\/share\/([a-f0-9]+)/i) : null;
  if (pathMatch) {
    return h(PublicShareDossierView, { token: pathMatch[1] });
  }

  const [activeTab, setActiveTab] = d.useState("tax"); // 'tax' | 'kyc' | 'all' | 'audit'
  const [selectedFy, setSelectedFy] = d.useState("2025-26");
  const [gstMode, setGstMode] = d.useState("MONTHLY"); // 'MONTHLY' | 'QUARTERLY'
  const [shareMenuOpen, setShareMenuOpen] = d.useState(false);

  const [companyInfo, setCompanyInfo] = d.useState({
    id: "companysettings",
    company_name: "JAI BHAVANI CARGO",
    company_gstin: "36DPXPR9171A1Z8",
    pan_number: "DPXPR9171A",
    tan_number: "",
    cin_number: "",
    msme_number: "UDYAM-TS-20-0193891",
    director_aadhaar: "XXXX-XXXX-8421",
    company_address: "Plot no 3, Patel nagar, Ghatkesar, pin: 501301",
    company_phone: "+91 7794072244",
    company_email: "vinod@jaibhavanicargo.com",
    bank_name: "HDFC BANK",
    account_name: "JAI BHAVANI CARGO",
    account_number: "50200117182677",
    ifsc_code: "HDFC0004480",
    branch_name: "GHATKESAR BRANCH"
  });

  const [revealedIds, setRevealedIds] = d.useState({ aadhaar: false, pan: false, bank: false });
  const [docs, setDocs] = d.useState([]);
  const [logs, setLogs] = d.useState([]);
  const [loading, setLoading] = d.useState(true);
  const [catFilter, setCatFilter] = d.useState("ALL");
  const [searchQ, setSearchQ] = d.useState("");

  // Upload / Edit Modal
  const [uploadOpen, setUploadOpen] = d.useState(false);
  const [uploading, setUploading] = d.useState(false);
  const [selectedFile, setSelectedFile] = d.useState(null);
  const [formState, setFormState] = d.useState({
    title: "",
    category: "GST_RETURN",
    sub_category: "",
    financial_year: "2025-26",
    period_type: "MONTHLY",
    tax_month: "4",
    tax_quarter: "Q1",
    return_type: "GSTR-3B",
    arn_or_ack_no: "",
    filing_date: "",
    filing_status: "FILED",
    expiry_date: "",
    notes: ""
  });

  // Company Edit Modal
  const [companyModalOpen, setCompanyModalOpen] = d.useState(false);
  const [companyForm, setCompanyForm] = d.useState({ ...companyInfo });
  const [savingCompany, setSavingCompany] = d.useState(false);

  // Share / Loan Pack Modal
  const [shareModalOpen, setShareModalOpen] = d.useState(false);
  const [shareExpiryDays, setShareExpiryDays] = d.useState(7);
  const [loanGstMonths, setLoanGstMonths] = d.useState(6);
  const [generatedShareUrl, setGeneratedShareUrl] = d.useState("");
  const [creatingShare, setCreatingShare] = d.useState(false);

  // Signed Preview Modal
  const [previewDoc, setPreviewDoc] = d.useState(null);

  const loadVaultData = async () => {
    setLoading(true);
    try {
      const [docsRes, logsRes] = await Promise.all([
        fetch("/api/vault/documents", { headers: getAuthHeaders() }).then((r) => r.json()).catch(() => ({ success: false })),
        fetch("/api/vault/access-logs?limit=40", { headers: getAuthHeaders() }).then((r) => r.json()).catch(() => ({ success: false }))
      ]);
      if (docsRes?.success && Array.isArray(docsRes.data)) setDocs(docsRes.data);
      if (logsRes?.success && Array.isArray(logsRes.data)) setLogs(logsRes.data);

      try {
        const cs = await B.collection("company_settings").getOne("companysettings", { $autoCancel: false });
        if (cs) {
          setCompanyInfo((prev) => ({ ...prev, ...cs }));
          setCompanyForm((prev) => ({ ...prev, ...cs }));
        }
      } catch (_) {}
    } finally {
      setLoading(false);
    }
  };

  d.useEffect(() => {
    loadVaultData();
  }, []);

  const openSignedPreview = async (doc) => {
    try {
      const res = await fetch(`/api/vault/documents/${encodeURIComponent(doc.id)}/signed-url`, {
        headers: getAuthHeaders()
      }).then((r) => r.json());
      if (!res?.success || !res.url) {
        u.error(res?.error || "No private file attached to this record");
        return;
      }
      setPreviewDoc({ ...doc, signedUrl: res.url });
      loadVaultData();
    } catch (err) {
      u.error(err.message || "Failed to generate signed URL");
    }
  };

  const openSlotUpload = (preset = {}) => {
    setSelectedFile(null);
    setFormState({
      title: preset.title || "",
      category: preset.category || "GST_RETURN",
      sub_category: preset.sub_category || "",
      financial_year: preset.financial_year || selectedFy,
      period_type: preset.period_type || "MONTHLY",
      tax_month: preset.tax_month ? String(preset.tax_month) : "4",
      tax_quarter: preset.tax_quarter || "Q1",
      return_type: preset.return_type || "GSTR-3B",
      arn_or_ack_no: "",
      filing_date: new Date().toISOString().split("T")[0],
      filing_status: "FILED",
      expiry_date: "",
      notes: ""
    });
    setUploadOpen(true);
  };

  const handleUploadSubmit = async (ev) => {
    ev.preventDefault();
    if (!formState.title.trim()) return u.error("Document title is required");
    if (!selectedFile) return u.error("Please select a PDF or image file");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      Object.entries(formState).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") fd.append(k, String(v));
      });
      const res = await fetch("/api/vault/documents", {
        method: "POST",
        headers: getAuthHeaders(),
        body: fd
      }).then((r) => r.json());
      if (!res?.success) throw new Error(res?.error || "Upload failed");
      u.success("Uploaded privately to Corporate Vault");
      setUploadOpen(false);
      await loadVaultData();
    } catch (err) {
      u.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleCreateShareLink = async (packType = "CUSTOM", customLabel = "") => {
    setCreatingShare(true);
    try {
      const res = await fetch("/api/vault/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          label: customLabel || (packType === "LOAN_TAX_PACK" ? `FY ${selectedFy} Loan Tax Pack` : "Jai Bhavani Cargo Corporate Dossier"),
          financial_year: selectedFy,
          pack_type: packType,
          gst_months: loanGstMonths,
          expires_in_days: shareExpiryDays,
          document_ids: packType === "CUSTOM" ? docs.map((x) => x.id) : []
        })
      }).then((r) => r.json());
      if (!res?.success) throw new Error(res?.error || "Failed to generate share link");
      setGeneratedShareUrl(res.shareUrl);
      await navigator.clipboard?.writeText(res.shareUrl).catch(() => {});
      u.success(`Time-limited dossier link copied (${shareExpiryDays}d expiry)`);
      loadVaultData();
      return res.shareUrl;
    } catch (err) {
      u.error(err.message || "Share link error");
      return null;
    } finally {
      setCreatingShare(false);
    }
  };

  const handleWhatsAppShare = async () => {
    setShareMenuOpen(false);
    const url = await handleCreateShareLink("CUSTOM", "Financier KYC & Compliance Pack");
    if (!url) return;
    const msg =
      `*${companyInfo.company_name} — Corporate Vault & Tax Dossier*\n` +
      `GSTIN: ${companyInfo.company_gstin}\n` +
      `Secure Time-Limited Link (${shareExpiryDays} days):\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const handleEmailShare = async () => {
    setShareMenuOpen(false);
    const url = await handleCreateShareLink("CUSTOM", "Corporate Vault Index");
    if (!url) return;
    const subject = encodeURIComponent(`${companyInfo.company_name} — Corporate Vault & Tax Dossier`);
    const body = encodeURIComponent(
      `Dear Sir/Madam,\n\nPlease access our verified Corporate Vault & Tax Compliance dossier using the secure link below (valid for ${shareExpiryDays} days):\n${url}\n\nGSTIN: ${companyInfo.company_gstin}\nRegards,\n${companyInfo.company_name}`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const handleSaveCompany = async (ev) => {
    ev.preventDefault();
    setSavingCompany(true);
    try {
      await B.collection("company_settings").update(companyInfo.id || "companysettings", companyForm, { $autoCancel: false });
      setCompanyInfo({ ...companyForm });
      setCompanyModalOpen(false);
      u.success("Company profile & tax IDs updated");
    } catch (err) {
      u.error("Failed to save company settings");
    } finally {
      setSavingCompany(false);
    }
  };

  // Helper to locate GST or ITR slot doc for selectedFy
  const findItrDoc = (returnType) =>
    docs.find(
      (x) =>
        String(x.financial_year || "").replace(/^FY\s+/i, "") === selectedFy &&
        String(x.return_type || "").toUpperCase() === returnType
    );

  const findGstDoc = ({ returnType, month = null, quarter = null, periodType = "MONTHLY" }) =>
    docs.find((x) => {
      if (String(x.financial_year || "").replace(/^FY\s+/i, "") !== selectedFy) return false;
      if (String(x.return_type || "").toUpperCase() !== returnType) return false;
      if (periodType === "QUARTERLY") {
        return String(x.period_type || "").toUpperCase() === "QUARTERLY" && x.tax_quarter === quarter;
      }
      return Number(x.tax_month) === Number(month);
    });

  const filteredDocs = docs.filter((x) => {
    if (catFilter !== "ALL" && x.category !== catFilter) return false;
    if (searchQ.trim()) {
      const q = searchQ.toLowerCase();
      return `${x.title} ${x.sub_category} ${x.return_type} ${x.arn_or_ack_no} ${x.financial_year}`.toLowerCase().includes(q);
    }
    return true;
  });

  const statusPill = (doc) => {
    if (!doc) return h("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700" }, "Missing");
    if (doc.filing_status === "PENDING") return h("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30" }, "Pending");
    if (doc.filing_status === "OVERDUE") return h("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30" }, "Overdue");
    return h("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" }, "✓ Filed");
  };

  return h("div", { className: "min-h-screen bg-[#070b14] text-slate-100 p-4 md:p-6 space-y-5" },

    // ── Header & Decluttered Action Bar ───────────────────────────────────────
    h("div", { className: "rounded-2xl border border-slate-800 bg-[#0d1424] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4" },
      h("div", null,
        h("div", { className: "text-[11px] font-bold uppercase tracking-wider text-blue-400" }, "JAI BHAVANI CARGO · PRIVATE ENCRYPTED VAULT"),
        h("h1", { className: "text-xl md:text-2xl font-extrabold text-white mt-0.5" }, "Corporate Vault & Tax Compliance Center"),
        h("p", { className: "text-xs text-slate-400 mt-1" }, "Private signed-URL storage, FY GST/ITR compliance matrices, masked KYC cards & trackable financier dossiers.")
      ),
      h("div", { className: "flex flex-wrap items-center gap-2 relative" },
        // Share Dossier Dropdown
        h("div", { className: "relative" },
          h("button", {
            type: "button",
            onClick: () => setShareMenuOpen((v) => !v),
            className: "px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 cursor-pointer flex items-center gap-1.5"
          }, "Share Dossier ▾"),
          shareMenuOpen && h("div", { className: "absolute right-0 mt-2 w-64 rounded-2xl border border-slate-700 bg-[#0d1424] shadow-2xl z-50 overflow-hidden divide-y divide-slate-800" },
            h("button", { type: "button", onClick: handleWhatsAppShare, className: "w-full text-left px-4 py-2.5 text-xs hover:bg-slate-800/80 text-emerald-300 font-semibold cursor-pointer" }, "💬 1-Click WhatsApp Financier Pack"),
            h("button", { type: "button", onClick: handleEmailShare, className: "w-full text-left px-4 py-2.5 text-xs hover:bg-slate-800/80 text-slate-200 font-semibold cursor-pointer" }, "✉️ Email Vault Index"),
            h("button", {
              type: "button",
              onClick: () => { setShareMenuOpen(false); setShareModalOpen(true); },
              className: "w-full text-left px-4 py-2.5 text-xs hover:bg-slate-800/80 text-blue-300 font-semibold cursor-pointer"
            }, "🔗 Copy Time-Limited Link")
          )
        ),
        h("button", {
          type: "button",
          onClick: () => openSlotUpload({ category: "KYC", period_type: "NONE", return_type: "" }),
          className: "px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/20 cursor-pointer"
        }, "+ Upload Vault Document"),
        h("button", {
          type: "button",
          onClick: () => { setCompanyForm({ ...companyInfo }); setCompanyModalOpen(true); },
          className: "px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
        }, "Edit Company Info & Tax IDs")
      )
    ),

    // ── Space Tabs ────────────────────────────────────────────────────────────
    h("div", { className: "flex flex-wrap items-center justify-between gap-3" },
      h("div", { className: "flex flex-wrap items-center gap-1.5 bg-[#0d1424] p-1 rounded-xl border border-slate-800" },
        [
          { id: "tax", label: "Corporate Records & Tax Filings" },
          { id: "kyc", label: "KYC & Banking Coordinates" },
          { id: "all", label: `All Vault Documents (${docs.length})` },
          { id: "audit", label: `Access & Audit Trail (${logs.length})` }
        ].map((t) =>
          h("button", {
            key: t.id,
            type: "button",
            onClick: () => setActiveTab(t.id),
            className: `px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${activeTab === t.id ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`
          }, t.label)
        )
      ),
      activeTab === "tax" && h("div", { className: "flex flex-wrap items-center gap-2" },
        h("div", { className: "flex items-center gap-1.5 bg-[#0d1424] border border-slate-800 rounded-xl px-3 py-1.5" },
          h("span", { className: "text-[11px] font-bold text-slate-400" }, "Financial Year:"),
          h("select", {
            value: selectedFy,
            onChange: (e) => setSelectedFy(e.target.value),
            className: "bg-transparent text-xs font-extrabold text-blue-300 focus:outline-none cursor-pointer"
          }, FY_OPTIONS.map((fy) => h("option", { key: fy, value: fy, className: "bg-slate-900" }, `FY ${fy}`)))
        ),
        h("button", {
          type: "button",
          onClick: () => setShareModalOpen(true),
          className: "px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer"
        }, "📦 1-Click Loan Tax Pack")
      )
    ),

    // ── TAB 1: Corporate Records & Tax Filings (ITR + GST Matrix) ─────────────
    activeTab === "tax" && h("div", { className: "space-y-5" },
      // ITR & Audited Financials Row
      h("div", { className: "rounded-2xl border border-slate-800 bg-[#0d1424] p-4 space-y-3" },
        h("div", { className: "flex items-center justify-between" },
          h("div", null,
            h("h2", { className: "text-sm font-extrabold text-white" }, `ITR & Audited Financials — FY ${selectedFy}`),
            h("p", { className: "text-[11px] text-slate-400" }, `${getAssessmentYear(selectedFy)} · Direct access via short-lived signed URLs`)
          )
        ),
        h("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" },
          ITR_CARDS.map((card) => {
            const doc = findItrDoc(card.return_type);
            return h("div", { key: card.key, className: "rounded-xl border border-slate-800 bg-[#070b14] p-3.5 flex flex-col justify-between gap-3" },
              h("div", { className: "space-y-1.5" },
                h("div", { className: "flex items-center justify-between gap-2" },
                  h("span", { className: "text-xs font-bold text-white" }, card.title),
                  statusPill(doc)
                ),
                h("div", { className: "text-[11px] text-slate-400" }, `${getAssessmentYear(selectedFy)}`),
                doc ? h("div", { className: "text-[11px] text-slate-300 font-mono space-y-0.5 pt-1" },
                  h("div", null, `Ack: ${doc.arn_or_ack_no || "—"}`),
                  h("div", { className: "text-slate-400" }, `Filed: ${doc.filing_date || "—"}`)
                ) : h("div", { className: "text-[11px] text-slate-500 pt-1" }, "Not uploaded for this FY")
              ),
              doc ? h("button", {
                type: "button",
                onClick: () => openSignedPreview(doc),
                className: "w-full py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-bold cursor-pointer"
              }, "View Signed PDF")
              : h("button", {
                type: "button",
                onClick: () => openSlotUpload({
                  title: `${card.title} (FY ${selectedFy})`,
                  category: card.category,
                  financial_year: selectedFy,
                  period_type: "ANNUAL",
                  return_type: card.return_type
                }),
                className: "w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              }, "+ Upload")
            );
          })
        )
      ),

      // GST Returns Matrix (Monthly / Quarterly QRMP)
      h("div", { className: "rounded-2xl border border-slate-800 bg-[#0d1424] p-4 space-y-4" },
        h("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3" },
          h("div", null,
            h("h2", { className: "text-sm font-extrabold text-white" }, `GST Returns Matrix — FY ${selectedFy}`),
            h("p", { className: "text-[11px] text-slate-400" }, "1-click upload into any empty GSTR-1 or GSTR-3B slot or instant signed PDF preview.")
          ),
          h("div", { className: "flex items-center gap-1 bg-[#070b14] p-1 rounded-xl border border-slate-800 self-start" },
            ["MONTHLY", "QUARTERLY"].map((m) =>
              h("button", {
                key: m,
                type: "button",
                onClick: () => setGstMode(m),
                className: `px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${gstMode === m ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"}`
              }, m === "MONTHLY" ? "Monthly" : "Quarterly (QRMP)")
            )
          )
        ),

        gstMode === "MONTHLY"
          ? h("div", { className: "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3" },
              QUARTERS.map((qtr) =>
                h("div", { key: qtr.id, className: "rounded-xl border border-slate-800 bg-[#070b14] p-3 space-y-2.5" },
                  h("div", { className: "text-xs font-extrabold text-indigo-300 border-b border-slate-800 pb-1.5" }, qtr.label),
                  FY_MONTHS.filter((m) => m.quarter === qtr.id).map((m) => {
                    const g1 = findGstDoc({ returnType: "GSTR-1", month: m.month, periodType: "MONTHLY" });
                    const g3b = findGstDoc({ returnType: "GSTR-3B", month: m.month, periodType: "MONTHLY" });
                    return h("div", { key: m.month, className: "rounded-lg border border-slate-800/80 bg-[#0d1424]/70 p-2.5 space-y-2" },
                      h("div", { className: "text-xs font-bold text-white" }, `${m.label} ${m.month >= 4 ? selectedFy.slice(0, 4) : "20" + selectedFy.slice(5)}`),
                      [
                        { rt: "GSTR-1", doc: g1 },
                        { rt: "GSTR-3B", doc: g3b }
                      ].map((slot) =>
                        h("div", { key: slot.rt, className: "flex items-center justify-between gap-2 text-[11px]" },
                          h("span", { className: "font-semibold text-slate-300" }, slot.rt),
                          h("div", { className: "flex items-center gap-1.5" },
                            statusPill(slot.doc),
                            slot.doc
                              ? h("button", { type: "button", onClick: () => openSignedPreview(slot.doc), className: "px-2 py-0.5 rounded bg-blue-600/20 text-blue-300 hover:bg-blue-600/35 font-semibold cursor-pointer" }, "View")
                              : h("button", {
                                  type: "button",
                                  onClick: () => openSlotUpload({
                                    title: `${slot.rt} — ${m.label} (FY ${selectedFy})`,
                                    category: "GST_RETURN",
                                    financial_year: selectedFy,
                                    period_type: "MONTHLY",
                                    tax_month: m.month,
                                    tax_quarter: m.quarter,
                                    return_type: slot.rt
                                  }),
                                  className: "px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
                                }, "Upload")
                          )
                        )
                      )
                    );
                  })
                )
              )
            )
          : h("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" },
              QUARTERS.map((qtr) => {
                const g1 = findGstDoc({ returnType: "GSTR-1", quarter: qtr.id, periodType: "QUARTERLY" });
                const g3b = findGstDoc({ returnType: "GSTR-3B", quarter: qtr.id, periodType: "QUARTERLY" });
                return h("div", { key: qtr.id, className: "rounded-xl border border-slate-800 bg-[#070b14] p-3.5 space-y-3" },
                  h("div", { className: "text-xs font-extrabold text-indigo-300 border-b border-slate-800 pb-1.5" }, `${qtr.label} (QRMP)`),
                  [
                    { rt: "GSTR-1", doc: g1 },
                    { rt: "GSTR-3B", doc: g3b }
                  ].map((slot) =>
                    h("div", { key: slot.rt, className: "rounded-lg border border-slate-800 bg-[#0d1424] p-2.5 space-y-2" },
                      h("div", { className: "flex items-center justify-between" },
                        h("span", { className: "text-xs font-bold text-white" }, slot.rt),
                        statusPill(slot.doc)
                      ),
                      slot.doc
                        ? h("button", { type: "button", onClick: () => openSignedPreview(slot.doc), className: "w-full py-1 rounded-lg bg-blue-600/20 text-blue-300 text-xs font-bold cursor-pointer" }, "View PDF")
                        : h("button", {
                            type: "button",
                            onClick: () => openSlotUpload({
                              title: `${slot.rt} — ${qtr.id} QRMP (FY ${selectedFy})`,
                              category: "GST_RETURN",
                              financial_year: selectedFy,
                              period_type: "QUARTERLY",
                              tax_quarter: qtr.id,
                              return_type: slot.rt
                            }),
                            className: "w-full py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                          }, `+ Upload ${slot.rt}`)
                    )
                  )
                );
              })
            )
      )
    ),

    // ── TAB 2: KYC & Banking Coordinates (Masked by default + Eye Toggle) ─────
    activeTab === "kyc" && h("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4" },
      h("div", { className: "rounded-2xl border border-slate-800 bg-[#0d1424] p-5 space-y-3" },
        h("div", { className: "text-xs font-bold uppercase tracking-wider text-blue-400" }, "Corporate Identity & Tax Registrations"),
        h("div", { className: "space-y-2.5 text-xs" },
          h("div", { className: "flex justify-between py-1.5 border-b border-slate-800/80" },
            h("span", { className: "text-slate-400" }, "Legal Entity"),
            h("span", { className: "font-bold text-white" }, companyInfo.company_name)
          ),
          h("div", { className: "flex justify-between py-1.5 border-b border-slate-800/80" },
            h("span", { className: "text-slate-400" }, "GSTIN"),
            h("span", { className: "font-mono font-bold text-emerald-400" }, companyInfo.company_gstin)
          ),
          h("div", { className: "flex justify-between items-center py-1.5 border-b border-slate-800/80" },
            h("span", { className: "text-slate-400" }, "PAN Number"),
            h("div", { className: "flex items-center gap-2" },
              h("span", { className: "font-mono font-bold text-white" }, revealedIds.pan ? (companyInfo.pan_number || "Not Set") : maskSensitive(companyInfo.pan_number, 3)),
              h("button", { type: "button", onClick: () => setRevealedIds((s) => ({ ...s, pan: !s.pan })), className: "text-slate-400 hover:text-white cursor-pointer" }, revealedIds.pan ? "🙈" : "👁")
            )
          ),
          h("div", { className: "flex justify-between items-center py-1.5 border-b border-slate-800/80" },
            h("span", { className: "text-slate-400" }, "Director Aadhaar"),
            h("div", { className: "flex items-center gap-2" },
              h("span", { className: "font-mono font-bold text-white" }, revealedIds.aadhaar ? (companyInfo.director_aadhaar || "Not Set") : maskSensitive(companyInfo.director_aadhaar, 4)),
              h("button", { type: "button", onClick: () => setRevealedIds((s) => ({ ...s, aadhaar: !s.aadhaar })), className: "text-slate-400 hover:text-white cursor-pointer" }, revealedIds.aadhaar ? "🙈" : "👁")
            )
          ),
          h("div", { className: "flex justify-between py-1.5" },
            h("span", { className: "text-slate-400" }, "MSME / Udyam"),
            h("span", { className: "font-mono text-slate-200" }, companyInfo.msme_number || companyInfo.udyam_number || "—")
          )
        )
      ),
      h("div", { className: "rounded-2xl border border-slate-800 bg-[#0d1424] p-5 space-y-3" },
        h("div", { className: "text-xs font-bold uppercase tracking-wider text-emerald-400" }, "Official Banking Coordinates"),
        h("div", { className: "space-y-2.5 text-xs" },
          h("div", { className: "flex justify-between py-1.5 border-b border-slate-800/80" },
            h("span", { className: "text-slate-400" }, "Bank Name"),
            h("span", { className: "font-bold text-white" }, companyInfo.bank_name)
          ),
          h("div", { className: "flex justify-between items-center py-1.5 border-b border-slate-800/80" },
            h("span", { className: "text-slate-400" }, "Account Number"),
            h("div", { className: "flex items-center gap-2" },
              h("span", { className: "font-mono font-bold text-white" }, revealedIds.bank ? (companyInfo.account_number || "Not Set") : maskSensitive(companyInfo.account_number, 4)),
              h("button", { type: "button", onClick: () => setRevealedIds((s) => ({ ...s, bank: !s.bank })), className: "text-slate-400 hover:text-white cursor-pointer" }, revealedIds.bank ? "🙈" : "👁")
            )
          ),
          h("div", { className: "flex justify-between py-1.5 border-b border-slate-800/80" },
            h("span", { className: "text-slate-400" }, "IFSC Code"),
            h("span", { className: "font-mono font-bold text-blue-300" }, companyInfo.ifsc_code)
          ),
          h("div", { className: "flex justify-between py-1.5" },
            h("span", { className: "text-slate-400" }, "Branch"),
            h("span", { className: "text-slate-200" }, companyInfo.branch_name)
          )
        )
      )
    ),

    // ── TAB 3: All Vault Documents ────────────────────────────────────────────
    activeTab === "all" && h("div", { className: "rounded-2xl border border-slate-800 bg-[#0d1424] p-4 space-y-3" },
      h("div", { className: "flex flex-wrap items-center gap-2" },
        h("input", {
          type: "text",
          value: searchQ,
          onChange: (e) => setSearchQ(e.target.value),
          placeholder: "Search documents, ARN/Ack, FY...",
          className: "flex-1 min-w-[200px] bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
        }),
        h("select", {
          value: catFilter,
          onChange: (e) => setCatFilter(e.target.value),
          className: "bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
        }, Object.entries(CATEGORY_LABELS).map(([k, v]) => h("option", { key: k, value: k }, v)))
      ),
      loading
        ? h("div", { className: "text-xs text-slate-400 py-6 text-center" }, "Loading private vault documents...")
        : filteredDocs.length === 0
          ? h("div", { className: "text-xs text-slate-400 py-8 text-center" }, "No documents match your filter.")
          : h("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" },
              filteredDocs.map((doc) =>
                h("div", { key: doc.id, className: "rounded-xl border border-slate-800 bg-[#070b14] p-3.5 flex flex-col justify-between gap-3" },
                  h("div", null,
                    h("div", { className: "flex items-center justify-between gap-2" },
                      h("span", { className: "text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-500/15 text-blue-300" }, doc.category),
                      statusPill(doc)
                    ),
                    h("div", { className: "text-xs font-bold text-white mt-2" }, doc.title),
                    h("div", { className: "text-[11px] text-slate-400 mt-1" },
                      [doc.return_type, doc.financial_year && doc.financial_year !== "N/A" ? `FY ${doc.financial_year}` : "", doc.file_size].filter(Boolean).join(" · ")
                    )
                  ),
                  h("button", {
                    type: "button",
                    onClick: () => openSignedPreview(doc),
                    className: "w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold cursor-pointer"
                  }, "Open Signed Preview")
                )
              )
            )
    ),

    // ── TAB 4: Access & Audit Trail ───────────────────────────────────────────
    activeTab === "audit" && h("div", { className: "rounded-2xl border border-slate-800 bg-[#0d1424] p-4 space-y-3" },
      h("div", { className: "text-sm font-extrabold text-white" }, "Vault Access & Share Audit Trail"),
      logs.length === 0
        ? h("div", { className: "text-xs text-slate-400 py-6 text-center" }, "No access events recorded yet.")
        : h("div", { className: "overflow-x-auto" },
            h("table", { className: "w-full text-xs text-left" },
              h("thead", { className: "text-[11px] text-slate-400 border-b border-slate-800" },
                h("tr", null,
                  h("th", { className: "py-2 pr-3" }, "Timestamp"),
                  h("th", { className: "py-2 pr-3" }, "Event"),
                  h("th", { className: "py-2 pr-3" }, "Actor"),
                  h("th", { className: "py-2 pr-3" }, "IP"),
                  h("th", { className: "py-2" }, "Details")
                )
              ),
              h("tbody", { className: "divide-y divide-slate-800/70" },
                logs.map((lg) =>
                  h("tr", { key: lg.id },
                    h("td", { className: "py-2 pr-3 text-slate-400 whitespace-nowrap" }, new Date(lg.created_at).toLocaleString("en-IN")),
                    h("td", { className: "py-2 pr-3 font-bold text-blue-300" }, lg.event_type),
                    h("td", { className: "py-2 pr-3 text-slate-200" }, lg.actor_name || "—"),
                    h("td", { className: "py-2 pr-3 font-mono text-slate-400" }, lg.ip_address || "—"),
                    h("td", { className: "py-2 text-slate-400" }, lg.document_id || lg.share_token?.slice(0, 12) || "—")
                  )
                )
              )
            )
          )
    ),

    // ── Upload Vault Document Modal ───────────────────────────────────────────
    uploadOpen && h("div", { className: "fixed inset-0 z-[100] bg-black/75 flex items-center justify-center p-4" },
      h("form", { onSubmit: handleUploadSubmit, className: "max-w-lg w-full rounded-2xl border border-slate-700 bg-[#0d1424] p-5 space-y-3" },
        h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5" },
          h("h3", { className: "text-sm font-extrabold text-white" }, "Upload Private Vault Document"),
          h("button", { type: "button", onClick: () => setUploadOpen(false), className: "text-slate-400 hover:text-white cursor-pointer" }, "✕")
        ),
        h("input", {
          type: "text",
          required: true,
          value: formState.title,
          onChange: (e) => setFormState((s) => ({ ...s, title: e.target.value })),
          placeholder: "Document Title *",
          className: "w-full bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
        }),
        h("div", { className: "grid grid-cols-2 gap-2.5" },
          h("select", {
            value: formState.category,
            onChange: (e) => setFormState((s) => ({ ...s, category: e.target.value })),
            className: "bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          }, Object.entries(CATEGORY_LABELS).filter(([k]) => k !== "ALL").map(([k, v]) => h("option", { key: k, value: k }, v))),
          h("select", {
            value: formState.financial_year,
            onChange: (e) => setFormState((s) => ({ ...s, financial_year: e.target.value })),
            className: "bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          }, ["N/A", ...FY_OPTIONS].map((fy) => h("option", { key: fy, value: fy }, fy === "N/A" ? "N/A" : `FY ${fy}`)))
        ),
        h("div", { className: "grid grid-cols-2 gap-2.5" },
          h("input", {
            type: "text",
            value: formState.return_type,
            onChange: (e) => setFormState((s) => ({ ...s, return_type: e.target.value })),
            placeholder: "Return Type (GSTR-3B, ITR-V...)",
            className: "bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          }),
          h("input", {
            type: "text",
            value: formState.arn_or_ack_no,
            onChange: (e) => setFormState((s) => ({ ...s, arn_or_ack_no: e.target.value })),
            placeholder: "ARN / Ack Number",
            className: "bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono"
          })
        ),
        h("div", { className: "grid grid-cols-2 gap-2.5" },
          h("input", {
            type: "date",
            value: formState.filing_date,
            onChange: (e) => setFormState((s) => ({ ...s, filing_date: e.target.value })),
            className: "bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          }),
          h("select", {
            value: formState.filing_status,
            onChange: (e) => setFormState((s) => ({ ...s, filing_status: e.target.value })),
            className: "bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          }, ["FILED", "PENDING", "OVERDUE"].map((st) => h("option", { key: st, value: st }, st)))
        ),
        h("input", {
          type: "file",
          accept: ".pdf,image/*",
          onChange: (e) => setSelectedFile(e.target.files?.[0] || null),
          className: "w-full bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300"
        }),
        h("div", { className: "flex justify-end gap-2 pt-2" },
          h("button", { type: "button", onClick: () => setUploadOpen(false), className: "px-3 py-2 rounded-xl text-xs text-slate-400 cursor-pointer" }, "Cancel"),
          h("button", { type: "submit", disabled: uploading, className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer" }, uploading ? "Encrypting & Uploading..." : "Save to Private Vault")
        )
      )
    ),

    // ── Share / 1-Click Loan Tax Pack Modal ───────────────────────────────────
    shareModalOpen && h("div", { className: "fixed inset-0 z-[100] bg-black/75 flex items-center justify-center p-4" },
      h("div", { className: "max-w-md w-full rounded-2xl border border-slate-700 bg-[#0d1424] p-5 space-y-4" },
        h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5" },
          h("h3", { className: "text-sm font-extrabold text-white" }, "Share Trackable Dossier / Loan Tax Pack"),
          h("button", { type: "button", onClick: () => setShareModalOpen(false), className: "text-slate-400 hover:text-white cursor-pointer" }, "✕")
        ),
        h("div", { className: "grid grid-cols-2 gap-3 text-xs" },
          h("div", null,
            h("label", { className: "block text-slate-400 mb-1" }, "Link Expiry"),
            h("select", {
              value: shareExpiryDays,
              onChange: (e) => setShareExpiryDays(Number(e.target.value)),
              className: "w-full bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-white"
            }, [3, 7, 14, 30].map((dNum) => h("option", { key: dNum, value: dNum }, `${dNum} Days`)))
          ),
          h("div", null,
            h("label", { className: "block text-slate-400 mb-1" }, "Loan Pack GSTR-3B"),
            h("select", {
              value: loanGstMonths,
              onChange: (e) => setLoanGstMonths(Number(e.target.value)),
              className: "w-full bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-white"
            }, [6, 12].map((mNum) => h("option", { key: mNum, value: mNum }, `Last ${mNum} Months`)))
          )
        ),
        h("div", { className: "flex flex-col gap-2" },
          h("button", {
            type: "button",
            disabled: creatingShare,
            onClick: () => handleCreateShareLink("LOAN_TAX_PACK"),
            className: "w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-extrabold cursor-pointer"
          }, `📦 Generate FY ${selectedFy} Loan Tax Pack Link`),
          h("button", {
            type: "button",
            disabled: creatingShare,
            onClick: () => handleCreateShareLink("CUSTOM"),
            className: "w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
          }, "🔗 Generate Full Vault Dossier Link")
        ),
        generatedShareUrl && h("div", { className: "rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-[11px] font-mono text-emerald-300 break-all" }, generatedShareUrl)
      )
    ),

    // ── Edit Company Info & Tax IDs Modal ─────────────────────────────────────
    companyModalOpen && h("div", { className: "fixed inset-0 z-[100] bg-black/75 flex items-center justify-center p-4" },
      h("form", { onSubmit: handleSaveCompany, className: "max-w-lg w-full rounded-2xl border border-slate-700 bg-[#0d1424] p-5 space-y-3" },
        h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5" },
          h("h3", { className: "text-sm font-extrabold text-white" }, "Edit Company Info & Tax IDs"),
          h("button", { type: "button", onClick: () => setCompanyModalOpen(false), className: "text-slate-400 hover:text-white cursor-pointer" }, "✕")
        ),
        h("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs" },
          [
            ["company_name", "Company Name"],
            ["company_gstin", "GSTIN"],
            ["pan_number", "PAN Number"],
            ["msme_number", "MSME / Udyam"],
            ["bank_name", "Bank Name"],
            ["account_number", "Account Number"],
            ["ifsc_code", "IFSC Code"],
            ["branch_name", "Branch Name"]
          ].map(([k, lbl]) =>
            h("div", { key: k },
              h("label", { className: "block text-slate-400 mb-1" }, lbl),
              h("input", {
                type: "text",
                value: companyForm[k] || "",
                onChange: (e) => setCompanyForm((f) => ({ ...f, [k]: e.target.value })),
                className: "w-full bg-[#070b14] border border-slate-700 rounded-xl px-3 py-2 text-white"
              })
            )
          )
        ),
        h("div", { className: "flex justify-end gap-2 pt-2" },
          h("button", { type: "button", onClick: () => setCompanyModalOpen(false), className: "px-3 py-2 rounded-xl text-xs text-slate-400 cursor-pointer" }, "Cancel"),
          h("button", { type: "submit", disabled: savingCompany, className: "px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer" }, savingCompany ? "Saving..." : "Save Changes")
        )
      )
    ),

    // ── Signed PDF / Image Preview Modal ──────────────────────────────────────
    previewDoc && h("div", { className: "fixed inset-0 z-[110] bg-black/80 flex items-center justify-center p-4" },
      h("div", { className: "max-w-4xl w-full h-[85vh] rounded-2xl border border-slate-700 bg-[#0d1424] flex flex-col overflow-hidden" },
        h("div", { className: "px-4 py-3 border-b border-slate-800 flex items-center justify-between" },
          h("div", null,
            h("div", { className: "text-xs font-extrabold text-white" }, previewDoc.title),
            h("div", { className: "text-[11px] text-emerald-400" }, "Private Short-Lived Signed URL (expires in 10 min)")
          ),
          h("div", { className: "flex items-center gap-2" },
            h("a", { href: previewDoc.signedUrl, target: "_blank", rel: "noreferrer", className: "px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold" }, "Open in Tab"),
            h("button", { type: "button", onClick: () => setPreviewDoc(null), className: "px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs cursor-pointer" }, "✕")
          )
        ),
        h("iframe", { src: previewDoc.signedUrl, className: "w-full flex-1 bg-white" })
      )
    )
  );
}

export { CompanyVaultPage as default };
