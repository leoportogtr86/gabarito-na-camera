import { makeSheet, isQuestionCount, exampleFor } from './layout.mjs';
import { csv, grade, interpret } from './grade.mjs';
import { blankPdf, sampleImage } from './sheet.mjs';
import { readPhoto, Scanner } from './scanner.mjs';
import { $, buildKey, buildReview, download, drawPreview, showStatus } from './view.mjs';

let sheet = makeSheet(), key = [], keyInputs = [];
let readings = [], answers = [], labels = [], aligned = null, generation = 0;
const scanner = new Scanner();
function loadKey(count) {
  key = Array(count).fill('');
  keyInputs = buildKey(count, (i, value) => { key[i] = value; refresh(); });
}
loadKey(sheet.count);

$('setup').onsubmit = event => {
  event.preventDefault();
  const count = $('count').valueAsNumber;
  if (!isQuestionCount(count) || count === sheet.count) return;
  resetReview();
  sheet = makeSheet(count);
  loadKey(count);
  $('active-count').textContent = `Modelo ativo: ${count} questões`;
  showStatus('Use o cartão A4 com a mesma quantidade de questões.');
};

function exampleKey() {
  exampleFor(sheet.count).key.forEach((letter, i) => { keyInputs[i].value = letter; key[i] = letter; });
  refresh();
}

function refresh() {
  if (!aligned) return;
  const result = grade(key, answers);
  $('correct').textContent = result.missing ? '—' : result.hits;
  $('pending').textContent = result.pending;
  $('grade').textContent = result.grade === null ? '—' : result.grade.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + ' / 10';
  $('guidance').textContent = result.pending ? 'Revise as questões destacadas antes de calcular a nota.' :
    result.missing ? 'Complete o gabarito oficial para calcular a nota.' :
    'Nota calculada. Confira as marcações antes de exportar.';
  $('export').disabled = result.grade === null;
  labels.forEach((label, i) => label.classList.toggle('attention', !answers[i] && key[i] !== '*'));
  drawPreview(aligned, readings, answers, sheet);
}

function resetReview() {
  generation++;
  scanner.stop();
  aligned = null; readings = []; answers = []; labels = [];
  $('review').hidden = true;
  $('export').disabled = true;
  $('answers').replaceChildren();
  $('preview').width = 0;
  $('preview').height = 0;
  for (const id of ['correct', 'pending', 'grade']) $(id).textContent = '—';
}

async function scan(getImage) {
  resetReview();
  const run = generation;
  const model = sheet;
  showStatus('Lendo cartão… Na primeira vez, o leitor pode levar alguns segundos.');
  try {
    const image = await getImage();
    if (run !== generation) return;
    const result = await scanner.scan(image, model);
    if (run !== generation) return;
    aligned = result.image;
    readings = result.fills.map(interpret);
    answers = readings.map(reading => reading.answer);
    labels = buildReview(readings, (i, answer) => { answers[i] = answer; refresh(); });
    $('review').hidden = false;
    showStatus('Cartão lido. Confira o resultado na etapa 3.');
    refresh();
  } catch (error) {
    if (run === generation) showStatus(error.message || 'Não consegui ler o cartão.', true);
  }
}

for (const [button, input] of [['upload', 'file'], ['take', 'camera']]) {
  $(button).onclick = () => $(input).click();
  $(input).onchange = event => {
    const { files } = event.target;
    if (files[0]) { const file = files[0]; void scan(() => readPhoto(file)); }
    event.target.value = '';
  };
}
const drop = $('drop');
drop.ondragover = event => { event.preventDefault(); drop.classList.add('active'); };
drop.ondragleave = () => drop.classList.remove('active');
drop.ondrop = event => {
  event.preventDefault(); drop.classList.remove('active');
  const file = event.dataTransfer.files[0];
  if (file) void scan(() => readPhoto(file));
};
$('key-example').onclick = exampleKey;
$('example').onclick = () => {
  if (key.every(value => !value)) exampleKey();
  const model = sheet;
  void scan(() => sampleImage(exampleFor(model.count).answers, model));
};
$('print').onclick = async () => {
  $('print').disabled = true;
  const model = sheet;
  try { download(await blankPdf(model), `cartao-resposta-${model.count}-questoes-a4.pdf`); }
  catch { showStatus('Não consegui gerar o PDF. Confira a conexão e tente de novo.', true); }
  finally { $('print').disabled = false; }
};
$('export').onclick = () => download(new Blob([csv(key, answers)], { type: 'text/csv;charset=utf-8' }), 'correcao-cartao.csv');
$('clear').onclick = () => { resetReview(); showStatus('Foto removida. O gabarito oficial continua nesta sessão.'); };
