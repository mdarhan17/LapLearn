// Creates the three PDF files: certificate, offer letter and payment receipt.
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { brand } from '../config/brand.js';
import { env } from '../config/env.js';
import { money, niceDate } from './helpers.js';

const INK = '#1b1147';
const SOFT = '#6b6590';
const { primary, accent } = brand.colors;

// Sends the PDF straight to the browser.
function startPdf(res, fileName, options) {
  const doc = new PDFDocument({ size: 'A4', margin: 56, ...options });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  doc.pipe(res);
  return doc;
}

// Draws the logo from brand.config.json.
function drawLogo(doc, x, y, size) {
  doc.save().translate(x, y).scale(size / 64);
  brand.logo.paths.forEach((lane) => doc.path(lane.d).lineWidth(lane.width).lineCap('round').lineJoin('round').stroke(lane.color));
  const { cx, cy, r, color } = brand.logo.runner;
  doc.circle(cx, cy, r).fill(color);
  doc.restore();
}

function letterHead(doc) {
  drawLogo(doc, 52, 44, 46);
  doc.font('Helvetica-Bold').fontSize(20).fillColor(INK).text(brand.name, 108, 50);
  doc.font('Helvetica').fontSize(9.5).fillColor(SOFT).text(brand.tagline, 108, 74);
  doc.moveTo(56, 104).lineTo(539, 104).lineWidth(2).stroke(primary);
  doc.moveTo(56, 108).lineTo(539, 108).lineWidth(1).stroke(accent);
}

export async function certificatePdf(res, certificate) {
  const doc = startPdf(res, `${certificate.certificateId}.pdf`, { layout: 'landscape', margin: 0 });
  const W = doc.page.width;
  const H = doc.page.height;

  // Border made of track lanes
  [primary, '#8b5cf6', '#ec4899', accent].forEach((color, i) => {
    const gap = 18 + i * 6;
    doc.roundedRect(gap, gap, W - gap * 2, H - gap * 2, 44 - i * 5).lineWidth(3).stroke(color);
  });

  drawLogo(doc, W / 2 - 24, 62, 48);
  doc.font('Helvetica-Bold').fontSize(17).fillColor(INK).text(brand.name, 0, 116, { width: W, align: 'center' });

  const heading = certificate.type === 'course' ? 'Certificate of Completion' : 'Internship Certificate';
  doc.font('Times-Bold').fontSize(35).fillColor(primary).text(heading, 0, 150, { width: W, align: 'center' });
  doc.font('Helvetica').fontSize(13).fillColor(SOFT).text('This certificate is presented to', 0, 206, { width: W, align: 'center' });

  // Long names get a smaller size so they always fit on one line.
  doc.font('Times-BoldItalic').fillColor(INK);
  let size = 38;
  while (size > 16 && doc.fontSize(size).widthOfString(certificate.studentName) > W - 220) size -= 1;
  doc.fontSize(size).text(certificate.studentName, 0, 232, { width: W, align: 'center', lineBreak: false });
  doc.moveTo(W / 2 - 170, 280).lineTo(W / 2 + 170, 280).lineWidth(1.5).stroke(accent);

  const line = certificate.type === 'course' ? 'for successfully completing every lap of the course' : 'for successfully completing the internship as';
  doc.font('Helvetica').fontSize(13).fillColor(SOFT).text(line, 0, 296, { width: W, align: 'center' });
  doc.font('Helvetica-Bold').fontSize(21).fillColor(INK).text(certificate.title, 100, 320, { width: W - 200, align: 'center' });

  // Bottom row: date, QR code, certificate number
  const link = `${env.clientUrl}/verify/${certificate.certificateId}`;
  const qr = await QRCode.toBuffer(link, { margin: 1, width: 300, color: { dark: INK } });
  doc.image(qr, W / 2 - 44, 402, { width: 88 });
  doc.font('Helvetica').fontSize(8.5).fillColor(SOFT).text('Scan to verify', 0, 493, { width: W, align: 'center' });
  doc.link(W / 2 - 44, 402, 88, 88, link);

  const column = (x, value, label) => {
    doc.font('Helvetica-Bold').fontSize(13).fillColor(INK).text(value, x, 446, { width: 220, align: 'center' });
    doc.moveTo(x + 20, 466).lineTo(x + 200, 466).lineWidth(0.8).stroke(SOFT);
    doc.font('Helvetica').fontSize(9.5).fillColor(SOFT).text(label, x, 472, { width: 220, align: 'center' });
  };
  column(90, niceDate(certificate.issuedAt), 'Date of issue');
  column(W - 310, certificate.certificateId, 'Certificate ID');
  doc.end();
}

