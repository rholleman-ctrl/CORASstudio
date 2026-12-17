/**
 * @fileoverview Domeinobject voor één CORAS-diagram (verzameling nodes en edges).
 */
import { CorasNode } from './CorasNode.js';
import { CorasEdge } from './CorasEdge.js';
import { validateRelation } from '../config/corasSpec.js';

export class CorasDiagram {
  constructor(type, data = {}) {
    this.type = type;
    this.nodes = (data.nodes || []).map((n) => (n instanceof CorasNode ? n : CorasNode.fromJSON(n)));
    this.edges = (data.edges || []).map((e) => (e instanceof CorasEdge ? e : CorasEdge.fromJSON(e)));
  }

  getNode(id) {
    return this.nodes.find((n) => n.id === id) || null;
  }

  getEdge(id) {
    return this.edges.find((e) => e.id === id) || null;
  }

  getIncomingEdges(nodeId) {
    return this.edges.filter((e) => e.targetId === nodeId);
  }

  getOutgoingEdges(nodeId) {
    return this.edges.filter((e) => e.sourceId === nodeId);
  }

  addNode(nodeData) {
    const node = nodeData instanceof CorasNode ? nodeData : new CorasNode(nodeData);
    this.nodes.push(node);
    return node;
  }

  removeNode(nodeId) {
    const idx = this.nodes.findIndex((n) => n.id === nodeId);
    if (idx === -1) return false;
    this.nodes.splice(idx, 1);
    this.edges = this.edges.filter((e) => e.sourceId !== nodeId && e.targetId !== nodeId);
    return true;
  }

  addEdge(sourceId, targetId, extra = {}) {
    if (sourceId === targetId) {
      return { ok: false, reason: 'Een element kan niet met zichzelf worden verbonden.' };
    }
    const source = this.getNode(sourceId);
    const target = this.getNode(targetId);
    if (!source || !target) {
      return { ok: false, reason: 'Bron- of doelelement niet gevonden.' };
    }
    const exists = this.edges.some((e) => e.sourceId === sourceId && e.targetId === targetId);
    if (exists) {
      return { ok: false, reason: 'Deze relatie bestaat al.' };
    }
    const check = validateRelation(this.type, source.type, target.type);
    if (!check.valid) {
      return { ok: false, reason: check.reason };
    }
    const edge = new CorasEdge({
      sourceId,
      targetId,
      relationType: check.relationType,
      ...extra,
    });
    this.edges.push(edge);
    return { ok: true, edge };
  }

  removeEdge(edgeId) {
    const idx = this.edges.findIndex((e) => e.id === edgeId);
    if (idx === -1) return false;
    this.edges.splice(idx, 1);
    return true;
  }

  toJSON() {
    return {
      type: this.type,
      nodes: this.nodes.map((n) => n.toJSON()),
      edges: this.edges.map((e) => e.toJSON()),
    };
  }

  static fromJSON(json) {
    return new CorasDiagram(json.type, json);
  }
}
