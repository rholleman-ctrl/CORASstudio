/**
 * @fileoverview Single Source of Truth voor het CORAS-metamodel.
 * Gebaseerd op Solhaug & Stølen (ICOSSAR 2013) en ISO 31000.
 */

export const DIAGRAM_TYPES = Object.freeze([
  {
    id: 'asset',
    step: 1,
    name: 'Asset Diagram',
    shortName: 'Assets',
    description: 'Defines stakeholders, direct/indirect assets, and harm relations.',
  },
  {
    id: 'threat',
    step: 2,
    name: 'Threat Diagram',
    shortName: 'Threats',
    description: 'Models threats, vulnerabilities, threat scenarios, unwanted incidents, and likelihoods.',
  },
  {
    id: 'risk',
    step: 3,
    name: 'Risk Diagram',
    shortName: 'Risks',
    description: 'Compressed overview of threats, identified risks (with risk level), and assets.',
  },
  {
    id: 'treatment',
    step: 4,
    name: 'Treatment Diagram',
    shortName: 'Treatments',
    description: 'Extended threat diagram with mitigating treatments on threats, vulnerabilities, or incidents.',
  },
  {
    id: 'treatment_overview',
    step: 5,
    name: 'Treatment Overview',
    shortName: 'Overview',
    description: 'High-level overview of which treatments mitigate which risks.',
  },
]);

export const CHANGE_MODES = Object.freeze([
  { id: 'standard', label: 'Standard (unchanged)' },
  { id: 'before', label: 'Before (obsolete after change)' },
  { id: 'after', label: 'After (new after change)' },
  { id: 'before-after', label: 'Before-After (modified)' },
]);

export const RISK_LEVELS = Object.freeze(['Low', 'Medium', 'High', 'Critical']);

export const DEFAULT_LIKELIHOOD_SCALE = Object.freeze([
  { label: 'rare', min: 0, max: 2, description: '[0, 2) per year' },
  { label: 'unlikely', min: 2, max: 5, description: '[2, 5) per year' },
  { label: 'possible', min: 5, max: 10, description: '[5, 10) per year' },
  { label: 'likely', min: 10, max: 20, description: '[10, 20) per year' },
  { label: 'certain', min: 20, max: Infinity, description: '[20, ∞) per year' },
]);

export const NODE_TYPES = Object.freeze({
  party: {
    type: 'party',
    name: 'Party / Stakeholder',
    category: 'Context',
    description: 'Owner or stakeholder of the assets',
    defaultLabel: 'Service provider',
    width: 110,
    height: 110,
    shape: 'icon',
    supportsLikelihood: false,
    supportsRiskLevel: false,
    pngIcon: 'stakeholder.png',
    diagrams: ['asset'],
  },
  asset_direct: {
    type: 'asset_direct',
    name: 'Direct Asset',
    category: 'Assets',
    description: 'Value to be directly protected',
    defaultLabel: 'Direct Asset',
    width: 96,
    height: 92,
    shape: 'icon',
    supportsLikelihood: false,
    supportsRiskLevel: false,
    pngIcon: 'asset.png',
    diagrams: ['asset', 'threat', 'risk', 'treatment', 'treatment_overview'],
  },
  asset_indirect: {
    type: 'asset_indirect',
    name: 'Indirect Asset',
    category: 'Assets',
    description: 'Asset harmed only via harm to other assets',
    defaultLabel: 'Reputation',
    width: 96,
    height: 92,
    shape: 'icon',
    supportsLikelihood: false,
    supportsRiskLevel: false,
    pngIcon: 'asset.png',
    diagrams: ['asset'],
  },
  threat_deliberate: {
    type: 'threat_deliberate',
    name: 'Human Threat (Deliberate)',
    category: 'Threats',
    description: 'Deliberate human threat (e.g. hacker)',
    defaultLabel: 'Hacker',
    width: 84,
    height: 96,
    shape: 'icon',
    supportsLikelihood: false,
    supportsRiskLevel: false,
    pngIcon: 'threat-human-deliberate.png',
    diagrams: ['threat', 'risk', 'treatment', 'treatment_overview'],
  },
  threat_accidental: {
    type: 'threat_accidental',
    name: 'Human Threat (Accidental)',
    category: 'Threats',
    description: 'Accidental human threat (e.g. employee)',
    defaultLabel: 'Employee',
    width: 84,
    height: 96,
    shape: 'icon',
    supportsLikelihood: false,
    supportsRiskLevel: false,
    pngIcon: 'threat-human-accidental.png',
    diagrams: ['threat', 'risk', 'treatment', 'treatment_overview'],
  },
  threat_non_human: {
    type: 'threat_non_human',
    name: 'Non-Human Threat',
    category: 'Threats',
    description: 'Non-human threat (e.g. malware, fire, power outage)',
    defaultLabel: 'Malware / Nature',
    width: 86,
    height: 92,
    shape: 'icon',
    supportsLikelihood: false,
    supportsRiskLevel: false,
    pngIcon: 'threat-non-human.png',
    diagrams: ['threat', 'risk', 'treatment', 'treatment_overview'],
  },
  threat_scenario: {
    type: 'threat_scenario',
    name: 'Threat Scenario',
    category: 'Scenarios & Incidents',
    description: 'Chain of events that can lead to an incident',
    defaultLabel: 'Threat scenario',
    width: 170,
    height: 96,
    shape: 'ellipse',
    supportsLikelihood: true,
    supportsRiskLevel: false,
    pngIcon: 'risk.png',
    diagrams: ['threat', 'treatment'],
  },
  unwanted_incident: {
    type: 'unwanted_incident',
    name: 'Unwanted Incident',
    category: 'Scenarios & Incidents',
    description: 'Unwanted event that harms one or more assets',
    defaultLabel: 'Unwanted incident',
    width: 168,
    height: 84,
    shape: 'rect',
    supportsLikelihood: true,
    supportsRiskLevel: false,
    pngIcon: 'unwanted-incident.png',
    diagrams: ['threat', 'treatment'],
  },
  risk: {
    type: 'risk',
    name: 'Risk',
    category: 'Risks',
    description: 'Explicit risk with an assigned risk level',
    defaultLabel: 'Risk',
    width: 152,
    height: 78,
    shape: 'risk',
    supportsLikelihood: true,
    supportsRiskLevel: true,
    pngIcon: 'risk.png',
    diagrams: ['risk', 'treatment_overview'],
  },
  treatment: {
    type: 'treatment',
    name: 'Treatment Scenario',
    category: 'Treatments',
    description: 'Mitigating measure to reduce likelihood or impact',
    defaultLabel: 'Treatment',
    width: 164,
    height: 72,
    shape: 'treatment',
    supportsLikelihood: false,
    supportsRiskLevel: false,
    pngIcon: 'treatment.png',
    diagrams: ['treatment', 'treatment_overview'],
  },
});

