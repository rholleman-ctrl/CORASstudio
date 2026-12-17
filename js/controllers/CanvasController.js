/**
 * @fileoverview Interactiecontroller voor het SVG-canvas:
 * selecteren, slepen van nodes, pijlen tekenen, drag-and-drop, pan/zoom en sneltoetsen.
 */

export class CanvasController {
  constructor(svgEl, store, renderer, notify) {
    this.svg = svgEl;
    this.store = store;
    this.renderer = renderer;
    this.notify = notify;

    this._dragState = null;
    this._spaceDown = false;

    this._bindEvents();
  }

  clientToWorld(clientX, clientY) {
    const rect = this.svg.getBoundingClientRect();
    const { x, y, zoom } = this.store.viewport;
    return {
      x: (clientX - rect.left - x) / zoom,
      y: (clientY - rect.top - y) / zoom,
    };
  }

  fitToView() {
    const nodes = this.store.activeDiagram.nodes;
    const rect = this.svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    if (nodes.length === 0) {
      this.store.setViewport({ x: 30, y: 30, zoom: 1 });
      return;
    }

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of nodes) {
      minX = Math.min(minX, n.x - n.width / 2 - 40);
      minY = Math.min(minY, n.y - n.height / 2 - 40);
      maxX = Math.max(maxX, n.x + n.width / 2 + 40);
      maxY = Math.max(maxY, n.y + n.height / 2 + 40);
    }

    const contentW = Math.max(200, maxX - minX);
    const contentH = Math.max(200, maxY - minY);
    const zoom = Math.min(1.25, Math.max(0.35, Math.min((rect.width - 60) / contentW, (rect.height - 60) / contentH)));
    const x = (rect.width - contentW * zoom) / 2 - minX * zoom;
    const y = (rect.height - contentH * zoom) / 2 - minY * zoom;

