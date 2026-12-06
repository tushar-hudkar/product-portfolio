/**
 * Sample report PDF (2026-12-06). "Download PDF" saves a real one-page file with the same content as the Report preview,
 * marked as a sample made for the prototype (a light diagonal "SAMPLE" behind the page and a footer line), so a tester
 * who clicks gets the file the button promises, and nobody mistakes the figures for real sales data.
 * Built by hand (a minimal PDF with the standard Helvetica fonts) so the prototype needs no PDF library.
 */

export type ReportPdf = {
  overline: string;
  title: string;
  caption: string;
  metrics: { label: string; value: string }[];
  contents: string[];
  highlights?: string;
  sources: string;
};

const W = 595; // A4 in points
const H = 842;
const M = 48;

/** Text in a PDF string, in WinAnsi: brackets and backslashes escaped, typographic marks as their WinAnsi bytes. */
function pdfText(s: string): string {
  const map: Record<string, string> = { "·": "\\267", "–": "\\226", "—": "\\227", "‘": "\\221", "’": "\\222", "“": "\\223", "”": "\\224", "•": "\\225", "›": "\\233", "×": "\\327", "−": "-", "₹": "Rs " };
  let out = "";
  for (const ch of s) {
    if (ch === "(" || ch === ")" || ch === "\\") out += "\\" + ch;
    else if (map[ch] !== undefined) out += map[ch];
    else if (ch.charCodeAt(0) < 128) out += ch;
    else out += "?";
  }
  return out;
}

/** Wraps by an average Helvetica glyph width (about half the size), close enough for short report lines. */
function wrap(s: string, size: number, width: number): string[] {
  const max = Math.floor(width / (size * 0.5));
  const lines: string[] = [];
  let line = "";
  for (const word of s.split(/\s+/)) {
    if ((line + " " + word).trim().length > max && line) {
      lines.push(line);
      line = word;
    } else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

export function buildReportPdf(r: ReportPdf): Blob {
  const ops: string[] = [];
  const text = (s: string, x: number, y: number, size: number, bold = false, grey = 0.1) =>
    ops.push(`BT ${grey} g /${bold ? "F2" : "F1"} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${pdfText(s)}) Tj ET`);
  const rule = (y: number) => ops.push(`0.85 G 0.75 w ${M} ${y} m ${W - M} ${y} l S`);

  // Watermark first, so everything else sits on top of it
  ops.push(`BT 0.93 g /F2 120 Tf 0.7071 0.7071 -0.7071 0.7071 150 250 Tm (SAMPLE) Tj ET`);

  let y = H - 64;
  text(r.overline, M, y, 10, false, 0.35);
  y -= 28;
  text(r.title, M, y, 22, true);
  y -= 20;
  text(r.caption, M, y, 10, false, 0.35);
  y -= 22;
  rule(y);

  y -= 30;
  const col = (W - 2 * M) / r.metrics.length;
  r.metrics.forEach((m, i) => {
    text(m.label, M + i * col, y, 9, false, 0.35);
    text(m.value, M + i * col, y - 20, 16, true);
  });
  y -= 60;

  text("Contents", M, y, 11, true);
  y -= 20;
  r.contents.forEach((c, i) => {
    text(`${i + 1}.  ${c}`, M + 4, y, 11);
    y -= 18;
  });

  if (r.highlights) {
    y -= 10;
    text("Highlights", M, y, 11, true);
    y -= 18;
    for (const l of wrap(r.highlights, 10, W - 2 * M)) {
      text(l, M, y, 10, false, 0.25);
      y -= 14;
    }
  }

  y -= 12;
  rule(y);
  y -= 18;
  for (const l of wrap(r.sources, 9, W - 2 * M)) {
    text(l, M, y, 9, false, 0.35);
    y -= 13;
  }

  rule(64);
  text("Sample report made for the Dresma Marketplace Listing prototype. Figures are illustrative, not real sales data.", M, 46, 8, false, 0.4);
  text("Page 1 of 1", W - M - 42, 46, 8, false, 0.4);

  const stream = ops.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    `<< /Title (${pdfText(`${r.title} - sample report`)}) /Producer (Dresma prototype) >>`,
  ];
  // Everything above is ASCII (octal escapes for the rest), so string length equals byte length for the offsets
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${objects.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([pdf], { type: "application/pdf" });
}

/** Saves the blob as a file through a temporary link. */
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
