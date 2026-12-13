// Draws a golden quote as HTML (invoice, handwritten note) or plain text (WhatsApp chat). Every number printed comes from
// the source's truth, so the document and the expected reading cannot disagree. Words come from layout.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import layout from "./layout.json";
import type { DrawnSource, TruthItem } from "./golden";

const naira = (n: number) => n.toLocaleString("en-NG", { maximumFractionDigits: 2 });

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function fontFace(root: string, family: string, file: string): string {
  const data = readFileSync(join(root, "node_modules", "@fontsource", file)).toString("base64");
  return `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${data}) format('woff2');}`;
}

function invoiceRow(item: TruthItem, included: string): string {
  const L = layout.invoice;
  const money = (n: number | null) => (n === null ? included : naira(n));
  const warranty = item.warranty_years === null ? "" : `${item.warranty_years} ${L.years}`;
  return `<tr><td>${esc(item.description)}</td><td class="n">${item.quantity ?? ""}</td><td class="n">${money(item.unit_price)}</td><td class="n">${money(item.line_total)}</td><td class="n">${warranty}</td></tr>`;
}

function invoiceTable(items: TruthItem[], included: string): string {
  const C = layout.invoice.columns;
  const head = `<tr><th>${C.description}</th><th class="n">${C.quantity}</th><th class="n">${C.unitPrice}</th><th class="n">${C.lineTotal}</th><th class="n">${C.warranty}</th></tr>`;
  return `<table><thead>${head}</thead><tbody>${items.map((i) => invoiceRow(i, included)).join("")}</tbody></table>`;
}

export function invoiceHtml(root: string, src: DrawnSource): string {
  if (src.render.template !== "invoice") throw new Error("not an invoice");
  const L = layout.invoice;
  const accent = src.render.accent ?? "#20304a";
  const items = src.truth.items;
  const cut = src.render.breakBefore ?? items.length;
  const included = src.includedWord ?? "";
  const pages = [items.slice(0, cut), items.slice(cut)].filter((p) => p.length > 0);
  const totals = [
    src.vat ? `<tr><td>${L.subtotal}</td><td class="n">₦${naira(src.vat.subtotal)}</td></tr>` : "",
    src.vat ? `<tr><td>${L.vat} ${src.vat.rate * 100}%</td><td class="n">₦${naira(src.vat.amount)}</td></tr>` : "",
    `<tr class="grand"><td>${L.total}</td><td class="n">₦${naira(src.truth.quote_total ?? 0)}</td></tr>`,
  ].join("");
  const terms = (src.terms ?? []).map((t) => `<li>${esc(t)}</li>`).join("");
  const body = pages
    .map((rows, i) => {
      const last = i === pages.length - 1;
      return `<section class="page">
        ${i === 0 ? `<header><div><h1>${esc(src.installer.name)}</h1><p>${esc(src.installer.address)}<br>${esc(src.installer.phone)}</p></div>
        <div class="meta"><h2>${L.heading}</h2><p>${L.refLabel}: ${esc(src.ref)}<br>${L.dateLabel}: ${src.date}</p></div></header>
        <p class="to">${L.toLabel}: ${esc(src.customer)}</p>` : ""}
        ${invoiceTable(rows, included)}
        ${last ? `<table class="totals">${totals}</table>${terms ? `<ul class="terms">${terms}</ul>` : ""}<p class="thanks">${L.thanks}</p>` : `<p class="cont">${L.continued}</p>`}
        ${pages.length > 1 ? `<p class="pg">${L.page} ${i + 1} / ${pages.length}</p>` : ""}
      </section>`;
    })
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${fontFace(root, "Body", "atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2")}
    ${fontFace(root, "Body", "atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2").replace("}", "font-weight:700;}")}
    body{margin:0;font-family:'Body',sans-serif;color:#1d1d1d;background:#fff;font-size:15px}
    .page{padding:40px 44px;break-after:page;position:relative;min-height:1000px;box-sizing:border-box}
    .page:last-child{break-after:auto}
    header{display:flex;justify-content:space-between;border-bottom:4px solid ${accent};padding-bottom:14px}
    h1{margin:0;color:${accent};font-size:26px} h2{margin:0;font-size:22px;letter-spacing:.04em}
    .meta{text-align:right} p{margin:6px 0} .to{margin:18px 0}
    table{width:100%;border-collapse:collapse;margin-top:8px}
    th{background:${accent};color:#fff;text-align:left;padding:8px;font-size:13px}
    td{border-bottom:1px solid #d8d8d8;padding:9px 8px;vertical-align:top} .n{text-align:right;white-space:nowrap}
    .totals{width:46%;margin-left:auto;margin-top:16px} .totals td{border:0;padding:5px 8px}
    .grand td{border-top:2px solid ${accent};font-weight:700;font-size:18px}
    .terms{font-size:13px;color:#444;margin-top:28px} .thanks{margin-top:24px;color:#444}
    .cont,.pg{font-size:12px;color:#666} .pg{position:absolute;bottom:24px;right:44px}
  </style></head><body>${body}</body></html>`;
}

export function handwrittenHtml(root: string, src: DrawnSource): string {
  const L = layout.handwritten;
  const lines = src.truth.items.map((i) => {
    const price = i.unit_price === null ? "" : `${naira(i.unit_price)}`;
    const line = i.line_total === null || i.quantity === 1 ? "" : ` = ${naira(i.line_total)}`;
    return `<p>${i.quantity} × ${esc(i.description)} @ ${price}${line}</p>`;
  });
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${fontFace(root, "Hand", "caveat/files/caveat-latin-400-normal.woff2")}
    body{margin:0;background:#fbf8ef}
    .sheet{padding:36px 48px 60px 84px;font-family:'Hand',cursive;font-size:30px;color:#1b2a6b;line-height:44px;
      background-image:linear-gradient(#a9c4e6 1px,transparent 1px);background-size:100% 44px;background-position:0 30px;
      border-left:2px solid #e3a3a3;margin-left:60px;min-height:820px}
    p{margin:0} h1{font-size:40px;margin:0 0 0;font-weight:400} .tot{margin-top:44px;text-decoration:underline}
  </style></head><body><div class="sheet">
    <h1>${esc(src.installer.name)} — ${L.heading}</h1><p>${src.date} · ${esc(src.installer.phone)}</p>
    ${lines.join("")}
    <p class="tot">${L.total}: ₦${naira(src.truth.quote_total ?? 0)}</p>
  </div></body></html>`;
}

/** WhatsApp "export chat" style text: each message on a line with its time and sender. */
export function whatsappText(src: DrawnSource): string {
  const [y, m, d] = src.date.split("-");
  return (src.chat ?? [])
    .map((msg, i) => `[${d}/${m}/${y}, 10:${String(14 + i).padStart(2, "0")}] ${src.installer.name}: ${msg}`)
    .join("\n");
}
