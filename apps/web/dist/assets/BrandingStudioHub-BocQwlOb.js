import { r as React } from "./vendor-react-Bs5V2qFE.js";
import { p as pb, t as toast } from "./index-F7L3R9.js";
import { E as jsPDF } from "./vendor-pdf-DtmgLs_2.js";
const { useState, useEffect, useMemo } = React;

function numberToIndianWords(num) {
  const n = Math.floor(Number(num) || 0);
  if (n <= 0) return "Zero Rupees Only";
  const a = ["", "One ", "Two ", "Three ", "Four ", "Five ", "Six ", "Seven ", "Eight ", "Nine ", "Ten ", "Eleven ", "Twelve ", "Thirteen ", "Fourteen ", "Fifteen ", "Sixteen ", "Seventeen ", "Eighteen ", "Ninety ".replace("Ninety ", "Nineteen ")];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const twoDigits = (x) => x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : " ");
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor(n % 1e7 / 1e5);
  const thousand = Math.floor(n % 1e5 / 1e3);
  const hundred = Math.floor(n % 1e3 / 100);
  const rest = n % 100;
  let str = "";
  if (crore) str += twoDigits(crore) + "Crore ";
  if (lakh) str += twoDigits(lakh) + "Lakh ";
  if (thousand) str += twoDigits(thousand) + "Thousand ";
  if (hundred) str += a[hundred] + "Hundred ";
  if (rest) str += (str ? "and " : "") + twoDigits(rest);
  return str.trim() + " Rupees Only";
}

function incrementCode(val) {
  const m = String(val || "").match(/^(.*?)(\d+)$/);
  if (!m) return String(val || "") + "-1";
  const next = String(parseInt(m[2], 10) + 1).padStart(m[2].length, "0");
  return m[1] + next;
}

const LETTER_TEMPLATES = {
  blank: { label: "Official Letterhead", subject: "Official Communication", body: "Dear Sir / Madam,\n\nPlease find the details below regarding our logistics & transport operations.\n\nThanking you,\nFor Jai Bhavani Cargo" },
  experience: { label: "Experience Certificate", subject: "TO WHOMSOEVER IT MAY CONCERN - EXPERIENCE CERTIFICATE", body: "This is to certify that Mr. [Employee Name] worked with Jai Bhavani Cargo as [Designation] from [Start Date] to [End Date]. During his tenure, his conduct, highway discipline, and work performance were found to be sincere and satisfactory.\n\nWe wish him all the best for his future endeavors." },
  salary: { label: "Salary Certificate", subject: "SALARY & EMPLOYMENT VERIFICATION CERTIFICATE", body: "This is to certify that Mr. [Employee Name] (Employee ID: [EMP-ID]) is a bonafide full-time employee of Jai Bhavani Cargo working as [Designation]. His current gross monthly remuneration is Rs. [Amount]/-.\n\nThis certificate is issued upon request for banking/verification purposes." },
  rate: { label: "Client Rate Confirmation", subject: "DEDICATED FLEET & FREIGHT RATE CONFIRMATION", body: "Dear Partner,\n\nWe are pleased to confirm our contracted freight rates for your scheduled lanes with GPS-enabled container fleet and digital POD settlement:\n\n\u2022 Route: [Origin] to [Destination]\n\u2022 Vehicle: 32FT SXL / 24FT Closed Container\n\u2022 Agreed Freight: Rs. [Amount]/- per trip\n\nThank you for your business." },
  driver_auth: { label: "Driver Authorization", subject: "TO WHOMSOEVER IT MAY CONCERN - DRIVER & VEHICLE AUTHORIZATION", body: "This is to authorize our fleet pilot Mr. [Employee Name] (Emp ID: [EMP-ID]), working as [Designation], to operate our commercial container vehicle and carry out loading/unloading & gate-pass formalities at your facility.\n\nKindly extend all necessary operational cooperation." },
  vehicle_noc: { label: "Vehicle NOC / Release", subject: "NO OBJECTION CERTIFICATE (NOC) - VEHICLE & CONSIGNMENT", body: "This is to certify that Jai Bhavani Cargo has no objection regarding the movement, gate exit, or route clearance of the assigned container vehicle on the [Origin] to [Destination] corridor.\n\nAll statutory fleet permits, insurance, and tax documents are valid and up to date." },
  vendor_empanel: { label: "Vendor Empanelment", subject: "CORPORATE VENDOR EMPANELMENT & FLEET PROFILE", body: "Dear Procurement Team,\n\nWe are pleased to submit our empanelment dossier for Pan-India 32FT SXL / MXL & 24FT Closed Container operations.\n\n\u2022 Primary Lanes: [Origin] to [Destination]\n\u2022 Fleet Compliance: 100% GPS, e-POD & GST Compliant\n\u2022 Indicative Freight: Rs. [Amount]/- per trip\n\nWe look forward to a long-term association." },
  payment_notice: { label: "Payment Notice", subject: "OFFICIAL REMINDER - OUTSTANDING FREIGHT SETTLEMENT", body: "Dear Accounts Team,\n\nThis is a formal reminder regarding pending freight invoices for completed dispatches on [Origin] to [Destination]. Kindly process the outstanding settlement of Rs. [Amount]/- at your earliest convenience and share the UTR reference.\n\nThank you for your prompt attention." }
};

const LH_THEMES = {
  classic: { label: "Classic Navy", border: "#0f172a", accent: "#1e3a8a", tag: "#475569" },
  gold: { label: "Executive Gold", border: "#b45309", accent: "#0f172a", tag: "#b45309" },
  minimal: { label: "Minimal Slate", border: "#334155", accent: "#0f172a", tag: "#64748b" }
};

const VCARD_THEMES = {
  midnight: { label: "Midnight Gold", bg: "#0f172a", text: "#ffffff", sub: "#94a3b8", accent: "#f59e0b", border: "#334155" },
  ivory: { label: "Executive Ivory", bg: "#ffffff", text: "#0f172a", sub: "#475569", accent: "#1e3a8a", border: "#cbd5e1" },
  navy: { label: "Royal Navy", bg: "#0b1e3f", text: "#f8fafc", sub: "#cbd5e1", accent: "#38bdf8", border: "#1e40af" },
  amber: { label: "Industrial Amber", bg: "#18181b", text: "#fafafa", sub: "#a1a1aa", accent: "#fbbf24", border: "#b45309" }
};

const BANK_PRESETS = {
  cts: { label: "Standard CTS-2010", x: 0, y: 0 },
  hdfc: { label: "HDFC Bank", x: 2, y: -1 },
  sbi: { label: "State Bank (SBI)", x: -2, y: 2 },
  icici: { label: "ICICI Bank", x: 1, y: 1 },
  axis: { label: "Axis Bank", x: -1, y: -2 },
  kotak: { label: "Kotak Mahindra Bank", x: 0, y: 1 }
};

const REG_KEY = "jbc_cheque_register_v1";
const LETTERS_KEY = "jbc_issued_letters_v1";
const CAL_KEY = "jbc_cheque_cal_v1";

function RubberStamp({ companyName }) {
  return React.createElement("div", {
    style: {
      width: "110px",
      height: "110px",
      borderRadius: "9999px",
      border: "2.5px dashed #1e3a8a",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      color: "#1e3a8a",
      opacity: 0.78,
      transform: "rotate(-10deg)",
      padding: "6px",
      userSelect: "none"
    }
  },
    React.createElement("div", { style: { fontSize: "7.5px", fontWeight: 900, letterSpacing: "0.8px", textTransform: "uppercase", lineHeight: 1.2 } }, companyName),
    React.createElement("div", { style: { width: "70%", height: "1px", backgroundColor: "#1e3a8a", margin: "4px 0" } }),
    React.createElement("div", { style: { fontSize: "8px", fontWeight: 900, letterSpacing: "0.5px" } }, "AUTHORISED"),
    React.createElement("div", { style: { fontSize: "7px", fontWeight: 700, marginTop: "2px" } }, "GHATKESAR • HYD")
  );
}

async function toDataUrlSafe(url) {
  if (!url || url.startsWith("data:")) return url;
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) return url;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || url));
      r.onerror = () => resolve(url);
      r.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

