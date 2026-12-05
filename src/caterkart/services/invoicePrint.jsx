// Renders a document model (from invoice.jsx) to a print-ready HTML page and
// opens the browser print dialog, so it can be saved as a PDF or printed.
// No PDF dependency — uses the browser's own print-to-PDF.
//
// Every document this renders is a NON-TAX document: a customer order summary,
// or CaterKart's commission invoice to a partner kitchen. There is no CGST /
// SGST / IGST block and no GSTIN for the issuer, because CaterKart charges no
// tax on anything — see services/invoice.jsx for why. The document title is
// taken from the model rather than hardcoded, so nothing can accidentally print
// the words "Tax Invoice" over an untaxed amount.

const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtDate = (d) => {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); }
  catch { return "—"; }
};

export function documentHtml(m) {
  const rows = (m.lines || []).map((l) => `
    <tr>
      <td>${esc(l.name)}</td>
      <td class="c">${l.qty != null ? esc(l.qty) : ""}</td>
      <td class="r">${l.amount != null ? inr(l.amount) : "—"}</td>
    </tr>`).join("");

  const deductions = (m.deductions || []).map((d) => `
    <div class="tot neg"><span>${esc(d.name)}</span><span>−${inr(d.amount)}</span></div>`).join("");

  const s = m.supplier || {};
  const r = m.recipient || {};
  const f = m.issuer || {};
  const title = m.docTitle || "Order Summary";

  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)} ${esc(m.docNo)}</title>
  <style>
    *{box-sizing:border-box}
    body{font-family:Arial,Helvetica,sans-serif;color:#16161a;margin:0 auto;padding:28px;max-width:720px;font-size:13px;line-height:1.45}
    .head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:3px solid #ec430d;padding-bottom:12px}
    .brand{font-size:24px;font-weight:800;color:#ec430d;letter-spacing:-.5px}
    .doc{text-align:right}
    .doc h2{margin:0;font-size:16px;letter-spacing:1px;text-transform:uppercase}
    .muted{color:#6b6b76}
    .small{font-size:11.5px}
    .parties{display:flex;gap:16px;margin-top:16px}
    .party{flex:1 1 0;border:1px solid #ededf2;border-radius:10px;padding:12px}
    .party h3{margin:0 0 6px;font-size:10.5px;letter-spacing:.4px;text-transform:uppercase;color:#9a9aa5}
    .party .nm{font-weight:700}
    table{width:100%;border-collapse:collapse;margin-top:18px}
    th,td{padding:9px 8px;border-bottom:1px solid #eee;font-size:13px;vertical-align:top}
    th{text-align:left;color:#6b6b76;font-size:11px;text-transform:uppercase;background:#faf7f5}
    td.c,th.c{text-align:center}td.r,th.r{text-align:right}
    .summary{display:flex;justify-content:flex-end;margin-top:8px}
    .summary .box{width:320px;max-width:100%}
    .tot{display:flex;justify-content:space-between;padding:5px 0;font-size:13px;gap:12px}
    .tot.neg span:last-child{color:#c2350a}
    .tot.grand{font-weight:800;font-size:16px;border-top:2px solid #16161a;margin-top:6px;padding-top:8px}
    .words{margin-top:14px;padding:10px 12px;background:#fff7f2;border:1px solid #f4ddd2;border-radius:8px;font-size:12.5px}
    .note{margin-top:16px;font-size:11px;color:#6b6b76;border-top:1px dashed #ededf2;padding-top:10px;line-height:1.6}
    @media print{body{padding:0}.noprint{display:none}}
    .actions{margin:0 0 18px;text-align:right}
    .btn{background:#ec430d;color:#fff;border:none;border-radius:8px;padding:9px 16px;font-size:13px;font-weight:700;cursor:pointer}
  </style></head><body>
    <div class="actions noprint"><button class="btn" onclick="window.print()">⤓ Download / Print</button></div>

    <div class="head">
      <div>
        <div class="brand">${esc(f.brand || "CaterKart")}</div>
        <div class="muted small">${esc(f.legalName || "")}</div>
        <div class="muted small">${esc(f.address || "")}</div>
        <div class="muted small">${esc(f.website || "")} · ${esc(f.phone || "")}</div>
      </div>
      <div class="doc">
        <h2>${esc(title)}</h2>
        <div class="small"><strong>${esc(m.docNo)}</strong></div>
        <div class="small muted">Date: ${fmtDate(m.docDate)}</div>
        ${m.refNo ? `<div class="small muted">Ref: ${esc(m.refNo)}</div>` : ""}
      </div>
    </div>

    <div class="parties">
      <div class="party">
        <h3>${esc(s.label || "From")}</h3>
        <div class="nm">${esc(s.name)}</div>
        ${s.address ? `<div class="small muted">${esc(s.address)}</div>` : ""}
        ${s.gstin ? `<div class="small">GSTIN: ${esc(s.gstin)}</div>` : ""}
        ${s.fssai ? `<div class="small">FSSAI: ${esc(s.fssai)}</div>` : ""}
      </div>
      <div class="party">
        <h3>${esc(r.label || "Billed to")}</h3>
        <div class="nm">${esc(r.name)}</div>
        ${r.address ? `<div class="small muted">${esc(r.address)}${r.pincode ? " - " + esc(r.pincode) : ""}</div>` : ""}
        ${r.gstin ? `<div class="small">GSTIN: ${esc(r.gstin)}</div>` : ""}
        ${r.phone ? `<div class="small">Ph: ${esc(r.phone)}</div>` : ""}
      </div>
    </div>

    ${m.meta ? `<div class="small muted" style="margin-top:10px">${[m.meta.eventType, m.meta.period, fmtDate(m.meta.eventDate) !== "—" ? fmtDate(m.meta.eventDate) : "", m.meta.guestsText].filter(Boolean).map(esc).join(" · ")}</div>` : ""}

    <table>
      <thead><tr><th>Description</th><th class="c">Qty</th><th class="r">Amount</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="3" class="muted">No line items</td></tr>`}</tbody>
    </table>

    <div class="summary"><div class="box">
      ${m.subtotal != null ? `<div class="tot"><span>${esc(m.subtotalLabel || "Subtotal")}</span><span>${inr(m.subtotal)}</span></div>` : ""}
      ${deductions}
      <div class="tot grand"><span>${esc(m.totalLabel || "Total")}</span><span>${inr(m.total)}</span></div>
    </div></div>

    <div class="words"><strong>Amount in words:</strong> ${esc(m.amountWords)}</div>

    <div class="note">
      ${esc(m.note || "")}<br/>
      Computer-generated document — no signature required.
    </div>
  </body></html>`;
}

export function printDocument(model) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(documentHtml(model));
  w.document.close();
  w.focus();
  return true;
}
