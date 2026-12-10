import { OPTIONS } from './layout.mjs';

export const $ = id => document.getElementById(id);
const option = (value, text) => new Option(text, value);

export function buildKey(count, onChange) {
  $('key').replaceChildren();
  return Array.from({ length: count }, (_, i) => {
    const label = document.createElement('label');
    label.append(String(i + 1) + '.');
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Gabarito da questão ' + (i + 1));
    select.append(option('', '—'), ...OPTIONS.map(letter => option(letter, letter)), option('*', 'Anulada'));
    select.onchange = () => onChange(i, select.value);
    label.append(select);
    $('key').append(label);
    return select;
  });
}

const readingName = { uncertain: 'Marca fraca', multiple: 'Marca dupla', blank: 'Em branco', marked: 'Lida' };
export function buildReview(readings, onChange) {
  $('answers').replaceChildren();
  return readings.map((reading, i) => {
    const label = document.createElement('label');
    const number = document.createElement('span'); number.textContent = String(i + 1).padStart(2, '0');
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Resposta lida da questão ' + (i + 1));
    const choices = OPTIONS.map(letter => option(letter, letter));
    select.append(option('', readingName[reading.state] + ': revisar'), option('-', 'Em branco'), ...choices);
    select.value = reading.answer;
    select.onchange = () => onChange(i, select.value);
    label.append(number, select);
    $('answers').append(label);
    return label;
  });
}

export function drawPreview(image, readings, answers, sheet) {
  const canvas = $('preview');
  canvas.width = sheet.width;
  canvas.height = sheet.height;
  const ctx = canvas.getContext('2d');
  ctx.putImageData(image, 0, 0);
  ctx.lineWidth = sheet.radius > 12 ? 4 : 2.5;
  sheet.bubbles.forEach((row, i) => {
    const values = answers[i] ? [answers[i]] : readings[i].candidates;
    ctx.strokeStyle = answers[i] ? '#3e32bb' : '#dc6a08';
    row.forEach(([x, y], j) => {
      if (!values.includes(OPTIONS[j])) return;
      ctx.beginPath(); ctx.arc(x, y, sheet.radius + (sheet.radius > 12 ? 6 : 3), 0, Math.PI * 2); ctx.stroke();
    });
  });
}

export function showStatus(text, error = false) {
  $('status').textContent = text;
  $('status').dataset.error = error;
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
