/**
 * @fileoverview Domeinobject voor een CORAS-relatie (pijl) inclusief optionele
 * kwetsbaarheid (rood hangslot op de pijl), kans/frequentie en consequentie.
 */

export class CorasEdge {
  constructor(data) {
    this.id = data.id || `e_${Math.random().toString(36).slice(2, 9)}`;
    this.sourceId = data.sourceId;
    this.targetId = data.targetId;
    this.relationType = data.relationType || 'leads_to';
    this.likelihood = data.likelihood ?? '';
    this.likelihoodAfter = data.likelihoodAfter ?? '';
    this.consequence = data.consequence ?? '';
    this.consequenceAfter = data.consequenceAfter ?? '';
    this.vulnerability = data.vulnerability ?? '';
    this.vulnerabilityChangeMode = data.vulnerabilityChangeMode || 'standard';
    this.changeMode = data.changeMode || 'standard';
  }

  getAnnotationText() {
    if (this.relationType === 'impacts') {
      if (this.changeMode === 'before-after' && this.consequence && this.consequenceAfter) {
        return `${this.consequence}/${this.consequenceAfter}`;
      }
      return this.consequence || '';
    }
    if (this.changeMode === 'before-after' && this.likelihood && this.likelihoodAfter) {
      return `${this.likelihood}/${this.likelihoodAfter}`;
    }
    return this.likelihood || '';
  }

  toJSON() {
    return {
      id: this.id,
      sourceId: this.sourceId,
      targetId: this.targetId,
      relationType: this.relationType,
      likelihood: this.likelihood,
      likelihoodAfter: this.likelihoodAfter,
      consequence: this.consequence,
      consequenceAfter: this.consequenceAfter,
      vulnerability: this.vulnerability,
      vulnerabilityChangeMode: this.vulnerabilityChangeMode,
      changeMode: this.changeMode,
    };
  }

  static fromJSON(json) {
    return new CorasEdge(json);
  }
}
