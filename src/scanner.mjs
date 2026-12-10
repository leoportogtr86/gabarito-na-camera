import { SHEET } from './layout.mjs';

export async function readPhoto(file) {
  if (file.size > 35 * 1024 * 1024) throw new Error('Use uma foto de até 35 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try { await img.decode(); }
    catch { throw new Error('Não consegui abrir a foto. Tente JPG, PNG ou WebP.'); }
    const scale = Math.min(1, 1650 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    if (Math.min(canvas.width, canvas.height) < 380) throw new Error('A foto está pequena demais. Tente uma imagem mais nítida.');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  } finally { URL.revokeObjectURL(url); }
}

export class Scanner {
  #worker = null;
  #cancel = null;

  stop() {
    this.#cancel?.();
    this.#worker?.terminate();
    this.#worker = null;
  }

  scan(image, sheet = SHEET) {
    if (this.#cancel) this.stop();
    const worker = this.#worker ??= new Worker(new URL('./omr-worker.js', import.meta.url));
    return new Promise((resolve, reject) => {
      const finish = (error, result) => {
        clearTimeout(timer);
        worker.onmessage = null;
        worker.onerror = null;
        this.#cancel = null;
        if (error) reject(error); else resolve(result);
      };
      const timer = setTimeout(() => {
        finish(new Error('O leitor demorou demais para iniciar. Verifique a conexão e tente de novo.'));
        worker.terminate();
        this.#worker = null;
      }, 45000);
      this.#cancel = () => finish(new DOMException('Leitura cancelada', 'AbortError'));
      worker.onerror = () => { finish(new Error('Não consegui iniciar o leitor. Recarregue e tente novamente.')); this.stop(); };
      worker.onmessage = ({ data }) => {
        if (data.error) finish(new Error(data.error));
        else finish(null, data);
      };
      worker.postMessage({ image, sheet }, [image.data.buffer]);
    });
  }
}
