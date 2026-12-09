import { COUNT, EXAMPLE_ANSWERS, EXAMPLE_KEY } from './layout.mjs';
import { csv, grade, interpret } from './grade.mjs';
import { blankPdf, sampleImage } from './sheet.mjs';
import { readPhoto, Scanner } from './scanner.mjs';
import { $, buildKey, buildReview, download, drawPreview, showStatus } from './view.mjs';

const key = Array(COUNT).fill('');
let readings = [], answers = [], labels = [], aligned = null, generation = 0;
const scanner = new Scanner();
const keyInputs = buildKey((i, value) => { key[i] = value; refresh(); });

function exampleKey() {
  EXAMPLE_KEY.forEach((letter, i) => { keyInputs[i].value = letter; key[i] = letter; });
  refresh();
}

function refresh() {
  if (!aligned) return;
  const result = grade(key, answers);
  $('correct').textContent = result.missing ? '—' : result.hits;
  $('pending').textContent = result.pending;
  $('grade').textContent = result.grade === null ? '—' : result.grade.toLocaleString('pt-BR', { minimumFractionDigits: 1 }) + ' / 10';
  $('guidance').textContent = result.pending ? 'Revise as questões destacadas antes de calcular a nota.' :
    result.missing ? 'Complete o gabarito oficial para calcular a nota.' :
    'Nota calculada. Confira as marcações antes de exportar.';
  $('export').disabled = result.grade === null;
  labels.forEach((label, i) => label.classList.toggle('attention', !answers[i] && key[i] !== '*'));
  drawPreview(aligned, readings, answers);
}

function resetReview() {
  generation++;
  scanner.stop();
  aligned = null; readings = []; answers = []; labels = [];
  $('review').hidden = true;
  $('answers').replaceChildren();
  $('preview').width = 0;
  $('preview').height = 0;
  for (const id of ['correct', 'pending', 'grade']) $(id).textContent = '—';
}

async function scan(getImage) {
  resetReview();
  const run = generation;
  showStatus('Lendo cartão… Na primeira vez, o leitor pode levar alguns segundos.');
  try {
    const image = await getImage();
    if (run !== generation) return;
    const result = await scanner.scan(image);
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
  void scan(() => sampleImage(EXAMPLE_ANSWERS));
};
$('print').onclick = async () => {
  $('print').disabled = true;
  try { download(await blankPdf(), 'cartao-resposta-a4-v1.pdf'); }
  catch { showStatus('Não consegui gerar o PDF. Confira a conexão e tente de novo.', true); }
  finally { $('print').disabled = false; }
};
$('export').onclick = () => download(new Blob([csv(key, answers)], { type: 'text/csv;charset=utf-8' }), 'correcao-cartao.csv');
$('clear').onclick = () => { resetReview(); showStatus('Foto removida. O gabarito oficial continua nesta sessão.'); };
