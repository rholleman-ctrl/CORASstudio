/**
 * @fileoverview Centrale applicatiestate (Single Source of Truth tijdens runtime).
 * Alle mutaties verlopen via de Store zodat HistoryManager en EventBus consistent blijven.
 */
import { CorasDiagram } from '../models/CorasDiagram.js';
import { CorasNode } from '../models/CorasNode.js';
import { DIAGRAM_TYPES, DEFAULT_LIKELIHOOD_SCALE } from '../config/corasSpec.js';

export class Store {
  constructor(eventBus, history) {
    this.bus = eventBus;
    this.history = history;

    this.title = 'CORAS Project';
    this.likelihoodScale = DEFAULT_LIKELIHOOD_SCALE.map((s) => ({ ...s }));
    this.diagrams = {};
    for (const dt of DIAGRAM_TYPES) {
      this.diagrams[dt.id] = new CorasDiagram(dt.id);
    }

    this.activeDiagramType = 'threat';
    this.selection = null;
    this.toolMode = 'select';
    this.connectSourceId = null;
    this.iconStyle = 'svg';
    this.snapToGrid = true;
    this.isCompleteDiagram = true;
    this.semanticsLang = 'nl';
    let savedTheme = 'light';
    try {
      savedTheme = globalThis.localStorage?.getItem('coras-theme') || 'light';
    } catch {
      savedTheme = 'light';
    }
    this.theme = savedTheme === 'dark' ? 'dark' : 'light';
    this.viewport = { x: 24, y: 24, zoom: 1 };
  }

  get activeDiagram() {
    return this.diagrams[this.activeDiagramType];
  }

  serializeProject() {
    const diagrams = {};
    for (const dt of DIAGRAM_TYPES) {
      diagrams[dt.id] = this.diagrams[dt.id].toJSON();
    }
    return {
      schemaVersion: '2.0',
      title: this.title,
      likelihoodScale: this.likelihoodScale.map((s) => ({
        label: s.label,
        min: s.min,
        max: s.max === Infinity ? 'Infinity' : s.max,
        description: s.description || '',
      })),
      diagrams,
    };
  }

  loadProject(projectData, { resetHistory = true, activeDiagram = 'threat' } = {}) {
    this.title = projectData.title || 'CORAS Project';
    this.likelihoodScale = (projectData.likelihoodScale || DEFAULT_LIKELIHOOD_SCALE).map((s) => ({
      label: String(s.label).trim().toLowerCase(),
      min: Number(s.min) || 0,
      max: s.max === 'Infinity' || s.max === Infinity || s.max === null ? Infinity : Number(s.max),
      description: s.description || '',
    }));

    this.diagrams = {};
    for (const dt of DIAGRAM_TYPES) {
      const raw = projectData.diagrams?.[dt.id] || { type: dt.id, nodes: [], edges: [] };
      this.diagrams[dt.id] = CorasDiagram.fromJSON({ ...raw, type: dt.id });
    }

    if (resetHistory) {
      this.history.clear();
    }
    this.activeDiagramType = this.diagrams[activeDiagram] ? activeDiagram : 'threat';
    this.selection = null;
    this.connectSourceId = null;
    this.bus.emit('project:loaded', this);
    this.bus.emit('state:changed', { reason: 'project:loaded' });
  }

  checkpoint() {
    this.history.push(this.serializeProject());
  }

  undo() {
    const prev = this.history.undo(this.serializeProject());
    if (!prev) return false;
    this.loadProject(prev, { resetHistory: false, activeDiagram: this.activeDiagramType });
    return true;
  }

  redo() {
    const next = this.history.redo(this.serializeProject());
    if (!next) return false;
    this.loadProject(next, { resetHistory: false, activeDiagram: this.activeDiagramType });
    return true;
  }

  setTitle(title) {
    this.title = title;
    this.bus.emit('project:meta', { title });
  }

  setActiveDiagram(diagramType) {
    if (!this.diagrams[diagramType] || diagramType === this.activeDiagramType) return;
    this.activeDiagramType = diagramType;
    this.selection = null;
    this.connectSourceId = null;
    this.bus.emit('diagram:switched', { diagramType });
    this.bus.emit('state:changed', { reason: 'diagram:switched' });
  }

  setSelection(selection) {
    this.selection = selection;
    this.bus.emit('selection:changed', selection);
  }

  setToolMode(mode) {
    this.toolMode = mode;
    this.connectSourceId = null;
    this.bus.emit('tool:changed', { mode });
  }

