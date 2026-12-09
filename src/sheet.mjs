import { OPTIONS, SHEET } from './layout.mjs';

function drawSheet({ rect, circle, line, text }, answers = []) {
  const { corners, markerSize, orientation, bubbles, radius } = SHEET;
  for (const [x, y] of corners) rect(x - markerSize / 2, y - markerSize / 2, markerSize, markerSize);
  for (const [x, y] of orientation) circle(x, y, 6, true);
  text('CARTÃO-RESPOSTA', 75, 108, 33, true);
  text('Modelo A4 v1 · 20 questões · Alternativas A a E', 75, 141, 17);
  text('Preencha uma bolinha por questão. Não risque as marcas dos cantos.', 75, 169, 15);
  text('Identificação (opcional):', 75, 206, 15);
  line(255, 209, 756, 209);
  for (const group of [bubbles[0], bubbles[10]]) {
    group.forEach(([x], index) => text(OPTIONS[index], x - 6, 257, 17, true));
  }
  bubbles.forEach((row, i) => {
    text(String(i + 1).padStart(2, '0'), row[0][0] - 64, row[0][1] + 6, 17, true);
    row.forEach(([x, y], j) => circle(x, y, radius, answers[i]?.includes(OPTIONS[j])));
  });
  text('Fotografe a página inteira, sem sombras e com os quatro cantos visíveis.', 75, 1076, 15);
}

export function sampleImage(answers) {
  const canvas = document.createElement('canvas');
  canvas.width = SHEET.width;
  canvas.height = SHEET.height;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#161616'; c.strokeStyle = '#161616'; c.lineWidth = 2;
  drawSheet({
    rect: (...args) => c.fillRect(...args),
    circle(x, y, r, filled) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); filled ? c.fill() : c.stroke(); },
    line(x, y, xx, yy) { c.beginPath(); c.moveTo(x, y); c.lineTo(xx, yy); c.stroke(); },
    text(value, x, y, size, bold) { c.font = `${bold ? 700 : 400} ${size}px sans-serif`; c.fillText(value, x, y); }
  }, answers);
  return c.getImageData(0, 0, canvas.width, canvas.height);
}

export async function blankPdf() {
  const { PDFDocument, StandardFonts, grayscale } = await import('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js');
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const scale = page.getWidth() / SHEET.width;
  const bottom = y => page.getHeight() - y * scale;
  const black = grayscale(0);
  drawSheet({
    rect: (x, y, width, height) => page.drawRectangle({ x: x * scale, y: bottom(y + height), width: width * scale, height: height * scale, color: black }),
    circle: (x, y, r) => page.drawCircle({ x: x * scale, y: bottom(y), size: r * scale, borderWidth: 1.05, borderColor: black }),
    line: (x, y, xx, yy) => page.drawLine({ start: { x: x * scale, y: bottom(y) }, end: { x: xx * scale, y: bottom(yy) }, thickness: 0.6, color: black }),
    text: (value, x, y, size, heavy) => page.drawText(value, { x: x * scale, y: bottom(y), size: size * scale, font: heavy ? bold : font, color: black })
  });
  return new Blob([await pdf.save()], { type: 'application/pdf' });
}