export function offerLetterPdf(res, { application, student, internship, mentor }) {
  const doc = startPdf(res, `offer-letter-${application.offerNumber}.pdf`);
  letterHead(doc);
  const selected = application.history.find((item) => item.status === 'Selected');
  const start = application.startDate || selected?.at || new Date();
  const end = new Date(new Date(start).getTime() + internship.durationWeeks * 7 * 24 * 60 * 60 * 1000);

  doc.font('Helvetica').fontSize(10.5).fillColor(SOFT);
  doc.text(`Ref: ${application.offerNumber}`, 56, 128);
  doc.text(`Date: ${niceDate(selected?.at || new Date())}`, 56, 128, { align: 'right' });

  doc.moveDown(2).font('Helvetica-Bold').fontSize(17).fillColor(primary).text('Internship offer letter', 56);
  doc.moveDown(1).font('Helvetica').fontSize(11.5).fillColor(INK);
  doc.text(`Dear ${student.name},`, { lineGap: 4 }).moveDown(0.6);
  doc.text(`We are happy to offer you the position of ${internship.title} intern in the ${internship.domain} domain at ${brand.name}.`, { lineGap: 4 });
  doc.moveDown(1);

  const pay = { stipend: `${money(internship.amount)} per month (stipend)`, fee: `${money(internship.amount)} program fee, paid by the intern`, unpaid: 'Unpaid' }[internship.payType];
  const rows = [
    ['Role', internship.title],
    ['Mentor', mentor.name],
    ['Mode', internship.mode[0].toUpperCase() + internship.mode.slice(1) + (internship.location ? `, ${internship.location}` : '')],
    ['Duration', `${internship.durationWeeks} weeks`],
    ['Start date', niceDate(start)],
    ['End date', niceDate(end)],
    ['Payment', pay],
  ];
  rows.forEach(([label, value]) => {
    const y = doc.y;
    doc.font('Helvetica-Bold').fillColor(SOFT).text(label, 72, y, { width: 110 });
    doc.font('Helvetica').fillColor(INK).text(value, 190, y, { width: 340 });
    doc.moveDown(0.55);
  });

  doc.moveDown(0.8).text('During the internship you will complete the tasks given by your mentor, add regular work logs and submit a final report. A certificate is given after the mentor completes your evaluation.', 56, doc.y, { width: 483, lineGap: 4 });
  doc.moveDown(0.8).text('We look forward to running this lap with you.', { lineGap: 4 });
  doc.moveDown(2).font('Helvetica-Bold').text(mentor.name);
  doc.font('Helvetica').fillColor(SOFT).text(`Internship mentor, ${brand.name}`);
  doc.fontSize(9).text('This letter was created by the LapLearn system and does not need a signature.', 56, 760, { width: 483, align: 'center' });
  doc.end();
}

export function receiptPdf(res, { payment, entry, student }) {
  const doc = startPdf(res, `${entry.receiptNo}.pdf`);
  letterHead(doc);
  doc.font('Helvetica-Bold').fontSize(19).fillColor(primary).text('Payment receipt', 56, 130);
  doc.font('Helvetica').fontSize(10.5).fillColor(SOFT).text(`Receipt no: ${entry.receiptNo}`, 56, 158);
  doc.text(`Date: ${niceDate(entry.date)}`, 56, 158, { align: 'right' });

  // Balance at the moment of this receipt, not the balance of today.
  const index = payment.entries.findIndex((item) => item.receiptNo === entry.receiptNo);
  const paidSoFar = payment.entries.slice(0, index + 1).reduce((sum, item) => sum + item.amount, 0);

  const rows = [
    ['Received from', student.name],
    ['Email', student.email],
    ['For', `${payment.title} (${payment.itemType})`],
    ['Method', entry.method + (entry.reference ? `, ref ${entry.reference}` : '')],
    ['Total fee', money(payment.amount)],
    ['Paid so far', money(paidSoFar)],
    ['Balance', money(payment.amount - paidSoFar)],
  ];
  doc.y = 194;
  rows.forEach(([label, value]) => {
    const y = doc.y;
    doc.font('Helvetica').fontSize(11.5).fillColor(SOFT).text(label, 56, y, { width: 130 });
    doc.font('Helvetica-Bold').fillColor(INK).text(value, 196, y, { width: 340 });
    doc.moveTo(56, doc.y + 6).lineTo(539, doc.y + 6).lineWidth(0.5).stroke('#dcd8f3');
    doc.y += 15;
  });
  const boxY = doc.y + 14;
  doc.roundedRect(56, boxY, 483, 62, 16).fill(primary);
  doc.font('Helvetica').fontSize(12).fillColor('#ffffff').text('Amount received', 78, boxY + 24);
  doc.font('Helvetica-Bold').fontSize(22).text(money(entry.amount), 56, boxY + 20, { width: 461, align: 'right' });
  doc.font('Helvetica').fontSize(9).fillColor(SOFT).text('Computer generated receipt. No signature is needed.', 56, 760, { width: 483, align: 'center' });
  doc.end();
}