  setIconStyle(style) {
    this.iconStyle = style;
    this.bus.emit('state:changed', { reason: 'iconStyle' });
  }

  setSnapToGrid(enabled) {
    this.snapToGrid = enabled;
    this.bus.emit('viewport:changed', this.viewport);
  }

  setTheme(theme) {
    this.theme = theme === 'dark' ? 'dark' : 'light';
    try {
      globalThis.localStorage?.setItem('coras-theme', this.theme);
    } catch {
      // Negeer als localStorage is geblokkeerd
    }
    this.bus.emit('theme:changed', { theme: this.theme });
  }

  toggleTheme() {
    this.setTheme(this.theme === 'dark' ? 'light' : 'dark');
  }

  setCompleteDiagram(isComplete) {
    this.isCompleteDiagram = isComplete;
    this.bus.emit('analysis:changed', { isComplete });
  }

  setSemanticsLang(lang) {
    this.semanticsLang = lang;
    this.bus.emit('analysis:changed', { lang });
  }

  setLikelihoodScale(scale) {
    this.checkpoint();
    this.likelihoodScale = scale.map((s) => ({
      label: String(s.label).trim().toLowerCase(),
      min: Number(s.min) || 0,
      max: s.max === '' || s.max === 'Infinity' || s.max === Infinity ? Infinity : Number(s.max),
      description: `[${s.min}, ${s.max === Infinity || s.max === 'Infinity' ? '∞' : s.max}) per jaar`,
    }));
    this.bus.emit('state:changed', { reason: 'scale:updated' });
  }

  setViewport(viewport) {
    this.viewport = { ...this.viewport, ...viewport };
    this.bus.emit('viewport:changed', this.viewport);
  }

  addNode(nodeData) {
    this.checkpoint();
    const x = this.snapToGrid ? Math.round(nodeData.x / 10) * 10 : nodeData.x;
    const y = this.snapToGrid ? Math.round(nodeData.y / 10) * 10 : nodeData.y;
    const node = this.activeDiagram.addNode({ ...nodeData, x, y });
    this.selection = { kind: 'node', id: node.id };
    this.bus.emit('state:changed', { reason: 'node:added', node });
    return node;
  }

  updateNode(nodeId, patch, { recordHistory = true } = {}) {
    const node = this.activeDiagram.getNode(nodeId);
    if (!node) return null;
    if (recordHistory) this.checkpoint();
    Object.assign(node, patch);
    this.bus.emit('state:changed', { reason: 'node:updated', node });
    return node;
  }

  moveNode(nodeId, x, y) {
    const node = this.activeDiagram.getNode(nodeId);
    if (!node) return;
    node.x = this.snapToGrid ? Math.round(x / 10) * 10 : x;
    node.y = this.snapToGrid ? Math.round(y / 10) * 10 : y;
    this.bus.emit('canvas:refresh');
  }

  duplicateSelection() {
    if (!this.selection || this.selection.kind !== 'node') return null;
    const src = this.activeDiagram.getNode(this.selection.id);
    if (!src) return null;
    const copyData = src.toJSON();
    delete copyData.id;
    copyData.x += 40;
    copyData.y += 40;
    copyData.label = `${copyData.label} (kopie)`;
    return this.addNode(new CorasNode(copyData));
  }

  addEdge(sourceId, targetId, extra = {}) {
    this.checkpoint();
    const res = this.activeDiagram.addEdge(sourceId, targetId, extra);
    if (!res.ok) {
      this.history.discardLast();
      return res;
    }
    this.selection = { kind: 'edge', id: res.edge.id };
    this.bus.emit('state:changed', { reason: 'edge:added', edge: res.edge });
    return res;
  }

  updateEdge(edgeId, patch, { recordHistory = true } = {}) {
    const edge = this.activeDiagram.getEdge(edgeId);
    if (!edge) return null;
    if (recordHistory) this.checkpoint();
    Object.assign(edge, patch);
    this.bus.emit('state:changed', { reason: 'edge:updated', edge });
    return edge;
  }

  deleteSelection() {
    if (!this.selection) return false;
    this.checkpoint();
    let ok = false;
    if (this.selection.kind === 'node') {
      ok = this.activeDiagram.removeNode(this.selection.id);
    } else if (this.selection.kind === 'edge') {
      ok = this.activeDiagram.removeEdge(this.selection.id);
    }
    if (ok) {
      this.selection = null;
      this.bus.emit('state:changed', { reason: 'selection:deleted' });
    }
    return ok;
  }
}