    this.store.setViewport({ x, y, zoom });
  }

  zoomBy(factor, centerClient = null) {
    const rect = this.svg.getBoundingClientRect();
    const cx = centerClient ? centerClient.x - rect.left : rect.width / 2;
    const cy = centerClient ? centerClient.y - rect.top : rect.height / 2;

    const oldZoom = this.store.viewport.zoom;
    const newZoom = Math.min(2.4, Math.max(0.3, oldZoom * factor));
    const ratio = newZoom / oldZoom;

    const newX = cx - (cx - this.store.viewport.x) * ratio;
    const newY = cy - (cy - this.store.viewport.y) * ratio;

    this.store.setViewport({ x: newX, y: newY, zoom: newZoom });
  }

  _bindEvents() {
    this.svg.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    window.addEventListener('pointermove', (e) => this._onPointerMove(e));
    window.addEventListener('pointerup', (e) => this._onPointerUp(e));

    this.svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      this.zoomBy(factor, { x: e.clientX, y: e.clientY });
    }, { passive: false });

    this.svg.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });

    this.svg.addEventListener('drop', (e) => {
      e.preventDefault();
      const nodeType = e.dataTransfer.getData('application/x-coras-node');
      if (!nodeType) return;
      const world = this.clientToWorld(e.clientX, e.clientY);
      this.store.addNode({ type: nodeType, x: world.x, y: world.y });
    });

    window.addEventListener('keydown', (e) => this._onKeyDown(e));
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        this._spaceDown = false;
        this.svg.style.cursor = '';
      }
    });
  }

  _onPointerDown(e) {
    if (e.button === 1 || this._spaceDown || this.store.toolMode === 'pan') {
      this._dragState = {
        kind: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origX: this.store.viewport.x,
        origY: this.store.viewport.y,
      };
      this.svg.style.cursor = 'grabbing';
      return;
    }

    const handle = e.target.closest?.('[data-connect-from]');
    if (handle) {
      const sourceId = handle.getAttribute('data-connect-from');
      const srcNode = this.store.activeDiagram.getNode(sourceId);
      if (srcNode) {
        this._dragState = { kind: 'connect', sourceId, fromPos: { x: srcNode.x, y: srcNode.y } };
        this.store.connectSourceId = sourceId;
        this.renderer.render(this.store);
      }
      return;
    }

    const nodeEl = e.target.closest?.('[data-node-id]');
    if (nodeEl) {
      const nodeId = nodeEl.getAttribute('data-node-id');
      const node = this.store.activeDiagram.getNode(nodeId);
      if (!node) return;

      if (this.store.toolMode === 'connect') {
        this._handleConnectClick(nodeId);
        return;
      }

      this.store.setSelection({ kind: 'node', id: nodeId });
      const world = this.clientToWorld(e.clientX, e.clientY);
      this._dragState = {
        kind: 'node',
        nodeId,
        offsetX: world.x - node.x,
        offsetY: world.y - node.y,
        moved: false,
      };
      return;
    }

    const edgeEl = e.target.closest?.('[data-edge-id]');
    if (edgeEl) {
      const edgeId = edgeEl.getAttribute('data-edge-id');
      this.store.setSelection({ kind: 'edge', id: edgeId });
      return;
    }

    this.store.connectSourceId = null;
    this.store.setSelection(null);
    this.renderer.clearOverlay();
    this.renderer.render(this.store);
  }

  _onPointerMove(e) {
    if (!this._dragState) return;

    if (this._dragState.kind === 'pan') {
      const dx = e.clientX - this._dragState.startX;
      const dy = e.clientY - this._dragState.startY;
      this.store.setViewport({
        x: this._dragState.origX + dx,
        y: this._dragState.origY + dy,
      });
      return;
    }

    if (this._dragState.kind === 'node') {
      if (!this._dragState.moved) {
        this.store.checkpoint();
        this._dragState.moved = true;
      }
      const world = this.clientToWorld(e.clientX, e.clientY);
      this.store.moveNode(
        this._dragState.nodeId,
        world.x - this._dragState.offsetX,
        world.y - this._dragState.offsetY
      );
      return;
    }

    if (this._dragState.kind === 'connect') {
      const world = this.clientToWorld(e.clientX, e.clientY);
      this.renderer.renderRubberBand(this._dragState.fromPos, world);
    }
  }

  _onPointerUp(e) {
    if (!this._dragState) return;
    const state = this._dragState;
    this._dragState = null;
    this.svg.style.cursor = '';

    if (state.kind === 'connect') {
      this.renderer.clearOverlay();
      this.store.connectSourceId = null;
      const targetEl = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-node-id]');
      if (targetEl) {
        const targetId = targetEl.getAttribute('data-node-id');
        this._createEdgeWithFeedback(state.sourceId, targetId);
      } else {
        this.renderer.render(this.store);
      }
    }
  }

  _handleConnectClick(nodeId) {
    if (!this.store.connectSourceId) {
      this.store.connectSourceId = nodeId;
      this.renderer.render(this.store);
      this.notify('Klik nu op het doelelement om de relatie te voltooien.');
    } else {
      const srcId = this.store.connectSourceId;
      this.store.connectSourceId = null;
      this._createEdgeWithFeedback(srcId, nodeId);
    }
  }

  _createEdgeWithFeedback(sourceId, targetId) {
    const res = this.store.addEdge(sourceId, targetId);
    if (!res.ok) {
      this.notify(res.reason, 'error');
      this.renderer.render(this.store);
    } else {
      this.notify('Relatie toegevoegd.', 'success');
    }
  }

  _onKeyDown(e) {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.code === 'Space' && !isTyping) {
      this._spaceDown = true;
      this.svg.style.cursor = 'grab';
      e.preventDefault();
      return;
    }

    if (isTyping) return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      if (this.store.undo()) this.notify('Ongedaan gemaakt');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
      e.preventDefault();
      if (this.store.redo()) this.notify('Opnieuw uitgevoerd');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
      e.preventDefault();
      this.store.duplicateSelection();
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      this.store.deleteSelection();
      return;
    }
    if (e.key === 'Escape') {
      this.store.connectSourceId = null;
      this.store.setToolMode('select');
      this.store.setSelection(null);
      this.renderer.clearOverlay();
      return;
    }
    if (e.key.toLowerCase() === 'v') this.store.setToolMode('select');
    if (e.key.toLowerCase() === 'c') this.store.setToolMode('connect');
    if (e.key.toLowerCase() === 'h') this.store.setToolMode('pan');
  }
}
