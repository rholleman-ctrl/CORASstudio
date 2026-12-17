/**
 * @fileoverview I/O- en exportservice voor Vector SVG, hoge-resolutie PNG en project JSON.
 */

export class ExportService {
  constructor(svgEl, store) {
    this.svg = svgEl;
    this.store = store;
  }

  async buildStandaloneSvg() {
    const diagram = this.store.activeDiagram;
    const nodes = diagram.nodes;
    let minX = 0, minY = 0, maxX = 800, maxY = 500;

    if (nodes.length > 0) {
      minX = Math.min(...nodes.map((n) => n.x - n.width / 2 - 70));
      minY = Math.min(...nodes.map((n) => n.y - n.height / 2 - 70));
      maxX = Math.max(...nodes.map((n) => n.x + n.width / 2 + 70));
      maxY = Math.max(...nodes.map((n) => n.y + n.height / 2 + 70));
    }

    const width = Math.max(400, Math.ceil(maxX - minX));
    const height = Math.max(300, Math.ceil(maxY - minY));

    const clone = this.svg.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(width));
    clone.setAttribute('height', String(height));
    clone.setAttribute('viewBox', `${minX} ${minY} ${width} ${height}`);

    const vp = clone.querySelector('#viewport-group');
    vp?.removeAttribute('transform');
    clone.querySelector('#layer-grid')?.remove();
    clone.querySelector('#layer-overlay')?.remove();
    clone.querySelectorAll('.connect-handle, .coras-edge-hit').forEach((el) => el.remove());

    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('x', String(minX));
    bg.setAttribute('y', String(minY));
    bg.setAttribute('width', String(width));
    bg.setAttribute('height', String(height));
    bg.setAttribute('fill', this.store.theme === 'dark' ? '#0f172a' : '#ffffff');
    vp?.insertBefore(bg, vp.firstChild);

    const images = Array.from(clone.querySelectorAll('image'));
    for (const imgEl of images) {
      const href = imgEl.getAttribute('href');
      if (href && !href.startsWith('data:')) {
        try {
          const dataUri = await fetchAsDataUri(href);
          imgEl.setAttribute('href', dataUri);
        } catch {
          // Laat href intact als fallback
        }
      }
    }

    const serializer = new XMLSerializer();
    return {
      svgString: '<?xml version="1.0" encoding="UTF-8"?>\n' + serializer.serializeToString(clone),
      width,
      height,
    };
  }

  async exportSvg() {
    const { svgString } = await this.buildStandaloneSvg();
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    this._downloadBlob(blob, `${this._safeFilename()}-${this.store.activeDiagramType}.svg`);
  }

  async exportPng(scale = 2) {
    const { svgString, width, height } = await this.buildStandaloneSvg();
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    try {
      const img = await loadImage(url);
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = this.store.theme === 'dark' ? '#0f172a' : '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);

      const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      this._downloadBlob(pngBlob, `${this._safeFilename()}-${this.store.activeDiagramType}.png`);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  exportJson() {
    const data = JSON.stringify(this.store.serializeProject(), null, 2);
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    this._downloadBlob(blob, `${this._safeFilename()}.coras.json`);
  }

  async importJsonFile(file) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || !parsed.diagrams) {
      throw new Error('Ongeldig CORAS JSON-bestand: "diagrams"-object ontbreekt.');
    }
    this.store.loadProject(parsed, { resetHistory: true, activeDiagram: 'threat' });
  }

  _safeFilename() {
    return (this.store.title || 'coras-model')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'coras-model';
  }

  _downloadBlob(blob, filename) {
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

async function fetchAsDataUri(url) {
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
