/**
 * @fileoverview Applicatie-orkestrator: koppelt topbar, diagram-tabs,
 * rechterpaneel-tabs, modals, statusbalk en ExportService aan de Store.
 */
import { DIAGRAM_TYPES, DEFAULT_LIKELIHOOD_SCALE } from '../config/corasSpec.js';
import { createSampleProject, createEmptyProject } from '../config/sampleProject.js';

export class AppController {
  constructor(deps) {
    Object.assign(this, deps);
    this._bindDom();
    this._bindStoreEvents();
    this._applyTheme();
    this._renderDiagramTabs();
  }

  _bindDom() {
    const titleInput = document.getElementById('project-title-input');
    titleInput.addEventListener('change', () => this.store.setTitle(titleInput.value.trim() || 'CORAS Project'));

    document.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => this.store.setToolMode(btn.getAttribute('data-tool')));
    });

    document.getElementById('btn-undo').addEventListener('click', () => this.store.undo());
    document.getElementById('btn-redo').addEventListener('click', () => this.store.redo());
    document.getElementById('btn-duplicate').addEventListener('click', () => this.store.duplicateSelection());
    document.getElementById('btn-delete').addEventListener('click', () => this.store.deleteSelection());

    document.getElementById('toggle-icon-style').addEventListener('change', (e) => {
      this.store.setIconStyle(e.target.checked ? 'png' : 'svg');
    });
    document.getElementById('toggle-snap-grid').addEventListener('change', (e) => {
      this.store.setSnapToGrid(e.target.checked);
    });
    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
      this.store.toggleTheme();
    });

    document.getElementById('btn-zoom-in').addEventListener('click', () => this.canvasController.zoomBy(1.15));
    document.getElementById('btn-zoom-out').addEventListener('click', () => this.canvasController.zoomBy(0.85));
    document.getElementById('btn-fit-view').addEventListener('click', () => this.canvasController.fitToView());

    document.getElementById('btn-sample-project').addEventListener('click', () => {
      this.store.loadProject(createSampleProject(), { resetHistory: true, activeDiagram: 'threat' });
      this.canvasController.fitToView();
      this.notify('ICOSSAR 2013 Online Store example loaded.', 'success');
    });

    document.getElementById('btn-new-project').addEventListener('click', () => {
      if (confirm('Are you sure you want to start a new empty project?')) {
        this.store.loadProject(createEmptyProject(), { resetHistory: true, activeDiagram: 'asset' });
        this.canvasController.fitToView();
        this.notify('New empty project created.');
      }
    });

    document.getElementById('input-import-json').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await this.exportService.importJsonFile(file);
        this.canvasController.fitToView();
        this.notify(`Project "${file.name}" loaded successfully.`, 'success');
      } catch (err) {
        this.notify(err.message || 'Could not load JSON file.', 'error');
      } finally {
        e.target.value = '';
      }
    });

    const exportBtn = document.getElementById('btn-export-menu');
    const exportMenu = document.getElementById('export-dropdown');
    exportBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      exportMenu.classList.toggle('hidden');
    });
    window.addEventListener('click', () => exportMenu.classList.add('hidden'));

    document.getElementById('btn-export-svg').addEventListener('click', async () => {
      await this.exportService.exportSvg();
      this.notify('SVG exported.', 'success');
    });
    document.getElementById('btn-export-png').addEventListener('click', async () => {
      await this.exportService.exportPng(2);
      this.notify('PNG exported (2× resolution).', 'success');
    });
    document.getElementById('btn-export-json').addEventListener('click', () => {
      this.exportService.exportJson();
      this.notify('Project saved as JSON.', 'success');
    });

    document.querySelectorAll('[data-right-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-right-tab');
        document.querySelectorAll('[data-right-tab]').forEach((t) => {
          t.classList.toggle('active', t === tab);
          t.setAttribute('aria-selected', String(t === tab));
        });
        document.getElementById('tab-inspector').classList.toggle('active', target === 'inspector');
        document.getElementById('tab-analysis').classList.toggle('active', target === 'analysis');
        document.getElementById('tab-semantics').classList.toggle('active', target === 'semantics');
      });
    });

    this._bindScaleModal();
  }

  _bindScaleModal() {
    const modal = document.getElementById('scale-modal');
    const rowsEl = document.getElementById('scale-editor-rows');

    const renderScaleRows = (scale) => {
      rowsEl.innerHTML = scale.map((s, idx) => `
        <div class="scale-row" data-idx="${idx}">
          <input type="text" class="sc-label" value="${s.label}" placeholder="Label (e.g. rare)" />
          <input type="number" step="any" class="sc-min" value="${s.min}" placeholder="Min/year" />
          <input type="text" class="sc-max" value="${s.max === Infinity ? 'Infinity' : s.max}" placeholder="Max or Infinity" />
          <button class="icon-btn danger sc-del" title="Remove">✕</button>
        </div>
      `).join('');

      rowsEl.querySelectorAll('.sc-del').forEach((btn) => {
        btn.addEventListener('click', () => btn.closest('.scale-row').remove());
      });
    };

    document.getElementById('btn-scale-modal').addEventListener('click', () => {
      renderScaleRows(this.store.likelihoodScale);
      modal.classList.remove('hidden');
    });

    document.getElementById('btn-close-scale-modal').addEventListener('click', () => {
      modal.classList.add('hidden');
    });

    document.getElementById('btn-add-scale-row').addEventListener('click', () => {
      const row = document.createElement('div');
      row.className = 'scale-row';
      row.innerHTML = `
        <input type="text" class="sc-label" placeholder="Label" />
        <input type="number" step="any" class="sc-min" value="0" />
        <input type="text" class="sc-max" value="1" />
        <button class="icon-btn danger sc-del" title="Remove">✕</button>
      `;
      row.querySelector('.sc-del').addEventListener('click', () => row.remove());
      rowsEl.appendChild(row);
    });

    document.getElementById('btn-reset-scale').addEventListener('click', () => {
      renderScaleRows(DEFAULT_LIKELIHOOD_SCALE);
    });

    document.getElementById('btn-save-scale').addEventListener('click', () => {
      const newScale = Array.from(rowsEl.querySelectorAll('.scale-row'))
        .map((row) => ({
          label: row.querySelector('.sc-label').value.trim(),
          min: Number(row.querySelector('.sc-min').value) || 0,
          max: row.querySelector('.sc-max').value.trim(),
        }))
        .filter((s) => s.label);

      if (newScale.length === 0) {
        this.notify('Add at least one likelihood level.', 'error');
        return;
      }
      this.store.setLikelihoodScale(newScale);
      modal.classList.add('hidden');
      this.notify('Likelihood scale saved and recalculated.', 'success');
    });
  }

  _bindStoreEvents() {
    this.bus.on('state:changed', () => this.renderAll());
    this.bus.on('canvas:refresh', () => this.renderer.render(this.store));
    this.bus.on('selection:changed', () => {
      this.renderer.render(this.store);
      this.inspectorView.render();
      this._updateToolbarAndStatus();
    });
    this.bus.on('tool:changed', () => this._updateToolState());
    this.bus.on('viewport:changed', () => {
      this.renderer.applyViewport(this.store.viewport, this.store.snapToGrid);
      document.getElementById('zoom-readout').textContent = `${Math.round(this.store.viewport.zoom * 100)}%`;
    });
    this.bus.on('analysis:changed', () => this.analysisView.render());
    this.bus.on('theme:changed', () => {
      this._applyTheme();
      this.paletteView.render();
      this.renderer.render(this.store);
    });
    this.bus.on('diagram:switched', () => {
      this._renderDiagramTabs();
      this.paletteView.render();
      setTimeout(() => this.canvasController.fitToView(), 0);
    });
  }

  _renderDiagramTabs() {
    const container = document.getElementById('diagram-tabs');
    container.innerHTML = DIAGRAM_TYPES.map((dt) => {
      const active = dt.id === this.store.activeDiagramType;
      return `
        <button class="diagram-tab ${active ? 'active' : ''}" data-diagram-id="${dt.id}">
          <span class="step-num">${dt.step}</span>
          <span>${dt.name}</span>
        </button>
      `;
    }).join('');

    container.querySelectorAll('[data-diagram-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.store.setActiveDiagram(btn.getAttribute('data-diagram-id'));
      });
    });

    const currentSpec = DIAGRAM_TYPES.find((dt) => dt.id === this.store.activeDiagramType);
    document.getElementById('diagram-description').textContent = currentSpec?.description || '';
  }

  _updateToolState() {
    document.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tool') === this.store.toolMode);
    });

    const banner = document.getElementById('mode-banner');
    if (this.store.toolMode === 'connect') {
      banner.textContent = 'Connect mode: click source and target elements in order (Esc to cancel)';
      banner.classList.remove('hidden');
    } else if (this.store.toolMode === 'pan') {
      banner.textContent = 'Pan mode: drag to move the canvas';
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  _updateToolbarAndStatus() {
    document.getElementById('project-title-input').value = this.store.title;
    document.getElementById('btn-undo').disabled = !this.store.history.canUndo();
    document.getElementById('btn-redo').disabled = !this.store.history.canRedo();
    document.getElementById('btn-delete').disabled = !this.store.selection;
    document.getElementById('btn-duplicate').disabled = this.store.selection?.kind !== 'node';

    const d = this.store.activeDiagram;
    document.getElementById('status-counts').textContent = `${d.nodes.length} elements • ${d.edges.length} relations`;

    let selText = 'No selection';
    if (this.store.selection?.kind === 'node') {
      const n = d.getNode(this.store.selection.id);
      if (n) selText = `Selected: ${n.spec.name} ("${n.label}")`;
    } else if (this.store.selection?.kind === 'edge') {
      const e = d.getEdge(this.store.selection.id);
      if (e) selText = `Selected: Relation (${e.relationType})`;
    }
    document.getElementById('status-selection').textContent = selText;
  }

  _applyTheme() {
    const isDark = this.store.theme === 'dark';
    document.documentElement.dataset.theme = this.store.theme;
    const btn = document.getElementById('btn-theme-toggle');
    if (btn) {
      btn.textContent = isDark ? '☀️' : '🌙';
      btn.title = isDark ? 'Switch to light theme' : 'Switch to dark theme';
    }
  }

  renderAll() {
    this._renderDiagramTabs();
    this.paletteView.render();
    this.renderer.render(this.store);
    this.inspectorView.render();
    this.analysisView.render();
    this._updateToolState();
    this._updateToolbarAndStatus();
  }
}
