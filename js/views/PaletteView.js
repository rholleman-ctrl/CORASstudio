/**
 * @fileoverview Linker palet-paneel: toont contextgevoelig alleen de CORAS-elementen
 * die toegestaan zijn in het huidige diagramtype.
 */
import { getPaletteForDiagram } from '../config/corasSpec.js';
import { renderPalettePreview } from '../rendering/IconRegistry.js';

export class PaletteView {
  constructor(container, store, canvasController) {
    this.container = container;
    this.store = store;
    this.canvasController = canvasController;
  }

  render() {
    const items = getPaletteForDiagram(this.store.activeDiagramType);
    const groups = new Map();
    for (const item of items) {
      if (!groups.has(item.category)) groups.set(item.category, []);
      groups.get(item.category).push(item);
    }

    let html = '';
    for (const [category, specs] of groups.entries()) {
      html += `<div class="palette-group-title">${category}</div>`;
      for (const spec of specs) {
        html += `
          <div class="palette-item" draggable="true" data-palette-type="${spec.type}" title="${spec.description}">
            <div class="palette-icon-box">${renderPalettePreview(spec.type, this.store.iconStyle, this.store.theme === 'dark')}</div>
            <div class="palette-item-info">
              <span class="palette-item-name">${spec.name}</span>
              <span class="palette-item-desc">${spec.description}</span>
            </div>
          </div>
        `;
      }
    }

    this.container.innerHTML = html;

    this.container.querySelectorAll('.palette-item').forEach((el) => {
      const nodeType = el.getAttribute('data-palette-type');

      el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('application/x-coras-node', nodeType);
        e.dataTransfer.effectAllowed = 'copy';
      });

      el.addEventListener('click', () => {
        const rect = this.canvasController.svg.getBoundingClientRect();
        const center = this.canvasController.clientToWorld(
          rect.left + rect.width / 2 + (Math.random() * 60 - 30),
          rect.top + rect.height / 2 + (Math.random() * 60 - 30)
        );
        this.store.addNode({ type: nodeType, x: center.x, y: center.y });
      });
    });
  }
}
