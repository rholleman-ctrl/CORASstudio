/**
 * @fileoverview Domeinobject voor een enkel CORAS-diagram-element (node).
 */
import { NODE_TYPES } from '../config/corasSpec.js';

export class CorasNode {
  constructor(data) {
    const spec = NODE_TYPES[data.type] || NODE_TYPES.threat_scenario;
    this.id = data.id || `n_${Math.random().toString(36).slice(2, 9)}`;
    this.type = spec.type;
    this.label = data.label ?? spec.defaultLabel;
    this.x = Number.isFinite(data.x) ? data.x : 200;
    this.y = Number.isFinite(data.y) ? data.y : 200;
    this.width = Number.isFinite(data.width) ? data.width : spec.width;
    this.height = Number.isFinite(data.height) ? data.height : spec.height;
    this.likelihood = data.likelihood ?? '';
    this.likelihoodAfter = data.likelihoodAfter ?? '';
    this.riskLevel = data.riskLevel ?? (this.type === 'risk' ? 'Medium' : '');
    this.changeMode = data.changeMode || 'standard';
    this.notes = data.notes ?? '';
  }

  get spec() {
    return NODE_TYPES[this.type];
  }

  getFormattedLikelihood() {
    if (!this.likelihood && !this.likelihoodAfter) return '';
    const fmt = (val) => (val.startsWith('[') ? val : `[${val}]`);
    if (this.changeMode === 'before-after' && this.likelihood && this.likelihoodAfter) {
      return `${fmt(this.likelihood)}/${fmt(this.likelihoodAfter)}`;
    }
    return this.likelihood ? fmt(this.likelihood) : '';
  }

  toJSON() {
    return {
      id: this.id,
      type: this.type,
      label: this.label,
      x: Math.round(this.x),
      y: Math.round(this.y),
      width: Math.round(this.width),
      height: Math.round(this.height),
      likelihood: this.likelihood,
      likelihoodAfter: this.likelihoodAfter,
      riskLevel: this.riskLevel,
      changeMode: this.changeMode,
      notes: this.notes,
    };
  }

  static fromJSON(json) {
    return new CorasNode(json);
  }
}
