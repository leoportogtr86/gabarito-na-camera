import { OPTIONS, SHEET } from './layout.mjs';

function drawSheet({ rect, circle, line, text }, sheet, answers = []) {
  const { corners, markerSize, orientation, bubbles, radius } = sheet;
  for (const [x, y] of corners) rect(x - markerSize / 2, y - markerSize / 2, markerSize, markerSize);
  for (const [x, y] of orientation) circle(x, y, 6, true);
  sheet.code.forEach(([x, y], i) => { if (sheet.flags[i]) circle(x, y, 5, true); });
  text('CARTÃO-RESPOSTA', 75, 108, 33, true);
  text(`Modelo A4 v${sheet.version} · ${sheet.count} questões · Alternativas A a E`, 75, 141, 17);
  text('Preencha uma bolinha por questão. Não risque as marcas dos cantos.', 75, 169, 15);
  text('Identificação (opcional):', 75, 206, 15);
  line(255, 209, 756, 209);
  for (const group of sheet.groupStarts.map(index => bubbles[index])) {
    group.forEach(([x], index) => text(OPTIONS[index], x - 5, 257, sheet.labelSize, true));
  }
  bubbles.forEach((row, i) => {
    text(String(i + 1).padStart(2, '0'), row[0][0] - sheet.numberOffset, row[0][1] + 5, sheet.labelSize, true);
    row.forEach(([x, y], j) => circle(x, y, radius, answers[i]?.includes(OPTIONS[j])));
  });
  text('Fotografe a página inteira, sem sombras e com os quatro cantos visíveis.', 75, 1076, 15);
}

export function sampleImage(answers, sheet = SHEET) {
  const canvas = document.createElement('canvas');
  canvas.width = sheet.width;
  canvas.height = sheet.height;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#161616'; c.strokeStyle = '#161616'; c.lineWidth = 2;
  drawSheet({
    rect: (...args) => c.fillRect(...args),
    circle(x, y, r, filled) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); filled ? c.fill() : c.stroke(); },
    line(x, y, xx, yy) { c.beginPath(); c.moveTo(x, y); c.lineTo(xx, yy); c.stroke(); },
    text(value, x, y, size, bold) { c.font = `${bold ? 700 : 400} ${size}px sans-serif`; c.fillText(value, x, y); }
  }, sheet, answers);
  return c.getImageData(0, 0, canvas.width, canvas.height);
}

export async function blankPdf(sheet = SHEET) {
  const { PDFDocument, StandardFonts, grayscale } = await import('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js');
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const scale = page.getWidth() / sheet.width;
  const bottom = y => page.getHeight() - y * scale;
  const black = grayscale(0);
  drawSheet({
    rect: (x, y, width, height) => page.drawRectangle({ x: x * scale, y: bottom(y + height), width: width * scale, height: height * scale, color: black }),
    circle: (x, y, r, filled) => page.drawCircle({ x: x * scale, y: bottom(y), size: r * scale, borderWidth: filled ? 0 : .95, borderColor: black, color: filled ? black : undefined }),
    line: (x, y, xx, yy) => page.drawLine({ start: { x: x * scale, y: bottom(y) }, end: { x: xx * scale, y: bottom(yy) }, thickness: 0.6, color: black }),
    text: (value, x, y, size, heavy) => page.drawText(value, { x: x * scale, y: bottom(y), size: size * scale, font: heavy ? bold : font, color: black })
  }, sheet);
  return new Blob([await pdf.save()], { type: 'application/pdf' });
}
