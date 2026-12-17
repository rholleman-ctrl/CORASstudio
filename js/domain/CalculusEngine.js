/**
 * @fileoverview CORAS Calculus consistentiechecker en risico-extractor.
 * Gebaseerd op Sectie 3 & 5 van Solhaug & Stølen (ICOSSAR 2013).
 */
import {
  parseLikelihood,
  multiplyIntervals,
  combineIncomingIntervals,
  intervalsOverlap,
  formatInterval,
} from './LikelihoodParser.js';
import { isThreatType, isAssetType } from '../config/corasSpec.js';

export function analyzeDiagram(diagram, scale, { isComplete = true } = {}) {
  const checks = [];
  const risks = extractRiskSummary(diagram);

  if (diagram.type !== 'threat' && diagram.type !== 'treatment') {
    return {
      applicable: false,
      isComplete,
      checks: [],
      inconsistentCount: 0,
      noteCount: 0,
      consistentCount: 0,
      risks,
    };
  }

  for (const node of diagram.nodes) {
    if (node.type !== 'threat_scenario' && node.type !== 'unwanted_incident') {
      continue;
    }

    const incoming = diagram
      .getIncomingEdges(node.id)
      .filter((e) => e.relationType === 'initiates' || e.relationType === 'leads_to');

    if (incoming.length === 0) continue;

    const assigned = parseLikelihood(node.likelihood, scale);
    const pathIntervals = [];
    const formulaParts = [];
    let allPathsComputable = true;

    for (const edge of incoming) {
      const source = diagram.getNode(edge.sourceId);
      if (!source) continue;

      if (isThreatType(source.type)) {
        const edgeFreq = parseLikelihood(edge.likelihood, scale);
        if (edgeFreq) {
          pathIntervals.push(edgeFreq);
          formulaParts.push(`${source.label}(${edge.likelihood})`);
        } else {
          allPathsComputable = false;
        }
      } else {
        const srcLik = parseLikelihood(source.likelihood, scale);
        if (!srcLik) {
          allPathsComputable = false;
          continue;
        }
        const edgeProb = parseLikelihood(edge.likelihood, scale);
        if (edgeProb) {
          pathIntervals.push(multiplyIntervals(srcLik, edgeProb));
          formulaParts.push(`${source.likelihood} × ${edge.likelihood}`);
        } else {
          const implicitProb = { kind: 'probability', min: 0, max: 1, maxOpen: false, raw: '[0,1]' };
          pathIntervals.push(multiplyIntervals(srcLik, implicitProb));
          formulaParts.push(`${source.likelihood} × [0..1]`);
        }
      }
    }

    if (!allPathsComputable || pathIntervals.length === 0) {
      continue;
    }

    const expected = combineIncomingIntervals(pathIntervals);
    const formula = `${formulaParts.join(' ⊕ ')} = ${formatInterval(expected)}`;

    if (!assigned) {
      checks.push({
        nodeId: node.id,
        nodeLabel: node.label,
        status: 'incomplete_note',
        expectedText: formatInterval(expected),
        assignedText: 'not set',
        formula,
        message: `No likelihood assigned to "${node.label}". Based on incoming paths, ${formatInterval(expected)} is derived.`,
      });
      continue;
    }

    const overlaps = intervalsOverlap(expected, assigned);
    if (overlaps) {
      checks.push({
        nodeId: node.id,
        nodeLabel: node.label,
        status: 'consistent',
        expectedText: formatInterval(expected),
        assignedText: `${node.likelihood} (${formatInterval(assigned)})`,
        formula,
        message: `Consistent: assigned value (${node.likelihood}) fits within calculated range ${formatInterval(expected)}.`,
      });
    } else if (!isComplete && assigned.min > expected.max) {
      checks.push({
        nodeId: node.id,
        nodeLabel: node.label,
        status: 'incomplete_note',
        expectedText: formatInterval(expected),
        assignedText: `${node.likelihood} (${formatInterval(assigned)})`,
        formula,
        message: `Consistent under incomplete assumption: assigned (${node.likelihood}) is higher than calculated (${formatInterval(expected)}), indicating additional unmodeled sources.`,
      });
    } else {
      checks.push({
        nodeId: node.id,
        nodeLabel: node.label,
        status: 'inconsistent',
        expectedText: formatInterval(expected),
        assignedText: `${node.likelihood} (${formatInterval(assigned)})`,
        formula,
        message: `Inconsistency detected: incoming paths yield ${formatInterval(expected)}, but "${node.label}" has ${node.likelihood} (${formatInterval(assigned)}). Check assumptions or missing paths.`,
      });
    }
  }

  return {
    applicable: true,
    isComplete,
    checks,
    inconsistentCount: checks.filter((c) => c.status === 'inconsistent').length,
    noteCount: checks.filter((c) => c.status === 'incomplete_note').length,
    consistentCount: checks.filter((c) => c.status === 'consistent').length,
    risks,
  };
}

export function extractRiskSummary(diagram) {
  const rows = [];
  for (const node of diagram.nodes) {
    if (node.type === 'unwanted_incident' || node.type === 'risk') {
      const impactEdges = diagram.getOutgoingEdges(node.id).filter((e) => {
        const target = diagram.getNode(e.targetId);
        return target && isAssetType(target.type);
      });

      if (impactEdges.length === 0) {
        rows.push({
          nodeId: node.id,
          name: node.label,
          likelihood: node.likelihood || '—',
          asset: '(no asset linked)',
          consequence: node.riskLevel || '—',
        });
      } else {
        for (const edge of impactEdges) {
          const asset = diagram.getNode(edge.targetId);
          rows.push({
            nodeId: node.id,
            name: node.label,
            likelihood: node.likelihood || '—',
            asset: asset.label,
            consequence: edge.consequence || node.riskLevel || '—',
          });
        }
      }
    }
  }
  return rows;
}
