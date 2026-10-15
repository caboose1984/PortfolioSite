/**
 * Regenerates public/resume.pdf from the same data that powers /resume on
 * the site (src/data/resume.ts + src/data/site.ts). Keeps the PDF and the
 * live site in sync — edit resume.ts, then re-run this script.
 *
 * Usage: npx tsx scripts/generate-resume-pdf.mts
 */
import PDFDocument from "pdfkit";
import { createWriteStream } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  about,
  experience,
  earlierRoles,
  skills,
  certifications,
  education,
} from "../src/data/resume.ts";
import { site } from "../src/data/site.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(__dirname, "..", "public", "resume.pdf");

const NAVY = "#1d4ed8";
const INK = "#1f2937";
const GRAY = "#4b5563";

/** Standard PDF fonts only support WinAnsi — swap out glyphs they can't render. */
function sanitize(text: string): string {
  return text.replace(/→/g, "->").replace(/’/g, "'");
}

function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//, "");
}

const doc = new PDFDocument({
  size: "LETTER",
  margins: { top: 42, bottom: 42, left: 50, right: 50 },
  info: {
    Title: `${site.name} — Resume`,
    Author: site.name,
  },
});

doc.pipe(createWriteStream(outPath));

const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

function sectionHeading(title: string) {
  doc.moveDown(0.6);
  doc
    .fillColor(NAVY)
    .font("Helvetica-Bold")
    .fontSize(11.5)
    .text(title.toUpperCase(), { characterSpacing: 0.4 });
  const y = doc.y + 2;
  doc.moveTo(doc.page.margins.left, y).lineTo(doc.page.margins.left + pageWidth, y).strokeColor(NAVY).lineWidth(1).stroke();
  doc.moveDown(0.5);
  doc.fillColor(INK);
}

function bulletList(items: string[]) {
  doc
    .font("Helvetica")
    .fontSize(9.5)
    .fillColor(INK)
    .list(
      items.map(sanitize),
      doc.page.margins.left,
      doc.y,
      { width: pageWidth, bulletRadius: 1.8, textIndent: 10, bulletIndent: 0, lineGap: 2 }
    );
  doc.x = doc.page.margins.left;
}

/* Header */
doc
  .fillColor(NAVY)
  .font("Helvetica-Bold")
  .fontSize(22)
  .text(site.name.toUpperCase(), { align: "center", characterSpacing: 1 });

doc
  .fillColor(GRAY)
  .font("Helvetica-Oblique")
  .fontSize(11)
  .text(site.role, { align: "center" });

const contactBits = [
  site.location,
  site.email,
  site.socials.linkedin && displayUrl(site.socials.linkedin),
  site.socials.github && displayUrl(site.socials.github),
].filter(Boolean) as string[];
doc
  .fillColor(GRAY)
  .font("Helvetica")
  .fontSize(8.5)
  .text(contactBits.join("   |   "), { align: "center" });
doc.x = doc.page.margins.left;

doc.moveDown(0.3);

/* Professional Summary */
sectionHeading("Professional Summary");
doc.font("Helvetica").fontSize(9.5).fillColor(INK).text(sanitize(about.join(" ")), { width: pageWidth, align: "left" });

/* Core Competencies */
sectionHeading("Core Competencies");
const cols = 3;
const colWidth = pageWidth / cols;
let rowTop = doc.y;

for (let i = 0; i < skills.length; i += cols) {
  const row = skills.slice(i, i + cols);
  let rowBottom = rowTop;
  row.forEach((group, col) => {
    const x = doc.page.margins.left + col * colWidth;
    doc.font("Helvetica-Bold").fontSize(9).fillColor(NAVY).text(group.group, x, rowTop, { width: colWidth - 10 });
    doc.font("Helvetica").fontSize(8.5).fillColor(INK).text(group.items.join("\n"), x, doc.y, { width: colWidth - 10 });
    rowBottom = Math.max(rowBottom, doc.y);
  });
  rowTop = rowBottom + 8;
}
doc.x = doc.page.margins.left;
doc.y = rowTop;

/* Professional Experience */
sectionHeading("Professional Experience");
experience.forEach((job, i) => {
  if (i > 0) doc.moveDown(0.35);
  doc.font("Helvetica-Bold").fontSize(10.5).fillColor(INK).text(`${job.role}  |  ${job.company}`, { continued: true });
  doc
    .font("Helvetica-Oblique")
    .fontSize(9.5)
    .fillColor(GRAY)
    .text(`   ${job.start} – ${job.end}${job.location ? ` · ${job.location}` : ""}`, { align: "left" });
  doc.moveDown(0.15);
  bulletList(job.highlights);
});

/* Earlier Experience */
if (earlierRoles.length) {
  sectionHeading("Earlier Experience");
  earlierRoles.forEach((r) => {
    doc.font("Helvetica-Bold").fontSize(9.5).fillColor(INK).text(`${r.role} — ${r.company}`, { continued: true });
    doc.font("Helvetica-Oblique").fontSize(9.5).fillColor(GRAY).text(`   ${r.period}`);
  });
}

/* Certifications */
if (certifications.length) {
  sectionHeading("Certifications");
  doc.font("Helvetica").fontSize(9.5).fillColor(INK).text(certifications.join("  •  "));
}

/* Education */
if (education.length) {
  sectionHeading("Education");
  education.forEach((e) => {
    const detail = e.detail ? `  —  ${e.detail}` : "";
    doc.font("Helvetica").fontSize(9.5).fillColor(INK).text(`${e.credential} — ${e.school}  |  ${e.year}${detail}`);
  });
}

doc.end();

console.log(`Wrote ${outPath}`);
