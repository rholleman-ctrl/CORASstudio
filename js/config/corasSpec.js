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
    description: 'Definieert belanghebbenden, directe/indirecte assets en harm-relaties.',
  },
  {
    id: 'threat',
    step: 2,
    name: 'Threat Diagram',
    shortName: 'Threats',
    description: 'Modelleert dreigingen, kwetsbaarheden, dreigingsscenario’s, ongewenste incidenten en kansen.',
  },
  {
    id: 'risk',
    step: 3,
    name: 'Risk Diagram',
    shortName: 'Risks',
    description: 'Gecomprimeerd overzicht van dreigingen, geïdentificeerde risico’s (met risiconiveau) en assets.',
  },
  {
    id: 'treatment',
    step: 4,
    name: 'Treatment Diagram',
    shortName: 'Treatments',
    description: 'Uitgebreid threat-diagram met mitigerende maatregelen op dreigingen, kwetsbaarheden of incidenten.',
  },
  {
    id: 'treatment_overview',
    step: 5,
    name: 'Treatment Overview',
    shortName: 'Overview',
    description: 'Hoog-over overzicht welke behandelingen (treatments) welke risico’s mitigeren.',
  },
]);

export const CHANGE_MODES = Object.freeze([
  { id: 'standard', label: 'Standaard (ongewijzigd)' },
  { id: 'before', label: 'Before (vervalt na wijziging)' },
  { id: 'after', label: 'After (nieuw na wijziging)' },
  { id: 'before-after', label: 'Before-After (gewijzigd)' },
]);

export const RISK_LEVELS = Object.freeze(['Low', 'Medium', 'High', 'Critical']);

export const DEFAULT_LIKELIHOOD_SCALE = Object.freeze([
  { label: 'rare', min: 0, max: 2, description: '[0, 2) per jaar' },
  { label: 'unlikely', min: 2, max: 5, description: '[2, 5) per jaar' },
  { label: 'possible', min: 5, max: 10, description: '[5, 10) per jaar' },
  { label: 'likely', min: 10, max: 20, description: '[10, 20) per jaar' },
  { label: 'certain', min: 20, max: Infinity, description: '[20, ∞) per jaar' },
]);

export const NODE_TYPES = Object.freeze({
  party: {
    type: 'party',
    name: 'Party / Stakeholder',
    category: 'Context',
    description: 'Eigenaar of belanghebbende van de assets',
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
    description: 'Direct te beschermen waarde',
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
    description: 'Asset die via schade aan andere assets wordt geraakt',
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
    category: 'Dreigingen',
    description: 'Opzettelijke menselijke dreiging (bijv. hacker)',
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
    category: 'Dreigingen',
    description: 'Onopzettelijke menselijke dreiging (bijv. medewerker)',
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
    category: 'Dreigingen',
    description: 'Niet-menselijke dreiging (bijv. malware, brand, stroomuitval)',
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
    category: 'Scenario’s & Incidenten',
    description: 'Keten van gebeurtenissen die tot een incident kan leiden',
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
    category: 'Scenario’s & Incidenten',
    description: 'Ongewenst voorval dat een of meer assets schaadt',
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
    category: 'Risico’s',
    description: 'Expliciet risico met toegekend risiconiveau',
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
    category: 'Maatregelen',
    description: 'Mitigerende maatregel om kans of impact te verlagen',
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
    return { valid: false, reason: 'Een Party/Stakeholder vormt het kader en heeft geen directe pijlen.' };
  }

  if (diagramType === 'asset') {
    if (isAssetType(sourceType) && isAssetType(targetType)) {
      return { valid: true, relationType: 'harms' };
    }
    return { valid: false, reason: 'In een Asset Diagram mogen alleen assets onderling worden verbonden (harm-relatie).' };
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
    return { valid: false, reason: 'Een Treatment mag alleen wijzen naar een dreiging, scenario, incident of risico.' };
  }

  if (isThreatType(sourceType)) {
    if (targetType === 'threat_scenario' || targetType === 'unwanted_incident' || targetType === 'risk') {
      return { valid: true, relationType: 'initiates' };
    }
    return { valid: false, reason: 'Een dreiging kan alleen een threat scenario, unwanted incident of risk initiëren.' };
  }

  if (sourceType === 'threat_scenario') {
    if (targetType === 'threat_scenario' || targetType === 'unwanted_incident') {
      return { valid: true, relationType: 'leads_to' };
    }
    return { valid: false, reason: 'Een threat scenario leidt naar een ander threat scenario of een unwanted incident.' };
  }

  if (sourceType === 'unwanted_incident' || sourceType === 'risk') {
    if (isAssetType(targetType)) {
      return { valid: true, relationType: 'impacts' };
    }
    if (sourceType === 'unwanted_incident' && targetType === 'unwanted_incident') {
      return { valid: true, relationType: 'leads_to' };
    }
    return { valid: false, reason: 'Een ongewenst incident of risico wijst naar een asset (of een ander incident).' };
  }

  return { valid: false, reason: `Relatie van ${sourceType} naar ${targetType} is niet toegestaan in CORAS.` };
}

export function getPaletteForDiagram(diagramType) {
  return Object.values(NODE_TYPES).filter((spec) => spec.diagrams.includes(diagramType));
}
