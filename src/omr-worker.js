// Classic worker: OpenCV's published build exposes its module via importScripts.
let engine;
function loadEngine() {
  engine ??= (async () => {
    importScripts('https://docs.opencv.org/4.12.0/opencv.js');
    const module = typeof cv === 'function' ? cv() : cv;
    // This build's thenable resolves with itself. Wrap it to avoid recursive assimilation.
    return new Promise((resolve, reject) => {
      if (typeof module.then === 'function') module.then(api => resolve({ api }), reject);
      else resolve({ api: module });
    });
  })();
  return engine;
}

function findCorners(cv, gray, mask, mat) {
  const labels = mat(), stats = mat(), centers = mat();
  cv.adaptiveThreshold(gray, mask, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, 51, 19);
  const count = cv.connectedComponentsWithStats(mask, labels, stats, centers, 8, cv.CV_32S);
  const minSize = Math.max(10, Math.min(gray.rows, gray.cols) * .022);
  const maxSize = Math.max(gray.rows, gray.cols) * .095;
  const candidates = [];
  for (let i = 1; i < count; i++) {
    const [x, y, w, h, area] = stats.data32S.subarray(i * 5, i * 5 + 5);
    if (w < minSize || h < minSize || w > maxSize || h > maxSize || area / (w * h) < .73) continue;
    if (w / h < .57 || w / h > 1.75 || !x || !y || x + w >= gray.cols || y + h >= gray.rows) continue;
    candidates.push([centers.data64F[i * 2], centers.data64F[i * 2 + 1]]);
  }
  const extremes = [(x, y) => x+y, (x, y) => -x+y, (x, y) => -x-y, (x, y) => x-y];
  if (candidates.length < 4) throw new Error('Não encontrei os quatro cantos. Enquadre o cartão A4 inteiro.');
  const corners = extremes.map(fn => candidates.reduce((a, b) => fn(...a) < fn(...b) ? a : b));
  if (new Set(corners).size !== 4) throw new Error('Não consegui alinhar os cantos. Fotografe o cartão mais de frente.');
  const area = Math.abs(corners.reduce((area, p, i) => {
    const q = corners[(i + 1) % 4];
    return area + p[0]*q[1] - p[1]*q[0];
  }, 0)) / 2;
  if (area < gray.cols * gray.rows * .12) throw new Error('Aproxime a câmera e mantenha os quatro cantos na foto.');
  return corners;
}

function meanPatch(gray, x, y, r) {
  let total = 0, count = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (dx * dx + dy * dy > r * r) continue;
    total += gray.data[(y + dy) * gray.cols + x + dx];
    count++;
  }
  return total / count;
}

function findOrientation(cv, gray, corners, sheet, mat) {
  const result = mat();
  const dst = mat(4, 1, cv.CV_32FC2, sheet.corners.flat());
  for (let rotation = 0; rotation < 4; rotation++) {
    const ordered = [...corners.slice(rotation), ...corners.slice(0, rotation)];
    const src = mat(4, 1, cv.CV_32FC2, ordered.flat());
    const transform = cv.getPerspectiveTransform(src, dst);
    try {
      cv.warpPerspective(gray, result, transform, new cv.Size(sheet.width, sheet.height), cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(255));
      const signature = sheet.orientation.every(([x, y]) => meanPatch(result,x,y,3) + 45 < meanPatch(result,x,y+15,3));
      if (signature) return result;
    } finally { transform.delete(); }
  }
  throw new Error('Não reconheci o modelo. Use o cartão A4 deste app, sem cobrir as marcas.');
}

function measureFill(gray, x, y) {
  const reference = [meanPatch(gray,x-19,y,3), meanPatch(gray,x+19,y,3), meanPatch(gray,x,y-19,3), meanPatch(gray,x,y+19,3)];
  const background = Math.max(...reference);
  const threshold = background - Math.max(24, background * .15);
  let dark = 0, total = 0;
  for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) {
    if (dx*dx + dy*dy > 81) continue;
    total++;
    if (gray.data[(y+dy)*gray.cols+x+dx] < threshold) dark++;
  }
  return total ? dark / total : 0;
}

self.onmessage = async ({ data: { id, image, sheet } }) => {
  const mats = [];
  try {
    const { api: cv } = await loadEngine();
    const keep = m => (mats.push(m), m);
    const mat = (...args) => keep(args.length ? cv.matFromArray(...args) : new cv.Mat());
    const input = keep(cv.matFromImageData(image));
    const gray = mat();
    cv.cvtColor(input, gray, cv.COLOR_RGBA2GRAY);
    const corners = findCorners(cv, gray, mat(), mat);
    const aligned = findOrientation(cv, gray, corners, sheet, mat);
    const fills = sheet.bubbles.map(row => row.map(([x,y]) => measureFill(aligned,x,y)));
    const rgba = mat();
    cv.cvtColor(aligned, rgba, cv.COLOR_GRAY2RGBA);
    const pixels = new Uint8ClampedArray(rgba.data);
    self.postMessage({ id, fills, image: new ImageData(pixels, sheet.width, sheet.height) }, [pixels.buffer]);
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : 'Falha ao processar a imagem. Confira a conexão e tente novamente.' });
  } finally {
    mats.reverse().forEach(m => m.delete());
  }
};