export default function BrandingStudioPro() {
  const [tab, setTab] = useState("letterhead");
  const [previewZoom, setPreviewZoom] = useState("fit");
  const [exporting, setExporting] = useState(false);

  const [company, setCompany] = useState({
    company_name: "JAI BHAVANI CARGO",
    company_address: "Plot no 3, Patel nagar, Ghatkesar, pin: 501301",
    company_phone: "+91 7794072244",
    company_email: "operations@jaibhavanicargo.com",
    company_website: "www.jaibhavanicargo.com",
    company_gstin: "36DPXPR9171A1Z8",
    pan_number: "DPXPR9171A",
    msme_number: "UDYAM-TS-09-0014289",
    signatory_name: "Vinod Kumar Rathod",
    signatory_title: "Managing Director",
    logo_url: "/logo.png",
    signature_url: ""
  });

  const [employees, setEmployees] = useState([]);
  const [clients, setClients] = useState([]);
  const [routes, setRoutes] = useState([]);

  const [lhTemplate, setLhTemplate] = useState("blank");
  const [lhTheme, setLhTheme] = useState("classic");
  const [lhOpts, setLhOpts] = useState({ showStamp: true, showSign: true, showWatermark: true, showQr: false });
  const [lh, setLh] = useState({
    refNo: "JBC/2026-27/01",
    date: new Date().toISOString().split("T")[0],
    toName: "The Branch Manager / Concerned Authority",
    subject: LETTER_TEMPLATES.blank.subject,
    body: LETTER_TEMPLATES.blank.body
  });
  const [issuedLetters, setIssuedLetters] = useState(() => {
    try { return JSON.parse(localStorage.getItem(LETTERS_KEY) || "[]"); } catch { return []; }
  });

  const [idSide, setIdSide] = useState("both");
  const [idCard, setIdCard] = useState({
    empCode: "EMP-001",
    name: "Vinod Kumar Rathod",
    role: "Managing Director",
    phone: "+91 7794072244",
    bloodGroup: "O+",
    validTill: "Dec 2027",
    deptOrLicense: "Command & Operations",
    emergencyPhone: "+91 7794072244",
    address: "Ghatkesar, Hyderabad, Telangana",
    photoUrl: ""
  });
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchSelectedIds, setBatchSelectedIds] = useState([]);

  const [vcSide, setVcSide] = useState("both");
  const [vcTheme, setVcTheme] = useState("midnight");
  const [vcard, setVcard] = useState({
    name: "Vinod Kumar Rathod",
    title: "Managing Director",
    phone: "+91 7794072244",
    email: "operations@jaibhavanicargo.com",
    website: "www.jaibhavanicargo.com",
    services: "32FT SXL / MXL Containers • Pan-India Linehaul • Express FTL"
  });

  const [calMap, setCalMap] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CAL_KEY) || "{}"); } catch { return {}; }
  });

  const [cheque, setCheque] = useState(() => {
    const saved = (() => { try { return JSON.parse(localStorage.getItem(CAL_KEY) || "{}"); } catch { return {}; } })();
    const c = saved.cts || BANK_PRESETS.cts;
    return {
      bankPreset: "cts",
      bankName: "HDFC Bank — Ghatkesar",
      chequeNo: "000142",
      date: new Date().toISOString().split("T")[0],
      payee: "Indian Oil Corporation Ltd",
      amount: "25000",
      acPayee: true,
      leafMode: false,
      offsetX: c.x ?? 0,
      offsetY: c.y ?? 0
    };
  });
  const [chequeSearch, setChequeSearch] = useState("");
  const [chequeRegister, setChequeRegister] = useState(() => {
    try { return JSON.parse(localStorage.getItem(REG_KEY) || "[]"); } catch { return []; }
  });

  useEffect(() => {
    (async () => {
      try {
        const [cs, emps, cls, rts] = await Promise.all([
          pb.collection("company_settings").getOne("companysettings", { $autoCancel: false }).catch(() => null),
          pb.collection("employees").getFullList({ sort: "name", $autoCancel: false }).catch(() => []),
          pb.collection("clients").getFullList({ sort: "company_name", $autoCancel: false }).catch(() => []),
          pb.collection("routes").getFullList({ sort: "route_name", $autoCancel: false }).catch(() => [])
        ]);
        if (cs) {
          setCompany((prev) => ({
            ...prev,
            company_name: cs.company_name || prev.company_name,
            company_address: cs.company_address || prev.company_address,
            company_phone: cs.company_phone || prev.company_phone,
            company_email: cs.company_email || prev.company_email,
            company_website: cs.company_website || prev.company_website,
            company_gstin: cs.company_gstin || prev.company_gstin,
            pan_number: cs.pan_number || prev.pan_number,
            msme_number: cs.msme_number || prev.msme_number,
            signatory_name: cs.signatory_name || prev.signatory_name,
            signatory_title: cs.signatory_title || prev.signatory_title,
            logo_url: cs.company_logo ? pb.files.getUrl(cs, cs.company_logo) : "/logo.png",
            signature_url: cs.e_signature ? pb.files.getUrl(cs, cs.e_signature) : ""
          }));
        }
        setEmployees((emps || []).filter((e) => !["terminated", "inactive", "resigned"].includes(String(e.status || "Active").toLowerCase())));
        setClients(cls || []);
        setRoutes(rts || []);
      } catch (_) {}
    })();
  }, []);

  const printNode = (elementId, title, pageRule = "@page{size:A4;margin:6mm;}") => {
    const el = document.getElementById(elementId);
    if (!el) return;
    const frame = document.createElement("iframe");
    frame.style.position = "fixed";
    frame.style.width = "0";
    frame.style.height = "0";
    frame.style.border = "0";
    document.body.appendChild(frame);
    const doc = frame.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><title>${title}</title><style>${pageRule}*{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;font-family:'Segoe UI',Roboto,Arial,sans-serif;}body{margin:0;padding:0;background:#fff;display:flex;justify-content:center;}</style></head><body>${el.outerHTML}</body></html>`);
    doc.close();
    setTimeout(() => {
      frame.contentWindow.focus();
      frame.contentWindow.print();
      setTimeout(() => {
        if (document.body.contains(frame)) document.body.removeChild(frame);
      }, 1000);
    }, 300);
  };

  const exportNodeToPng = async (elementId, fileBase) => {
    const el = document.getElementById(elementId);
    if (!el) return;
    setExporting(true);
    const tid = toast.loading("Rendering high-res PNG...");
    try {
      const clone = el.cloneNode(true);
      clone.style.transform = "none";
      clone.style.margin = "0";
      const imgs = Array.from(clone.querySelectorAll("img"));
      await Promise.all(imgs.map(async (im) => {
        const src = im.getAttribute("src");
        if (src) im.setAttribute("src", await toDataUrlSafe(src));
      }));
      const rect = el.getBoundingClientRect();
      const w = Math.max(Math.ceil(el.scrollWidth || rect.width), 300);
      const h = Math.max(Math.ceil(el.scrollHeight || rect.height), 200);
      const xhtml = new XMLSerializer().serializeToString(clone);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:'Segoe UI',Roboto,Arial,sans-serif;">${xhtml}</div></foreignObject></svg>`;
      const svgUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      const img = new Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
        img.src = svgUrl;
      });
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext("2d");
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `${fileBase}.png`;
      a.click();
      toast.success("Downloaded PNG!", { id: tid });
    } catch (err) {
      console.warn("PNG export fallback to print:", err);
      toast.info("Using Print-to-PDF fallback for crisp output", { id: tid });
      printNode(elementId, fileBase);
    } finally {
      setExporting(false);
    }
  };

  const downloadLetterheadPdf = async () => {
    setExporting(true);
    const tid = toast.loading("Generating A4 PDF...");
    try {
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const theme = LH_THEMES[lhTheme] || LH_THEMES.classic;
      doc.setDrawColor(theme.border);
      doc.setLineWidth(1.2);
      doc.line(14, 14, 196, 14);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(theme.accent);
      doc.text(company.company_name || "JAI BHAVANI CARGO", 14, 24);
      doc.setFontSize(8);
      doc.setTextColor(theme.tag);
      doc.text("GOODS TRANSPORT OPERATORS & FLEET CONTRACTORS", 14, 29);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      doc.text(company.company_address || "", 14, 34);
      doc.text(`Ph: ${company.company_phone} | ${company.company_email}`, 196, 22, { align: "right" });
      doc.text(`GSTIN: ${company.company_gstin} | PAN: ${company.pan_number}`, 196, 27, { align: "right" });
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.4);
      doc.line(14, 38, 196, 38);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`Ref: ${lh.refNo}`, 14, 46);
      doc.text(`Date: ${lh.date}`, 196, 46, { align: "right" });

      doc.setFont("helvetica", "bold");
      doc.text("To,", 14, 56);
      doc.text(lh.toName || "", 14, 61);

      doc.setFontSize(11);
      doc.text(lh.subject || "", 105, 73, { align: "center" });
      doc.line(40, 74.5, 170, 74.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(30, 41, 59);
      const lines = doc.splitTextToSize(lh.body || "", 180);
      doc.text(lines, 14, 86);

      doc.setDrawColor(203, 213, 225);
      doc.line(14, 260, 196, 260);
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`MSME: ${company.msme_number}`, 14, 267);
      doc.text(`Web: ${company.company_website} | Subject to Hyderabad Jurisdiction`, 14, 272);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`For ${company.company_name}`, 196, 267, { align: "right" });
      doc.text(company.signatory_name || "", 196, 281, { align: "right" });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(company.signatory_title || "", 196, 286, { align: "right" });

      doc.save(`${(lh.refNo || "Letterhead").replace(/[^\w-]+/g, "_")}.pdf`);
      toast.success("Downloaded A4 PDF!", { id: tid });
    } catch (e) {
      console.error("PDF error:", e);
      toast.error("Failed to generate PDF", { id: tid });
    } finally {
      setExporting(false);
    }
  };

  const applyEmpToLetter = (empId) => {
    const emp = employees.find((x) => x.id === empId);
    if (!emp) return;
    const code = emp.employee_id || emp.emp_code || "EMP-" + emp.id.slice(0, 4).toUpperCase();
    const role = emp.role || emp.designation || "Fleet Driver";
    const join = emp.joining_date ? String(emp.joining_date).split("T")[0] : "01-01-2025";
    const sal = emp.basic_salary || emp.salary || "22,000";
    const base = LETTER_TEMPLATES[lhTemplate] || LETTER_TEMPLATES.blank;
    const filled = base.body
      .replace(/\[Employee Name\]/g, emp.name || "")
      .replace(/\[Designation\]/g, role)
      .replace(/\[EMP-ID\]/g, code)
      .replace(/\[Start Date\]/g, join)
      .replace(/\[End Date\]/g, lh.date)
      .replace(/\[Amount\]/g, String(sal));
    setLh((p) => ({ ...p, toName: emp.name || p.toName, body: filled }));
    toast.success(`Auto-filled ${emp.name} into letter`);
  };

  const applyClientOrRouteToLetter = (clientId, routeId) => {
    const cl = clients.find((x) => x.id === clientId);
    const rt = routes.find((x) => x.id === routeId);
    setLh((p) => {
      let body = p.body;
      if (rt) {
        body = body
          .replace(/\[Origin\]/g, rt.origin || "Hyderabad")
          .replace(/\[Destination\]/g, rt.destination || "Destination")
          .replace(/\[Amount\]/g, String(rt.base_freight || rt.agreed_freight || "35,000"));
      }
      return {
        ...p,
        toName: cl ? `${cl.company_name || cl.name}${cl.city ? ", " + cl.city : ""}` : p.toName,
        body
      };
    });
  };

  const saveLetterToRegister = () => {
    const entry = {
      id: Date.now().toString(),
      refNo: lh.refNo,
      date: lh.date,
      toName: lh.toName,
      subject: lh.subject,
      body: lh.body,
      template: lhTemplate,
      theme: lhTheme
    };
    const next = [entry, ...issuedLetters].slice(0, 30);
    setIssuedLetters(next);
    try { localStorage.setItem(LETTERS_KEY, JSON.stringify(next)); } catch {}
    setLh((p) => ({ ...p, refNo: incrementCode(p.refNo) }));
    toast.success(`Saved ${entry.refNo} & incremented Ref#`);
  };

  const deleteLetterEntry = (id) => {
    const next = issuedLetters.filter((x) => x.id !== id);
    setIssuedLetters(next);
    try { localStorage.setItem(LETTERS_KEY, JSON.stringify(next)); } catch {}
  };

  const updateBankCal = (preset, x, y) => {
    const nextCal = { ...calMap, [preset]: { x, y } };
    setCalMap(nextCal);
    try { localStorage.setItem(CAL_KEY, JSON.stringify(nextCal)); } catch {}
  };

  const saveChequeToRegister = () => {
    const entry = {
      id: Date.now().toString(),
      chequeNo: cheque.chequeNo || "—",
      bankName: cheque.bankName || "Bank",
      date: cheque.date,
      payee: cheque.payee,
      amount: cheque.amount,
      acPayee: cheque.acPayee,
      bankPreset: cheque.bankPreset,
      status: "Issued"
    };
    const next = [entry, ...chequeRegister].slice(0, 40);
    setChequeRegister(next);
    try { localStorage.setItem(REG_KEY, JSON.stringify(next)); } catch {}
    setCheque((c) => ({ ...c, chequeNo: incrementCode(c.chequeNo) }));
    toast.success(`Saved Cheque #${entry.chequeNo} & incremented number`);
  };

  const cycleChequeStatus = (id) => {
    const order = ["Issued", "Cleared", "Cancelled", "Void"];
    const next = chequeRegister.map((c) => {
      if (c.id !== id) return c;
      const idx = order.indexOf(c.status || "Issued");
      return { ...c, status: order[(idx + 1) % order.length] };
    });
    setChequeRegister(next);
    try { localStorage.setItem(REG_KEY, JSON.stringify(next)); } catch {}
  };

  const deleteChequeEntry = (id) => {
    const next = chequeRegister.filter((c) => c.id !== id);
    setChequeRegister(next);
    try { localStorage.setItem(REG_KEY, JSON.stringify(next)); } catch {}
  };

  const downloadVcf = () => {
    const vcf = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${vcard.name}`,
      `ORG:${company.company_name}`,
      `TITLE:${vcard.title}`,
      `TEL;TYPE=CELL:${vcard.phone}`,
      `EMAIL:${vcard.email}`,
      `URL:https://${vcard.website || company.company_website}`,
      `ADR;TYPE=WORK:;;${company.company_address}`,
      `NOTE:GSTIN ${company.company_gstin} | ${vcard.services}`,
      "END:VCARD"
    ].join("\n");
    const blob = new Blob([vcf], { type: "text/vcard" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(vcard.name || "contact").replace(/\s+/g, "_")}.vcf`;
    a.click();
    toast.success("Downloaded .vcf contact card");
  };

  const vcardQrData = encodeURIComponent(
    `BEGIN:VCARD\nVERSION:3.0\nFN:${vcard.name}\nORG:${company.company_name}\nTITLE:${vcard.title}\nTEL:${vcard.phone}\nEMAIL:${vcard.email}\nURL:https://${vcard.website}\nADR:;;${company.company_address}\nNOTE:GSTIN ${company.company_gstin}\nEND:VCARD`
  );
  const empVerifyUrl = encodeURIComponent(`${typeof window !== "undefined" ? window.location.origin : "https://jaibhavanicargo.com"}/verify-employee/${encodeURIComponent(idCard.empCode || "EMP")}`);
  const lhVerifyUrl = encodeURIComponent(`${typeof window !== "undefined" ? window.location.origin : "https://jaibhavanicargo.com"}/verify-doc/${encodeURIComponent(lh.refNo || "DOC")}`);

  const activeLhTheme = LH_THEMES[lhTheme] || LH_THEMES.classic;
  const activeVcTheme = VCARD_THEMES[vcTheme] || VCARD_THEMES.midnight;
  const zoomScale = previewZoom === "75" ? 0.75 : previewZoom === "100" ? 1 : 0.92;

  const filteredCheques = useMemo(() => {
    const q = chequeSearch.trim().toLowerCase();
    if (!q) return chequeRegister;
    return chequeRegister.filter((c) =>
      [c.chequeNo, c.payee, c.bankName, c.status, c.date].some((v) => String(v || "").toLowerCase().includes(q))
    );
  }, [chequeRegister, chequeSearch]);

  const printBatchIdCards = () => {
    const chosen = employees.filter((e) => batchSelectedIds.includes(e.id));
    if (chosen.length === 0) {
      toast.error("Select at least 1 employee");
      return;
    }
    const cardsHtml = chosen.map((emp) => {
      const pic = emp.photo || emp.avatar || emp.profile_photo;
      const picUrl = pic ? pb.files.getUrl(emp, pic) : "";
      const code = emp.employee_id || emp.emp_code || "EMP-" + emp.id.slice(0, 4).toUpperCase();
      const role = emp.role || emp.designation || "Fleet Pilot";
      const ph = emp.contact || emp.phone || "—";
      const bg = emp.blood_group || "O+";
      return `<div style="width:86mm;border:1.5px solid #0f172a;border-radius:10px;overflow:hidden;background:#fff;color:#0f172a;page-break-inside:avoid;margin:4mm;">
        <div style="background:#0f172a;color:#fff;padding:8px;text-align:center;">
          <div style="font-size:11px;font-weight:900;">${company.company_name}</div>
          <div style="font-size:7px;color:#f59e0b;font-weight:700;text-transform:uppercase;">Official Staff ID</div>
        </div>
        <div style="padding:10px;text-align:center;">
          <div style="width:54px;height:54px;margin:0 auto 6px;border-radius:8px;border:1.5px solid #0f172a;overflow:hidden;background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-weight:900;">
            ${picUrl ? `<img src="${picUrl}" style="width:100%;height:100%;object-fit:cover;" />` : (emp.name || "JB").slice(0, 2).toUpperCase()}
          </div>
          <div style="font-size:13px;font-weight:900;">${emp.name || ""}</div>
          <div style="font-size:9px;font-weight:800;color:#b45309;text-transform:uppercase;">${role}</div>
          <div style="margin-top:8px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:6px 8px;text-align:left;font-size:9px;line-height:1.5;">
            <div><b>Emp ID:</b> ${code}</div>
            <div><b>Mobile:</b> ${ph}</div>
            <div><b>Blood:</b> ${bg} | <b>Valid:</b> Dec 2027</div>
          </div>
        </div>
      </div>`;
    }).join("");

    const frame = document.createElement("iframe");
    frame.style.position = "fixed";
    frame.style.width = "0";
    frame.style.height = "0";
    frame.style.border = "0";
    document.body.appendChild(frame);
    const doc = frame.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><title>Batch_ID_Cards</title><style>@page{size:A4;margin:8mm;}*{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;font-family:'Segoe UI',Arial,sans-serif;}body{margin:0;display:flex;flex-wrap:wrap;justify-content:center;}</style></head><body>${cardsHtml}</body></html>`);
    doc.close();
    setTimeout(() => {
      frame.contentWindow.focus();
      frame.contentWindow.print();
      setTimeout(() => { if (document.body.contains(frame)) document.body.removeChild(frame); }, 1000);
    }, 350);
  };

  const lblCls = "block text-[11px] font-bold text-slate-400 mb-1 uppercase tracking-wide";
  const inpCls = "w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 outline-none rounded-lg px-2.5 py-2 text-white text-xs";

  const ZoomBar = () => React.createElement("div", { className: "flex items-center justify-between w-full mb-3 pb-2 border-b border-slate-800/80 text-[11px]" },
    React.createElement("span", { className: "text-slate-400 font-semibold" }, "Live Studio Canvas"),
    React.createElement("div", { className: "flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800" },
      [["75", "75%"], ["fit", "Fit"], ["100", "100%"]].map(([k, l]) =>
        React.createElement("button", {
          key: k,
          type: "button",
          onClick: () => setPreviewZoom(k),
          className: `px-2 py-0.5 rounded font-bold cursor-pointer ${previewZoom === k ? "bg-amber-500 text-slate-950" : "text-slate-400 hover:text-white"}`
        }, l)
      )
    )
  );

  return React.createElement("div", { className: "min-h-screen bg-slate-950 text-slate-100 p-3 sm:p-6 pb-24 sm:pb-8" },
    React.createElement("div", { className: "w-full space-y-5" },
      // Header Bar
      React.createElement("div", { className: "bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-lg" },
        React.createElement("div", { className: "flex items-center gap-3" },
          React.createElement("img", { src: company.logo_url || "/logo.png", alt: "Logo", className: "w-10 h-10 rounded-xl bg-white p-1 object-contain border border-slate-700 shrink-0" }),
          React.createElement("div", { className: "min-w-0" },
            React.createElement("div", { className: "flex items-center gap-2 flex-wrap" },
              React.createElement("h1", { className: "text-lg sm:text-xl font-black text-white" }, "Corporate Branding Studio"),
              React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" }, "2026 Pro")
            ),
            React.createElement("p", { className: "text-[11px] text-slate-400 truncate" },
              "Synced: ", company.company_name, " • GSTIN: ", company.company_gstin,
              company.signature_url ? " • ✓ E-Sign" : " • No E-Sign"
            )
          )
        ),
        React.createElement("div", { className: "flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 overflow-x-auto text-xs" },
          [["letterhead", "Letterhead"], ["id-card", "Employee ID Card"], ["visiting-card", "Visiting Card"], ["cheque", "Cheque Writer"]].map(([id, lbl]) =>
            React.createElement("button", {
              key: id,
              type: "button",
              onClick: () => setTab(id),
              className: `px-3.5 py-1.5 rounded-lg font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${tab === id ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-white"}`
            }, lbl)
          )
        )
      ),

      // ==================== TAB 1: LETTERHEAD ====================
      tab === "letterhead" && React.createElement("div", { className: "space-y-5" },
        React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-5" },
          React.createElement("div", { className: "lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs h-fit" },
            React.createElement("div", { className: "flex flex-wrap items-center justify-between border-b border-slate-800 pb-2.5 gap-2" },
              React.createElement("span", { className: "font-bold text-white uppercase tracking-wider text-[11px]" }, "Letterhead Controls"),
              React.createElement("div", { className: "flex flex-wrap items-center gap-1.5" },
                React.createElement("button", {
                  type: "button",
                  onClick: () => {
                    navigator.clipboard.writeText(`${lh.subject}\nRef: ${lh.refNo} | Date: ${lh.date}\nTo: ${lh.toName}\n\n${lh.body}`);
                    toast.success("Letter text copied");
                  },
                  className: "px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                }, "Copy"),
                React.createElement("button", {
                  type: "button",
                  onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(`*${company.company_name}*\nRef: ${lh.refNo} | Date: ${lh.date}\n*${lh.subject}*\n\n${lh.body}`)}`, "_blank"),
                  className: "px-2 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 font-bold cursor-pointer"
                }, "WhatsApp"),
                React.createElement("button", {
                  type: "button",
                  disabled: exporting,
                  onClick: downloadLetterheadPdf,
                  className: "px-2.5 py-1.5 rounded-lg bg-blue-600/25 border border-blue-500/40 text-blue-300 hover:bg-blue-600/35 font-bold cursor-pointer"
                }, "PDF"),
                React.createElement("button", {
                  type: "button",
                  disabled: exporting,
                  onClick: () => exportNodeToPng("jbc-letterhead-preview", `Letterhead_${lh.refNo.replace(/[^\w-]+/g, "_")}`),
                  className: "px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                }, "PNG"),
                React.createElement("button", {
                  type: "button",
                  onClick: () => printNode("jbc-letterhead-preview", "Official_Letterhead", "@page{size:A4;margin:0;}"),
                  className: "px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer"
                }, "Print A4")
              )
            ),

            React.createElement("div", null,
              React.createElement("label", { className: lblCls }, "Quick Template"),
              React.createElement("div", { className: "grid grid-cols-2 gap-1.5" },
                Object.entries(LETTER_TEMPLATES).map(([k, t]) =>
                  React.createElement("button", {
                    key: k,
                    type: "button",
                    onClick: () => { setLhTemplate(k); setLh((p) => ({ ...p, subject: t.subject, body: t.body })); },
                    className: `px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-semibold cursor-pointer transition truncate ${lhTemplate === k ? "bg-amber-500/15 border-amber-500/60 text-amber-300" : "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300"}`
                  }, t.label)
                )
              )
            ),

            (lhTemplate === "experience" || lhTemplate === "salary" || lhTemplate === "driver_auth") && React.createElement("div", null,
              React.createElement("label", { className: lblCls }, "Auto-Fill Employee"),
              React.createElement("select", { onChange: (e) => applyEmpToLetter(e.target.value), className: inpCls },
                React.createElement("option", { value: "" }, "-- Select Active Staff / Driver --"),
                employees.map((em) => React.createElement("option", { key: em.id, value: em.id }, em.name, " (", em.role || "Staff", ")"))
              )
            ),

            (lhTemplate === "rate" || lhTemplate === "blank" || lhTemplate === "vehicle_noc" || lhTemplate === "vendor_empanel" || lhTemplate === "payment_notice") && React.createElement("div", { className: "grid grid-cols-2 gap-2" },
              React.createElement("div", null,
                React.createElement("label", { className: lblCls }, "Auto-Fill Client"),
                React.createElement("select", { onChange: (e) => applyClientOrRouteToLetter(e.target.value, ""), className: inpCls },
                  React.createElement("option", { value: "" }, "-- Client --"),
                  clients.map((cl) => React.createElement("option", { key: cl.id, value: cl.id }, cl.company_name || cl.name))
                )
              ),
              React.createElement("div", null,
                React.createElement("label", { className: lblCls }, "Auto-Fill Route"),
                React.createElement("select", { onChange: (e) => applyClientOrRouteToLetter("", e.target.value), className: inpCls },
                  React.createElement("option", { value: "" }, "-- Route --"),
                  routes.map((rt) => React.createElement("option", { key: rt.id, value: rt.id }, rt.route_name || `${rt.origin} - ${rt.destination}`))
                )
              )
            ),

            React.createElement("div", null,
              React.createElement("label", { className: lblCls }, "Letterhead Theme & Seals"),
              React.createElement("div", { className: "grid grid-cols-3 gap-1.5 mb-2" },
                Object.entries(LH_THEMES).map(([k, t]) =>
                  React.createElement("button", {
                    key: k,
                    type: "button",
                    onClick: () => setLhTheme(k),
                    className: `px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${lhTheme === k ? "bg-amber-500 text-slate-950" : "bg-slate-950 border border-slate-800 text-slate-300"}`
                  }, t.label)
                )
              ),
              React.createElement("div", { className: "flex flex-wrap gap-3 text-[11px] font-bold text-slate-300" },
                React.createElement("label", { className: "flex items-center gap-1.5 cursor-pointer" }, React.createElement("input", { type: "checkbox", checked: lhOpts.showStamp, onChange: (e) => setLhOpts({ ...lhOpts, showStamp: e.target.checked }) }), "Digital Stamp"),
                React.createElement("label", { className: "flex items-center gap-1.5 cursor-pointer" }, React.createElement("input", { type: "checkbox", checked: lhOpts.showSign, onChange: (e) => setLhOpts({ ...lhOpts, showSign: e.target.checked }) }), "E-Signature"),
                React.createElement("label", { className: "flex items-center gap-1.5 cursor-pointer" }, React.createElement("input", { type: "checkbox", checked: lhOpts.showWatermark, onChange: (e) => setLhOpts({ ...lhOpts, showWatermark: e.target.checked }) }), "Watermark"),
                React.createElement("label", { className: "flex items-center gap-1.5 cursor-pointer" }, React.createElement("input", { type: "checkbox", checked: lhOpts.showQr, onChange: (e) => setLhOpts({ ...lhOpts, showQr: e.target.checked }) }), "Verify QR")
              )
            ),

            React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
              React.createElement("div", null, React.createElement("label", { className: lblCls }, "Ref No"), React.createElement("input", { value: lh.refNo, onChange: (e) => setLh({ ...lh, refNo: e.target.value }), className: inpCls })),
              React.createElement("div", null, React.createElement("label", { className: lblCls }, "Date"), React.createElement("input", { type: "date", value: lh.date, onChange: (e) => setLh({ ...lh, date: e.target.value }), className: inpCls }))
            ),
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Recipient / To"), React.createElement("input", { value: lh.toName, onChange: (e) => setLh({ ...lh, toName: e.target.value }), className: inpCls })),
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Subject"), React.createElement("input", { value: lh.subject, onChange: (e) => setLh({ ...lh, subject: e.target.value }), className: inpCls + " font-bold" })),
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Body Content"), React.createElement("textarea", { rows: 6, value: lh.body, onChange: (e) => setLh({ ...lh, body: e.target.value }), className: inpCls + " leading-relaxed" })),
            React.createElement("button", {
              type: "button",
              onClick: saveLetterToRegister,
              className: "w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-bold text-xs cursor-pointer"
            }, "Save to Issued Register & Next Ref#")
          ),

          // Live A4 Preview
          React.createElement("div", { className: "lg:col-span-8 bg-slate-900/50 border border-slate-800 rounded-2xl p-4 flex flex-col items-center overflow-auto" },
            React.createElement(ZoomBar, null),
            React.createElement("div", {
              id: "jbc-letterhead-preview",
              style: {
                width: "210mm",
                minHeight: "297mm",
                backgroundColor: "#ffffff",
                color: "#0f172a",
                padding: "16mm 18mm",
                boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
                borderTop: `6px solid ${activeLhTheme.border}`,
                position: "relative",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                transform: `scale(${zoomScale})`,
                transformOrigin: "top center"
              }
            },
              lhOpts.showWatermark && React.createElement("div", {
                style: {
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  pointerEvents: "none",
                  opacity: 0.06,
                  zIndex: 0
                }
              }, React.createElement("img", { src: company.logo_url || "/logo.png", alt: "", style: { width: "260px", objectFit: "contain" } })),
              React.createElement("div", { style: { position: "relative", zIndex: 1 } },
                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `2px solid ${activeLhTheme.border}`, paddingBottom: "12px", marginBottom: "16px" } },
                  React.createElement("div", { style: { display: "flex", alignItems: "center", gap: "14px" } },
                    React.createElement("img", { src: company.logo_url || "/logo.png", alt: "Logo", style: { height: "52px", width: "52px", objectFit: "contain" } }),
                    React.createElement("div", null,
                      React.createElement("div", { style: { fontSize: "22px", fontWeight: 900, letterSpacing: "0.5px", color: activeLhTheme.accent } }, company.company_name),
                      React.createElement("div", { style: { fontSize: "9px", fontWeight: 800, color: activeLhTheme.tag, letterSpacing: "1.2px", textTransform: "uppercase" } }, "GOODS TRANSPORT OPERATORS & FLEET CONTRACTORS"),
                      React.createElement("div", { style: { fontSize: "9.5px", color: "#475569", marginTop: "3px" } }, company.company_address)
                    )
                  ),
                  React.createElement("div", { style: { textAlign: "right", fontSize: "9.5px", color: "#334155", lineHeight: 1.5 } },
                    React.createElement("div", null, React.createElement("b", null, "Ph: "), company.company_phone),
                    React.createElement("div", null, React.createElement("b", null, "Email: "), company.company_email),
                    React.createElement("div", null, React.createElement("b", null, "GSTIN: "), company.company_gstin),
                    React.createElement("div", null, React.createElement("b", null, "PAN: "), company.pan_number)
                  )
                ),
                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "11px", fontWeight: 700, marginBottom: "18px" } },
                  React.createElement("span", null, "Ref: ", lh.refNo),
                  React.createElement("span", null, "Date: ", lh.date)
                ),
                React.createElement("div", { style: { fontSize: "12px", marginBottom: "18px", lineHeight: 1.5 } },
                  React.createElement("div", { style: { fontWeight: 700 } }, "To,"),
                  React.createElement("div", { style: { fontWeight: 700 } }, lh.toName)
                ),
                React.createElement("div", { style: { fontSize: "13px", fontWeight: 800, textDecoration: "underline", textAlign: "center", marginBottom: "18px" } }, lh.subject),
                React.createElement("div", { style: { fontSize: "12px", lineHeight: 1.8, whiteSpace: "pre-wrap", color: "#1e293b" } }, lh.body)
              ),
              React.createElement("div", { style: { position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: "1px solid #cbd5e1", paddingTop: "16px", marginTop: "32px" } },
                React.createElement("div", { style: { display: "flex", alignItems: "flex-end", gap: "12px" } },
                  lhOpts.showQr && React.createElement("img", { src: `https://api.qrserver.com/v1/create-qr-code/?size=70x70&data=${lhVerifyUrl}`, alt: "Verify QR", style: { width: "54px", height: "54px", border: "1px solid #cbd5e1", borderRadius: "6px", padding: "2px" } }),
                  React.createElement("div", { style: { fontSize: "9.5px", color: "#64748b", lineHeight: 1.6 } },
                    React.createElement("div", null, "MSME: ", company.msme_number),
                    React.createElement("div", null, "Web: ", company.company_website),
                    React.createElement("div", null, "Subject to Hyderabad Jurisdiction")
                  )
                ),
                React.createElement("div", { style: { display: "flex", alignItems: "flex-end", gap: "18px" } },
                  lhOpts.showStamp && React.createElement(RubberStamp, { companyName: company.company_name }),
                  React.createElement("div", { style: { textAlign: "right" } },
                    React.createElement("div", { style: { fontSize: "11px", fontWeight: 800, color: "#0f172a" } }, "For ", company.company_name),
                    lhOpts.showSign && company.signature_url && React.createElement("img", { src: company.signature_url, alt: "Sign", style: { height: "42px", marginLeft: "auto", marginTop: "4px" } }),
                    React.createElement("div", { style: { fontSize: "11px", fontWeight: 700, marginTop: lhOpts.showSign && company.signature_url ? "4px" : "24px", borderTop: "1px solid #cbd5e1", paddingTop: "4px" } }, company.signatory_name),
                    React.createElement("div", { style: { fontSize: "9.5px", color: "#475569" } }, company.signatory_title)
                  )
                )
              )
            )
          )
        ),

        issuedLetters.length > 0 && React.createElement("div", { className: "bg-slate-900 border border-slate-800 rounded-2xl p-4" },
          React.createElement("div", { className: "text-xs font-bold text-white uppercase tracking-wider mb-3" }, "Issued Letters Register (", issuedLetters.length, ")"),
          React.createElement("div", { className: "overflow-x-auto" },
            React.createElement("table", { className: "w-full text-xs text-left" },
              React.createElement("thead", { className: "text-[10px] uppercase text-slate-400 border-b border-slate-800" },
                React.createElement("tr", null,
                  React.createElement("th", { className: "py-2 pr-3" }, "Ref #"),
                  React.createElement("th", { className: "py-2 pr-3" }, "Date"),
                  React.createElement("th", { className: "py-2 pr-3" }, "Recipient"),
                  React.createElement("th", { className: "py-2 pr-3" }, "Subject"),
                  React.createElement("th", { className: "py-2 text-right" }, "Actions")
                )
              ),
              React.createElement("tbody", { className: "divide-y divide-slate-800/60" },
                issuedLetters.map((item) =>
                  React.createElement("tr", { key: item.id, className: "hover:bg-slate-800/30" },
                    React.createElement("td", { className: "py-2 pr-3 font-mono font-bold text-amber-400" }, item.refNo),
                    React.createElement("td", { className: "py-2 pr-3 font-mono text-slate-300" }, item.date),
                    React.createElement("td", { className: "py-2 pr-3 font-semibold text-white" }, item.toName),
                    React.createElement("td", { className: "py-2 pr-3 text-slate-300 truncate max-w-[260px]" }, item.subject),
                    React.createElement("td", { className: "py-2 text-right space-x-2 whitespace-nowrap" },
                      React.createElement("button", {
                        type: "button",
                        onClick: () => { setLh({ refNo: item.refNo, date: item.date, toName: item.toName, subject: item.subject, body: item.body }); if (item.template) setLhTemplate(item.template); if (item.theme) setLhTheme(item.theme); toast.success("Loaded " + item.refNo); },
                        className: "px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                      }, "Load"),
                      React.createElement("button", {
                        type: "button",
                        onClick: () => deleteLetterEntry(item.id),
                        className: "px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 font-bold cursor-pointer"
                      }, "Del")
                    )
                  )
                )
              )
            )
          )
        )
      ),

      // ==================== TAB 2: EMPLOYEE ID CARD ====================
      tab === "id-card" && React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-5" },
        React.createElement("div", { className: "lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs h-fit" },
          React.createElement("div", { className: "flex flex-wrap items-center justify-between border-b border-slate-800 pb-2.5 gap-2" },
            React.createElement("span", { className: "font-bold text-white uppercase tracking-wider text-[11px]" }, "ID Card Generator"),
            React.createElement("div", { className: "flex flex-wrap items-center gap-1.5" },
              React.createElement("button", {
                type: "button",
                onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(`*${company.company_name} — Official Staff ID*\nName: ${idCard.name}\nEmp ID: ${idCard.empCode}\nRole: ${idCard.role}\nMobile: ${idCard.phone}\nValid Till: ${idCard.validTill}`)}`, "_blank"),
                className: "px-2 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 font-bold cursor-pointer"
              }, "WhatsApp"),
              React.createElement("button", {
                type: "button",
                disabled: exporting,
                onClick: () => exportNodeToPng("jbc-id-preview", `ID_Card_${idCard.empCode}`),
                className: "px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
              }, "PNG"),
              React.createElement("button", {
                type: "button",
                onClick: () => { setBatchSelectedIds(employees.map((e) => e.id)); setBatchModalOpen(true); },
                className: "px-2.5 py-1.5 rounded-lg bg-blue-600/25 border border-blue-500/40 text-blue-300 font-bold cursor-pointer"
              }, "Batch A4"),
              React.createElement("button", {
                type: "button",
                onClick: () => printNode("jbc-id-preview", `ID_Card_${idCard.empCode}`),
                className: "px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer"
              }, "Print")
            )
          ),

          React.createElement("div", { className: "flex items-center justify-between gap-2" },
            React.createElement("div", { className: "flex-1" },
              React.createElement("label", { className: lblCls }, "Auto-Fill from Active Employee"),
              React.createElement("select", {
                onChange: (e) => {
                  const emp = employees.find((x) => x.id === e.target.value);
                  if (emp) {
                    const pic = emp.photo || emp.avatar || emp.profile_photo;
                    setIdCard({
                      empCode: emp.employee_id || emp.emp_code || "EMP-" + emp.id.slice(0, 4).toUpperCase(),
                      name: emp.name || "",
                      role: emp.role || emp.designation || "Highway Pilot / Driver",
                      phone: emp.contact || emp.phone || "",
                      bloodGroup: emp.blood_group || "O+",
                      validTill: "Dec 2027",
                      deptOrLicense: emp.license_number || emp.department || "Fleet Operations",
                      emergencyPhone: emp.emergency_contact || company.company_phone,
                      address: emp.address || "Hyderabad, Telangana",
                      photoUrl: pic ? pb.files.getUrl(emp, pic) : ""
                    });
                  }
                },
                className: inpCls
              },
                React.createElement("option", { value: "" }, "-- Select Employee / Driver --"),
                employees.map((emp) => React.createElement("option", { key: emp.id, value: emp.id }, emp.name, " (", emp.role || "Staff", ")"))
              )
            ),
            React.createElement("div", null,
              React.createElement("label", { className: lblCls }, "Card Side"),
              React.createElement("div", { className: "flex bg-slate-950 p-0.5 rounded-lg border border-slate-800" },
                [["front", "Front"], ["back", "Back"], ["both", "Both"]].map(([k, l]) =>
                  React.createElement("button", {
                    key: k,
                    type: "button",
                    onClick: () => setIdSide(k),
                    className: `px-2 py-1.5 rounded-md font-bold cursor-pointer ${idSide === k ? "bg-amber-500 text-slate-950" : "text-slate-400"}`
                  }, l)
                )
              )
            )
          ),

          React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Employee ID"), React.createElement("input", { value: idCard.empCode, onChange: (e) => setIdCard({ ...idCard, empCode: e.target.value }), className: inpCls + " font-mono" })),
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Blood Group"), React.createElement("input", { value: idCard.bloodGroup, onChange: (e) => setIdCard({ ...idCard, bloodGroup: e.target.value }), className: inpCls }))
          ),
          React.createElement("div", null, React.createElement("label", { className: lblCls }, "Full Name"), React.createElement("input", { value: idCard.name, onChange: (e) => setIdCard({ ...idCard, name: e.target.value }), className: inpCls + " font-bold" })),
          React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Designation"), React.createElement("input", { value: idCard.role, onChange: (e) => setIdCard({ ...idCard, role: e.target.value }), className: inpCls })),
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "License / Dept"), React.createElement("input", { value: idCard.deptOrLicense, onChange: (e) => setIdCard({ ...idCard, deptOrLicense: e.target.value }), className: inpCls }))
          ),
          React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Mobile Number"), React.createElement("input", { value: idCard.phone, onChange: (e) => setIdCard({ ...idCard, phone: e.target.value }), className: inpCls + " font-mono" })),
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Valid Till"), React.createElement("input", { value: idCard.validTill, onChange: (e) => setIdCard({ ...idCard, validTill: e.target.value }), className: inpCls }))
          ),
          React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Emergency Contact"), React.createElement("input", { value: idCard.emergencyPhone, onChange: (e) => setIdCard({ ...idCard, emergencyPhone: e.target.value }), className: inpCls + " font-mono" })),
            React.createElement("div", null,
              React.createElement("label", { className: lblCls }, "Upload / Replace Photo"),
              React.createElement("input", {
                type: "file",
                accept: "image/*",
                onChange: (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => setIdCard((p) => ({ ...p, photoUrl: String(reader.result || "") }));
                  reader.readAsDataURL(file);
                },
                className: "w-full text-[11px] text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:bg-slate-800 file:text-slate-200 file:font-bold cursor-pointer"
              })
            )
          ),
          React.createElement("div", null, React.createElement("label", { className: lblCls }, "Residential Address (Back Side)"), React.createElement("input", { value: idCard.address, onChange: (e) => setIdCard({ ...idCard, address: e.target.value }), className: inpCls }))
        ),

        // ID Card Preview (Front + Back)
        React.createElement("div", { className: "lg:col-span-7 bg-slate-900/50 border border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-col items-center overflow-auto" },
          React.createElement(ZoomBar, null),
          React.createElement("div", { id: "jbc-id-preview", style: { display: "flex", flexWrap: "wrap", gap: "24px", justifyContent: "center", alignItems: "stretch", transform: `scale(${zoomScale})`, transformOrigin: "top center" } },
            (idSide === "front" || idSide === "both") && React.createElement("div", { style: { width: "300px", backgroundColor: "#ffffff", color: "#0f172a", borderRadius: "14px", overflow: "hidden", border: "2px solid #0f172a", boxShadow: "0 20px 40px rgba(0,0,0,0.4)", display: "flex", flexDirection: "column", justifyContent: "space-between" } },
              React.createElement("div", { style: { backgroundColor: "#0f172a", color: "#ffffff", padding: "14px", textAlign: "center" } },
                React.createElement("img", { src: company.logo_url || "/logo.png", alt: "Logo", style: { height: "38px", margin: "0 auto 6px", backgroundColor: "#fff", borderRadius: "6px", padding: "2px" } }),
                React.createElement("div", { style: { fontSize: "14px", fontWeight: 900, letterSpacing: "0.5px" } }, company.company_name),
                React.createElement("div", { style: { fontSize: "8.5px", color: "#f59e0b", fontWeight: 700, textTransform: "uppercase", letterSpacing: "1px" } }, "Official Staff Identity Card")
              ),
              React.createElement("div", { style: { padding: "16px", textAlign: "center" } },
                React.createElement("div", { style: { width: "88px", height: "88px", margin: "0 auto 10px", borderRadius: "12px", border: "2.5px solid #0f172a", overflow: "hidden", backgroundColor: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "26px", fontWeight: 900, color: "#0f172a" } },
                  idCard.photoUrl ? React.createElement("img", { src: idCard.photoUrl, alt: "Staff", style: { width: "100%", height: "100%", objectFit: "cover" } }) : (idCard.name || "JB").slice(0, 2).toUpperCase()
                ),
                React.createElement("div", { style: { fontSize: "16px", fontWeight: 900, color: "#0f172a" } }, idCard.name),
                React.createElement("div", { style: { fontSize: "11px", fontWeight: 800, color: "#b45309", textTransform: "uppercase", marginTop: "2px" } }, idCard.role),
                React.createElement("div", { style: { marginTop: "12px", backgroundColor: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "8px 10px", textAlign: "left", fontSize: "10.5px", lineHeight: 1.75 } },
                  React.createElement("div", null, React.createElement("b", null, "Emp ID: "), React.createElement("span", { style: { fontFamily: "monospace", fontWeight: 700 } }, idCard.empCode)),
                  React.createElement("div", null, React.createElement("b", null, "Mobile: "), React.createElement("span", { style: { fontFamily: "monospace" } }, idCard.phone)),
                  React.createElement("div", null, React.createElement("b", null, "Blood Group: "), React.createElement("span", { style: { color: "#dc2626", fontWeight: 800 } }, idCard.bloodGroup), " \u00A0|\u00A0 ", React.createElement("b", null, "Valid: "), idCard.validTill)
                )
              ),
              React.createElement("div", { style: { backgroundColor: "#f1f5f9", borderTop: "1px solid #cbd5e1", padding: "8px 12px", fontSize: "8.5px", textAlign: "center", color: "#475569", fontWeight: 600 } }, "Office: ", company.company_phone, " • ", company.company_website)
            ),
            (idSide === "back" || idSide === "both") && React.createElement("div", { style: { width: "300px", backgroundColor: "#ffffff", color: "#0f172a", borderRadius: "14px", overflow: "hidden", border: "2px solid #0f172a", boxShadow: "0 20px 40px rgba(0,0,0,0.4)", display: "flex", flexDirection: "column", justifyContent: "space-between" } },
              React.createElement("div", { style: { backgroundColor: "#0f172a", color: "#f59e0b", padding: "10px 14px", textAlign: "center", fontSize: "10px", fontWeight: 900, letterSpacing: "1px", textTransform: "uppercase" } }, "Verification & Emergency Details"),
              React.createElement("div", { style: { padding: "16px", textAlign: "center", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" } },
                React.createElement("div", null,
                  React.createElement("img", { src: `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${empVerifyUrl}`, alt: "QR Verify", style: { width: "110px", height: "110px", margin: "0 auto", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "4px" } }),
                  React.createElement("div", { style: { fontSize: "9px", color: "#10b981", fontWeight: 800, marginTop: "4px", textTransform: "uppercase" } }, "Scan to Verify Employment")
                ),
                React.createElement("div", { style: { textAlign: "left", fontSize: "10px", lineHeight: 1.6, backgroundColor: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "8px 10px", marginTop: "10px" } },
                  React.createElement("div", null, React.createElement("b", null, "Dept / DL: "), idCard.deptOrLicense),
                  React.createElement("div", null, React.createElement("b", null, "Emergency: "), React.createElement("span", { style: { fontFamily: "monospace" } }, idCard.emergencyPhone)),
                  React.createElement("div", null, React.createElement("b", null, "Address: "), idCard.address)
                ),
                React.createElement("div", { style: { marginTop: "10px", textAlign: "right", fontSize: "9px" } },
                  company.signature_url && React.createElement("img", { src: company.signature_url, alt: "Sign", style: { height: "26px", marginLeft: "auto" } }),
                  React.createElement("div", { style: { fontWeight: 800, color: "#0f172a" } }, "Issuing Authority")
                )
              ),
              React.createElement("div", { style: { backgroundColor: "#f1f5f9", borderTop: "1px solid #cbd5e1", padding: "8px 12px", fontSize: "8px", textAlign: "center", color: "#475569" } }, "If found, please return to: ", company.company_address)
            )
          )
        )
      ),

      // Batch ID Card Print Modal
      batchModalOpen && React.createElement("div", { className: "fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4", onClick: () => setBatchModalOpen(false) },
        React.createElement("div", { className: "bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl", onClick: (e) => e.stopPropagation() },
          React.createElement("div", { className: "flex items-center justify-between border-b border-slate-800 pb-3" },
            React.createElement("div", null,
              React.createElement("h3", { className: "text-sm font-black text-white" }, "Batch Print ID Cards (A4 Sheet)"),
              React.createElement("p", { className: "text-[11px] text-slate-400" }, "Select active drivers & staff to print together on A4")
            ),
            React.createElement("button", { type: "button", onClick: () => setBatchModalOpen(false), className: "text-slate-400 hover:text-white font-bold text-sm cursor-pointer" }, "✕")
          ),
          React.createElement("div", { className: "flex items-center justify-between text-xs" },
            React.createElement("span", { className: "text-slate-300 font-semibold" }, batchSelectedIds.length, " of ", employees.length, " selected"),
            React.createElement("div", { className: "space-x-2" },
              React.createElement("button", { type: "button", onClick: () => setBatchSelectedIds(employees.map((e) => e.id)), className: "text-amber-400 font-bold cursor-pointer" }, "Select All"),
              React.createElement("button", { type: "button", onClick: () => setBatchSelectedIds([]), className: "text-slate-400 font-bold cursor-pointer" }, "Clear")
            )
          ),
          React.createElement("div", { className: "max-h-64 overflow-y-auto space-y-1.5 pr-1" },
            employees.map((emp) => {
              const chk = batchSelectedIds.includes(emp.id);
              return React.createElement("label", { key: emp.id, className: "flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer hover:border-slate-700 text-xs" },
                React.createElement("div", { className: "flex items-center gap-2.5" },
                  React.createElement("input", { type: "checkbox", checked: chk, onChange: () => setBatchSelectedIds((p) => chk ? p.filter((x) => x !== emp.id) : [...p, emp.id]) }),
                  React.createElement("span", { className: "font-bold text-white" }, emp.name)
                ),
                React.createElement("span", { className: "text-[10px] text-slate-400" }, emp.role || "Staff")
              );
            })
          ),
          React.createElement("div", { className: "flex justify-end gap-2 pt-2 border-t border-slate-800" },
            React.createElement("button", { type: "button", onClick: () => setBatchModalOpen(false), className: "px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer" }, "Cancel"),
            React.createElement("button", { type: "button", onClick: () => { printBatchIdCards(); setBatchModalOpen(false); }, className: "px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer" }, "Print Selected Sheet")
          )
        )
      ),

      // ==================== TAB 3: VISITING CARD ====================
      tab === "visiting-card" && React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-5" },
        React.createElement("div", { className: "lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs h-fit" },
          React.createElement("div", { className: "flex flex-wrap items-center justify-between border-b border-slate-800 pb-2.5 gap-2" },
            React.createElement("span", { className: "font-bold text-white uppercase tracking-wider text-[11px]" }, "Visiting Card Studio"),
            React.createElement("div", { className: "flex flex-wrap items-center gap-1.5" },
              React.createElement("button", { type: "button", onClick: downloadVcf, className: "px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer" }, ".VCF"),
              React.createElement("button", {
                type: "button",
                onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(`*${company.company_name}*\n${vcard.name} — ${vcard.title}\n📞 ${vcard.phone}\n✉️ ${vcard.email}\n🌐 ${vcard.website}\n${vcard.services}`)}`, "_blank"),
                className: "px-2 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 font-bold cursor-pointer"
              }, "WhatsApp"),
              React.createElement("button", {
                type: "button",
                disabled: exporting,
                onClick: () => exportNodeToPng("jbc-vcard-preview", `VisitingCard_${vcard.name.replace(/\s+/g, "_")}`),
                className: "px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
              }, "PNG"),
              React.createElement("button", {
                type: "button",
                onClick: () => printNode("jbc-vcard-preview", `VisitingCard_${vcard.name}`),
                className: "px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer"
              }, "Print")
            )
          ),

          React.createElement("div", { className: "flex flex-wrap items-center justify-between gap-2" },
            React.createElement("div", { className: "flex flex-wrap gap-1.5" },
              [
                ["Director", "Vinod Kumar Rathod", "Managing Director", "+91 7794072244"],
                ["Operations", "Operations Desk", "Fleet & Dispatch", "+91 7794072244"],
                ["Accounts", "Accounts & Billing", "POD & Settlements", "+91 7794072244"],
                ["Dispatch 24×7", "24×7 Highway Control", "Live Tracking & Placement", "+91 7794072244"]
              ].map(([lbl, nm, tl, ph]) =>
                React.createElement("button", {
                  key: lbl,
                  type: "button",
                  onClick: () => setVcard((v) => ({ ...v, name: nm, title: tl, phone: ph })),
                  className: "px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-slate-300 font-bold cursor-pointer"
                }, lbl)
              )
            ),
            React.createElement("div", { className: "flex bg-slate-950 p-0.5 rounded-lg border border-slate-800" },
              [["front", "Front"], ["back", "Back"], ["both", "Both"]].map(([k, l]) =>
                React.createElement("button", {
                  key: k,
                  type: "button",
                  onClick: () => setVcSide(k),
                  className: `px-2 py-1 rounded-md font-bold cursor-pointer ${vcSide === k ? "bg-amber-500 text-slate-950" : "text-slate-400"}`
                }, l)
              )
            )
          ),

          React.createElement("div", null,
            React.createElement("label", { className: lblCls }, "Card Theme"),
            React.createElement("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-1.5" },
              Object.entries(VCARD_THEMES).map(([k, t]) =>
                React.createElement("button", {
                  key: k,
                  type: "button",
                  onClick: () => setVcTheme(k),
                  className: `px-2 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${vcTheme === k ? "bg-amber-500 text-slate-950" : "bg-slate-950 border border-slate-800 text-slate-300"}`
                }, t.label)
              )
            )
          ),

          React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Full Name"), React.createElement("input", { value: vcard.name, onChange: (e) => setVcard({ ...vcard, name: e.target.value }), className: inpCls + " font-bold" })),
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Designation / Title"), React.createElement("input", { value: vcard.title, onChange: (e) => setVcard({ ...vcard, title: e.target.value }), className: inpCls }))
          ),
          React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Official Phone"), React.createElement("input", { value: vcard.phone, onChange: (e) => setVcard({ ...vcard, phone: e.target.value }), className: inpCls + " font-mono" })),
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Email"), React.createElement("input", { value: vcard.email, onChange: (e) => setVcard({ ...vcard, email: e.target.value }), className: inpCls }))
          ),
          React.createElement("div", null, React.createElement("label", { className: lblCls }, "Website"), React.createElement("input", { value: vcard.website, onChange: (e) => setVcard({ ...vcard, website: e.target.value }), className: inpCls })),
          React.createElement("div", null, React.createElement("label", { className: lblCls }, "Services Tagline"), React.createElement("input", { value: vcard.services, onChange: (e) => setVcard({ ...vcard, services: e.target.value }), className: inpCls }))
        ),

        // Visiting Card Preview
        React.createElement("div", { className: "lg:col-span-7 bg-slate-900/50 border border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-col items-center overflow-auto" },
          React.createElement(ZoomBar, null),
          React.createElement("div", { id: "jbc-vcard-preview", style: { display: "flex", flexDirection: "column", gap: "20px", alignItems: "center", transform: `scale(${zoomScale})`, transformOrigin: "top center" } },
            (vcSide === "front" || vcSide === "both") && React.createElement("div", {
              style: {
                width: "360px",
                height: "205px",
                backgroundColor: activeVcTheme.bg,
                color: activeVcTheme.text,
                borderRadius: "14px",
                border: `1.5px solid ${activeVcTheme.border}`,
                padding: "18px 20px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: "0 18px 40px rgba(0,0,0,0.45)"
              }
            },
              React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start" } },
                React.createElement("div", null,
                  React.createElement("div", { style: { fontSize: "15px", fontWeight: 900, letterSpacing: "0.5px" } }, company.company_name),
                  React.createElement("div", { style: { fontSize: "8.5px", fontWeight: 700, color: activeVcTheme.accent, letterSpacing: "1.2px", textTransform: "uppercase" } }, "Container & Linehaul Logistics")
                ),
                React.createElement("img", { src: company.logo_url || "/logo.png", alt: "Logo", style: { height: "34px", backgroundColor: "#fff", borderRadius: "6px", padding: "2px" } })
              ),
              React.createElement("div", null,
                React.createElement("div", { style: { fontSize: "16px", fontWeight: 900 } }, vcard.name),
                React.createElement("div", { style: { fontSize: "10.5px", color: activeVcTheme.sub, fontWeight: 600 } }, vcard.title)
              ),
              React.createElement("div", { style: { fontSize: "9.5px", color: activeVcTheme.sub, borderTop: `1px solid ${activeVcTheme.border}`, paddingTop: "8px", lineHeight: 1.55 } },
                React.createElement("div", null, "Ph: ", vcard.phone, "  |  Email: ", vcard.email),
                React.createElement("div", null, company.company_address, " • Web: ", vcard.website),
                React.createElement("div", { style: { color: activeVcTheme.accent, fontWeight: 700, marginTop: "2px" } }, vcard.services)
              )
            ),
            (vcSide === "back" || vcSide === "both") && React.createElement("div", {
              style: {
                width: "360px",
                height: "205px",
                backgroundColor: activeVcTheme.bg,
                color: activeVcTheme.text,
                borderRadius: "14px",
                border: `1.5px solid ${activeVcTheme.border}`,
                padding: "18px 20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px",
                boxShadow: "0 18px 40px rgba(0,0,0,0.45)"
              }
            },
              React.createElement("div", { style: { flex: 1 } },
                React.createElement("img", { src: company.logo_url || "/logo.png", alt: "Logo", style: { height: "38px", backgroundColor: "#fff", borderRadius: "6px", padding: "3px", marginBottom: "8px" } }),
                React.createElement("div", { style: { fontSize: "13px", fontWeight: 900 } }, company.company_name),
                React.createElement("div", { style: { fontSize: "8.5px", color: activeVcTheme.accent, fontWeight: 700, marginTop: "2px" } }, "GSTIN: ", company.company_gstin),
                React.createElement("div", { style: { fontSize: "8.5px", color: activeVcTheme.sub, marginTop: "6px", lineHeight: 1.4 } }, vcard.services)
              ),
              React.createElement("div", { style: { backgroundColor: "#ffffff", padding: "8px", borderRadius: "10px", textAlign: "center" } },
                React.createElement("img", { src: `https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${vcardQrData}`, alt: "vCard QR", style: { width: "92px", height: "92px", display: "block" } }),
                React.createElement("div", { style: { fontSize: "7.5px", color: "#0f172a", fontWeight: 900, marginTop: "4px", textTransform: "uppercase" } }, "Scan to Save Contact")
              )
            )
          )
        )
      ),

      // ==================== TAB 4: CHEQUE WRITER ====================
      tab === "cheque" && React.createElement("div", { className: "space-y-5" },
        React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-5" },
          React.createElement("div", { className: "lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs h-fit" },
            React.createElement("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5 gap-2" },
              React.createElement("span", { className: "font-bold text-white uppercase tracking-wider text-[11px]" }, "Cheque Writer"),
              React.createElement("div", { className: "flex items-center gap-1.5" },
                React.createElement("button", { type: "button", onClick: saveChequeToRegister, className: "px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer" }, "Save"),
                React.createElement("button", { type: "button", onClick: () => printNode("jbc-cheque-preview", `Cheque_${cheque.chequeNo || "Print"}`, "@page{size:landscape;margin:4mm;}"), className: "px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer" }, "Print Cheque")
              )
            ),

            React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
              React.createElement("div", null,
                React.createElement("label", { className: lblCls }, "Bank Format (CTS-2010)"),
                React.createElement("select", {
                  value: cheque.bankPreset,
                  onChange: (e) => {
                    const k = e.target.value;
                    const p = BANK_PRESETS[k] || BANK_PRESETS.cts;
                    const saved = calMap[k];
                    setCheque((c) => ({ ...c, bankPreset: k, bankName: p.label, offsetX: saved ? saved.x : p.x, offsetY: saved ? saved.y : p.y }));
                  },
                  className: inpCls
                },
                  Object.entries(BANK_PRESETS).map(([k, p]) => React.createElement("option", { key: k, value: k }, p.label))
                )
              ),
              React.createElement("div", null,
                React.createElement("label", { className: lblCls }, "Cheque Number"),
                React.createElement("input", { value: cheque.chequeNo, onChange: (e) => setCheque({ ...cheque, chequeNo: e.target.value }), className: inpCls + " font-mono" })
              )
            ),

            React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
              React.createElement("div", null, React.createElement("label", { className: lblCls }, "Cheque Date"), React.createElement("input", { type: "date", value: cheque.date, onChange: (e) => setCheque({ ...cheque, date: e.target.value }), className: inpCls })),
              React.createElement("div", null,
                React.createElement("label", { className: lblCls }, "Quick-Fill Payee"),
                React.createElement("select", {
                  onChange: (e) => e.target.value && setCheque((c) => ({ ...c, payee: e.target.value })),
                  className: inpCls
                },
                  React.createElement("option", { value: "" }, "-- Select Payee --"),
                  React.createElement("option", { value: "Indian Oil Corporation Ltd" }, "Indian Oil Corporation Ltd"),
                  React.createElement("option", { value: "Hindustan Petroleum Corp Ltd" }, "Hindustan Petroleum Corp Ltd"),
                  React.createElement("option", { value: "Bharat Petroleum Corp Ltd" }, "Bharat Petroleum Corp Ltd"),
                  React.createElement("option", { value: "NHAI FASTag Recharge" }, "NHAI FASTag Recharge"),
                  employees.map((em) => React.createElement("option", { key: "e-" + em.id, value: em.name }, em.name, " (Staff)")),
                  clients.map((cl) => React.createElement("option", { key: "c-" + cl.id, value: cl.company_name || cl.name }, cl.company_name || cl.name))
                )
              )
            ),

            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Payee Name"), React.createElement("input", { value: cheque.payee, onChange: (e) => setCheque({ ...cheque, payee: e.target.value }), className: inpCls + " font-bold" })),
            React.createElement("div", null, React.createElement("label", { className: lblCls }, "Amount (INR)"), React.createElement("input", { type: "number", value: cheque.amount, onChange: (e) => setCheque({ ...cheque, amount: e.target.value }), className: inpCls + " font-mono font-bold" })),

            React.createElement("div", { className: "grid grid-cols-2 gap-2.5 pt-1" },
              React.createElement("div", null,
                React.createElement("label", { className: lblCls }, "X Offset: ", cheque.offsetX, " mm"),
                React.createElement("input", { type: "range", min: -15, max: 15, value: cheque.offsetX, onChange: (e) => { const x = Number(e.target.value); setCheque({ ...cheque, offsetX: x }); updateBankCal(cheque.bankPreset, x, cheque.offsetY); }, className: "w-full accent-amber-500" })
              ),
              React.createElement("div", null,
                React.createElement("label", { className: lblCls }, "Y Offset: ", cheque.offsetY, " mm"),
                React.createElement("input", { type: "range", min: -15, max: 15, value: cheque.offsetY, onChange: (e) => { const y = Number(e.target.value); setCheque({ ...cheque, offsetY: y }); updateBankCal(cheque.bankPreset, cheque.offsetX, y); }, className: "w-full accent-amber-500" })
              )
            ),

            React.createElement("div", { className: "flex flex-col gap-2 pt-1 text-slate-300 font-bold" },
              React.createElement("label", { className: "flex items-center gap-2 cursor-pointer" },
                React.createElement("input", { type: "checkbox", checked: cheque.acPayee, onChange: (e) => setCheque({ ...cheque, acPayee: e.target.checked }) }),
                "Mark A/C PAYEE ONLY"
              ),
              React.createElement("label", { className: "flex items-center gap-2 cursor-pointer text-amber-300" },
                React.createElement("input", { type: "checkbox", checked: cheque.leafMode, onChange: (e) => setCheque({ ...cheque, leafMode: e.target.checked }) }),
                "Physical Leaf Print Mode (Text Only — No Background/Lines)"
              )
            )
          ),

          React.createElement("div", { className: "lg:col-span-8 bg-slate-900/50 border border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-col justify-center items-center overflow-auto gap-3" },
            React.createElement(ZoomBar, null),
            React.createElement("div", {
              id: "jbc-cheque-preview",
              style: {
                width: "680px",
                height: "300px",
                backgroundColor: cheque.leafMode ? "#ffffff" : "#fffbeb",
                color: "#0f172a",
                border: cheque.leafMode ? "1px dashed #cbd5e1" : "1.5px solid #94a3b8",
                padding: "22px 28px",
                position: "relative",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                transform: `translate(${cheque.offsetX}mm, ${cheque.offsetY}mm) scale(${zoomScale})`,
                transformOrigin: "center center"
              }
            },
              cheque.acPayee && React.createElement("div", { style: { position: "absolute", top: "14px", left: "16px", borderTop: "2px solid #0f172a", borderBottom: "2px solid #0f172a", padding: "2px 8px", fontSize: "9px", fontWeight: 900, transform: "rotate(-18deg)" } }, "A/C PAYEE ONLY"),
              React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                React.createElement("span", { style: { fontSize: "10px", fontWeight: 700, color: "#64748b", marginLeft: "95px", visibility: cheque.leafMode ? "hidden" : "visible" } }, cheque.bankName, " • #", cheque.chequeNo),
                React.createElement("div", { style: { fontFamily: "monospace", fontSize: "14px", fontWeight: 800, letterSpacing: "3px" } }, cheque.date.split("-").reverse().join("   "))
              ),
              React.createElement("div", null,
                React.createElement("div", { style: { borderBottom: cheque.leafMode ? "none" : "1px solid #64748b", paddingBottom: "4px", marginBottom: "14px", fontSize: "13px" } },
                  React.createElement("span", { style: { color: "#475569", marginRight: "12px", visibility: cheque.leafMode ? "hidden" : "visible" } }, "PAY:"),
                  React.createElement("b", null, cheque.payee)
                ),
                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" } },
                  React.createElement("div", { style: { flex: 1, borderBottom: cheque.leafMode ? "none" : "1px solid #64748b", paddingBottom: "4px", fontSize: "12px" } },
                    React.createElement("span", { style: { color: "#475569", marginRight: "8px", visibility: cheque.leafMode ? "hidden" : "visible" } }, "RUPEES:"),
                    React.createElement("b", null, numberToIndianWords(cheque.amount))
                  ),
                  React.createElement("div", { style: { border: cheque.leafMode ? "none" : "1.5px solid #0f172a", padding: "6px 14px", fontFamily: "monospace", fontSize: "15px", fontWeight: 900, backgroundColor: cheque.leafMode ? "transparent" : "#ffffff" } },
                    "** ", (Number(cheque.amount) || 0).toLocaleString("en-IN"), "/-"
                  )
                )
              ),
              React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: "10px", color: "#475569", visibility: cheque.leafMode ? "hidden" : "visible" } },
                React.createElement("span", null, "For ", company.company_name),
                React.createElement("span", { style: { fontWeight: 700, borderTop: "1px solid #64748b", paddingTop: "4px" } }, "Authorised Signatory")
              )
            ),
            cheque.leafMode && React.createElement("p", { className: "text-[11px] text-amber-300 font-semibold" }, "Physical Leaf Mode active — only Date, Payee, Amount Words, Amount & A/C Payee will print onto your bank cheque leaf.")
          )
        ),

        // Issued Cheque Register
        chequeRegister.length > 0 && React.createElement("div", { className: "bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3" },
          React.createElement("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2" },
            React.createElement("div", { className: "text-xs font-bold text-white uppercase tracking-wider" }, "Issued Cheque Register (", filteredCheques.length, ")"),
            React.createElement("input", {
              value: chequeSearch,
              onChange: (e) => setChequeSearch(e.target.value),
              placeholder: "Search cheque #, payee, bank, status...",
              className: "bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white w-full sm:w-64 outline-none focus:border-amber-500/60"
            })
          ),
          React.createElement("div", { className: "overflow-x-auto" },
            React.createElement("table", { className: "w-full text-xs text-left" },
              React.createElement("thead", { className: "text-[10px] uppercase text-slate-400 border-b border-slate-800" },
                React.createElement("tr", null,
                  React.createElement("th", { className: "py-2 pr-3" }, "Cheque #"),
                  React.createElement("th", { className: "py-2 pr-3" }, "Date"),
                  React.createElement("th", { className: "py-2 pr-3" }, "Bank"),
                  React.createElement("th", { className: "py-2 pr-3" }, "Payee"),
                  React.createElement("th", { className: "py-2 pr-3 text-right" }, "Amount"),
                  React.createElement("th", { className: "py-2 pr-3 text-center" }, "Status"),
                  React.createElement("th", { className: "py-2 text-right" }, "Actions")
                )
              ),
              React.createElement("tbody", { className: "divide-y divide-slate-800/60" },
                filteredCheques.map((item) => {
                  const st = item.status || "Issued";
                  const stCls = st === "Cleared" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : st === "Cancelled" || st === "Void" ? "bg-rose-500/15 text-rose-400 border-rose-500/30" : "bg-amber-500/15 text-amber-300 border-amber-500/30";
                  return React.createElement("tr", { key: item.id, className: "hover:bg-slate-800/30" },
                    React.createElement("td", { className: "py-2 pr-3 font-mono font-bold text-amber-400" }, item.chequeNo),
                    React.createElement("td", { className: "py-2 pr-3 font-mono text-slate-300" }, item.date),
                    React.createElement("td", { className: "py-2 pr-3 text-slate-300" }, item.bankName),
                    React.createElement("td", { className: "py-2 pr-3 font-semibold text-white" }, item.payee),
                    React.createElement("td", { className: "py-2 pr-3 text-right font-mono font-bold text-emerald-400" }, "₹ ", (Number(item.amount) || 0).toLocaleString("en-IN")),
                    React.createElement("td", { className: "py-2 pr-3 text-center" },
                      React.createElement("button", {
                        type: "button",
                        onClick: () => cycleChequeStatus(item.id),
                        title: "Click to cycle status",
                        className: `px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${stCls}`
                      }, st)
                    ),
                    React.createElement("td", { className: "py-2 text-right space-x-2 whitespace-nowrap" },
                      React.createElement("button", {
                        type: "button",
                        onClick: () => setCheque((c) => ({ ...c, ...item })),
                        className: "px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                      }, "Load"),
                      React.createElement("button", {
                        type: "button",
                        onClick: () => deleteChequeEntry(item.id),
                        className: "px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 font-bold cursor-pointer"
                      }, "Del")
                    )
                  );
                })
              )
            )
          )
        )
      )
    )
  );
}
