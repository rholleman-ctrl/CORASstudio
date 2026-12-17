/**
 * @fileoverview Composition Root van CORAS Studio.
 */
import { EventBus } from './core/EventBus.js';
import { HistoryManager } from './core/HistoryManager.js';
import { Store } from './core/Store.js';
import { SvgRenderer } from './rendering/SvgRenderer.js';
import { ExportService } from './services/ExportService.js';
import { CanvasController } from './controllers/CanvasController.js';
import { AppController } from './controllers/AppController.js';
import { PaletteView } from './views/PaletteView.js';
import { InspectorView } from './views/InspectorView.js';
import { AnalysisView } from './views/AnalysisView.js';
import { createSampleProject } from './config/sampleProject.js';

function createNotifier(container) {
  return (message, variant = 'info') => {
    const toast = document.createElement('div');
    toast.className = `toast ${variant === 'error' ? 'toast-error' : (variant === 'success' ? 'toast-success' : '')}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  };
}

function bootstrap() {
  const svgEl = document.getElementById('coras-canvas');
  const notify = createNotifier(document.getElementById('toast-container'));

  const bus = new EventBus();
  const history = new HistoryManager(50);
  const store = new Store(bus, history);

  const renderer = new SvgRenderer(svgEl);
  const exportService = new ExportService(svgEl, store);

  const canvasController = new CanvasController(svgEl, store, renderer, notify);
  const paletteView = new PaletteView(document.getElementById('palette-list'), store, canvasController);
  const inspectorView = new InspectorView(document.getElementById('tab-inspector'), store);
  const analysisView = new AnalysisView(
    document.getElementById('tab-analysis'),
    document.getElementById('tab-semantics'),
    document.getElementById('calculus-badge'),
    store,
    notify
  );

  new AppController({
    store,
    bus,
    renderer,
    canvasController,
    paletteView,
    inspectorView,
    analysisView,
    exportService,
    notify,
  });

  store.loadProject(createSampleProject(), { resetHistory: true, activeDiagram: 'threat' });
  requestAnimationFrame(() => canvasController.fitToView());
}

document.addEventListener('DOMContentLoaded', bootstrap);