const THREAT_NODE_SET = new Set(['threat_deliberate', 'threat_accidental', 'threat_non_human']);
const ASSET_NODE_SET = new Set(['asset_direct', 'asset_indirect']);

export function isThreatType(type) {
  return THREAT_NODE_SET.has(type);
}

export function isAssetType(type) {
  return ASSET_NODE_SET.has(type);
}

export function validateRelation(diagramType, sourceType, targetType) {
  if (sourceType === 'party' || targetType === 'party') {
    return { valid: false, reason: 'A Party/Stakeholder forms the frame and cannot have direct arrows.' };
  }

  if (diagramType === 'asset') {
    if (isAssetType(sourceType) && isAssetType(targetType)) {
      return { valid: true, relationType: 'harms' };
    }
    return { valid: false, reason: 'In an Asset Diagram, only assets may be connected to each other (harm relation).' };
  }

  if (sourceType === 'treatment') {
    const allowedTargets = new Set([
      'threat_deliberate',
      'threat_accidental',
      'threat_non_human',
      'threat_scenario',
      'unwanted_incident',
      'risk',
    ]);
    if (allowedTargets.has(targetType)) {
      return { valid: true, relationType: 'treats' };
    }
    return { valid: false, reason: 'A Treatment may only point to a threat, scenario, incident, or risk.' };
  }

  if (isThreatType(sourceType)) {
    if (targetType === 'threat_scenario' || targetType === 'unwanted_incident' || targetType === 'risk') {
      return { valid: true, relationType: 'initiates' };
    }
    return { valid: false, reason: 'A threat can only initiate a threat scenario, unwanted incident, or risk.' };
  }

  if (sourceType === 'threat_scenario') {
    if (targetType === 'threat_scenario' || targetType === 'unwanted_incident') {
      return { valid: true, relationType: 'leads_to' };
    }
    return { valid: false, reason: 'A threat scenario leads to another threat scenario or an unwanted incident.' };
  }

  if (sourceType === 'unwanted_incident' || sourceType === 'risk') {
    if (isAssetType(targetType)) {
      return { valid: true, relationType: 'impacts' };
    }
    if (sourceType === 'unwanted_incident' && targetType === 'unwanted_incident') {
      return { valid: true, relationType: 'leads_to' };
    }
    return { valid: false, reason: 'An unwanted incident or risk points to an asset (or another incident).' };
  }

  return { valid: false, reason: `Relation from ${sourceType} to ${targetType} is not allowed in CORAS.` };
}

export function getPaletteForDiagram(diagramType) {
  return Object.values(NODE_TYPES).filter((spec) => spec.diagrams.includes(diagramType));
}
