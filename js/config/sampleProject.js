/**
 * @fileoverview Vooraf geladen CORAS-voorbeeldproject "Online Store",
 * gebaseerd op Figure 1 & Figure 2 uit Solhaug & Stølen (ICOSSAR 2013).
 */
import { DEFAULT_LIKELIHOOD_SCALE, DIAGRAM_TYPES } from './corasSpec.js';

export function createEmptyProject(title = 'Nieuw CORAS Project') {
  const diagrams = {};
  for (const dt of DIAGRAM_TYPES) {
    diagrams[dt.id] = { type: dt.id, nodes: [], edges: [] };
  }
  return {
    schemaVersion: '2.0',
    title,
    likelihoodScale: DEFAULT_LIKELIHOOD_SCALE.map((s) => ({ ...s })),
    diagrams,
  };
}

export function createSampleProject() {
  return {
    schemaVersion: '2.0',
    title: 'Online Store — ICOSSAR 2013',
    likelihoodScale: DEFAULT_LIKELIHOOD_SCALE.map((s) => ({ ...s })),
    diagrams: {
      asset: {
        type: 'asset',
        nodes: [
          { id: 'a_party', type: 'party', label: 'Service provider', x: 165, y: 150, width: 110, height: 110 },
          { id: 'a_reputation', type: 'asset_indirect', label: 'Reputation', x: 460, y: 185 },
          { id: 'a_service', type: 'asset_direct', label: 'Service provisioning', x: 250, y: 380 },
          { id: 'a_security', type: 'asset_direct', label: 'Security', x: 460, y: 380 },
          { id: 'a_compliance', type: 'asset_direct', label: 'Compliance', x: 670, y: 380 },
        ],
        edges: [
          { id: 'ae_1', sourceId: 'a_security', targetId: 'a_service', relationType: 'harms' },
          { id: 'ae_2', sourceId: 'a_security', targetId: 'a_compliance', relationType: 'harms' },
          { id: 'ae_3', sourceId: 'a_service', targetId: 'a_reputation', relationType: 'harms' },
          { id: 'ae_4', sourceId: 'a_compliance', targetId: 'a_reputation', relationType: 'harms' },
        ],
      },
      threat: {
        type: 'threat',
        nodes: [
          { id: 't_hacker', type: 'threat_deliberate', label: 'Hacker', x: 85, y: 145 },
          { id: 't_employee', type: 'threat_accidental', label: 'Employee', x: 85, y: 390 },
          {
            id: 'ts_web',
            type: 'threat_scenario',
            label: 'Malcode introduced by hacker via web application',
            x: 345,
            y: 145,
            width: 185,
            height: 108,
            likelihood: 'unlikely',
          },
          {
            id: 'ts_disclosure',
            type: 'threat_scenario',
            label: 'Disclosure of customer data',
            x: 615,
            y: 145,
            width: 162,
            height: 92,
            likelihood: 'rare',
          },
          {
            id: 'ts_email',
            type: 'threat_scenario',
            label: 'Malcode introduced by adversary via email',
            x: 345,
            y: 390,
            width: 175,
            height: 102,
            likelihood: '20:1y',
          },
          {
            id: 'ts_virus',
            type: 'threat_scenario',
            label: 'Virus attack on DBs',
            x: 645,
            y: 390,
            width: 158,
            height: 90,
            likelihood: '2:1y',
          },
          {
            id: 'ui_pii',
            type: 'unwanted_incident',
            label: 'Leakage of personally identifiable information',
            x: 870,
            y: 145,
            width: 180,
            height: 92,
            likelihood: 'rare',
          },
          {
            id: 'ui_down',
            type: 'unwanted_incident',
            label: 'Online store down due to virus attack on DBs',
            x: 870,
            y: 390,
            width: 180,
            height: 92,
            likelihood: '5:10y',
          },
          { id: 'ta_compliance', type: 'asset_direct', label: 'Compliance', x: 1125, y: 95 },
          { id: 'ta_security', type: 'asset_direct', label: 'Security', x: 1125, y: 225 },
          { id: 'ta_service', type: 'asset_direct', label: 'Service provisioning', x: 1125, y: 390 },
        ],
        edges: [
          { id: 'te_1', sourceId: 't_hacker', targetId: 'ts_web', relationType: 'initiates', vulnerability: 'Use of web application' },
          { id: 'te_2', sourceId: 'ts_web', targetId: 'ts_disclosure', relationType: 'leads_to' },
          { id: 'te_3', sourceId: 'ts_disclosure', targetId: 'ui_pii', relationType: 'leads_to', likelihood: '0.5' },
          { id: 'te_4', sourceId: 'ts_web', targetId: 'ts_virus', relationType: 'leads_to' },
          { id: 'te_5', sourceId: 't_employee', targetId: 'ts_email', relationType: 'initiates', likelihood: '5:1y', vulnerability: 'Policy breach' },
          { id: 'te_6', sourceId: 'ts_email', targetId: 'ts_virus', relationType: 'leads_to', vulnerability: 'Insufficient virus protection' },
          { id: 'te_7', sourceId: 'ts_virus', targetId: 'ui_down', relationType: 'leads_to', likelihood: '0.2' },
          { id: 'te_8', sourceId: 'ui_pii', targetId: 'ta_compliance', relationType: 'impacts', consequence: 'major' },
          { id: 'te_9', sourceId: 'ui_pii', targetId: 'ta_security', relationType: 'impacts', consequence: 'high' },
          { id: 'te_10', sourceId: 'ui_down', targetId: 'ta_service', relationType: 'impacts', consequence: 'high' },
        ],
      },
      risk: {
        type: 'risk',
        nodes: [
          { id: 'r_hacker', type: 'threat_deliberate', label: 'Hacker', x: 120, y: 165 },
          { id: 'r_employee', type: 'threat_accidental', label: 'Employee', x: 120, y: 375 },
          { id: 'r_1', type: 'risk', label: 'R1: PII leakage (GDPR)', x: 460, y: 115, likelihood: 'rare', riskLevel: 'High' },
          { id: 'r_2', type: 'risk', label: 'R2: Customer data breach', x: 460, y: 245, likelihood: 'rare', riskLevel: 'High' },
          { id: 'r_3', type: 'risk', label: 'R3: Online store downtime', x: 460, y: 375, likelihood: '4:10y', riskLevel: 'Medium' },
          { id: 'ra_comp', type: 'asset_direct', label: 'Compliance', x: 820, y: 115 },
          { id: 'ra_sec', type: 'asset_direct', label: 'Security', x: 820, y: 245 },
          { id: 'ra_serv', type: 'asset_direct', label: 'Service provisioning', x: 820, y: 375 },
        ],
        edges: [
          { id: 're_1', sourceId: 'r_hacker', targetId: 'r_1', relationType: 'initiates' },
          { id: 're_2', sourceId: 'r_hacker', targetId: 'r_2', relationType: 'initiates' },
          { id: 're_3', sourceId: 'r_hacker', targetId: 'r_3', relationType: 'initiates' },
          { id: 're_4', sourceId: 'r_employee', targetId: 'r_3', relationType: 'initiates' },
          { id: 're_5', sourceId: 'r_1', targetId: 'ra_comp', relationType: 'impacts', consequence: 'major' },
          { id: 're_6', sourceId: 'r_2', targetId: 'ra_sec', relationType: 'impacts', consequence: 'high' },
          { id: 're_7', sourceId: 'r_3', targetId: 'ra_serv', relationType: 'impacts', consequence: 'high' },
        ],
      },
      treatment: {
        type: 'treatment',
        nodes: [
          { id: 'tr_hacker', type: 'threat_deliberate', label: 'Hacker', x: 90, y: 175 },
          { id: 'tr_employee', type: 'threat_accidental', label: 'Employee', x: 90, y: 405 },
          { id: 'tr_ts_web', type: 'threat_scenario', label: 'Malcode via web app', x: 350, y: 175, likelihood: 'unlikely' },
          { id: 'tr_ts_email', type: 'threat_scenario', label: 'Malcode via email', x: 350, y: 405, likelihood: '5:1y' },
          { id: 'tr_ui_pii', type: 'unwanted_incident', label: 'Leakage of PII', x: 675, y: 175, likelihood: 'rare' },
          { id: 'tr_ui_down', type: 'unwanted_incident', label: 'Online store down', x: 675, y: 405, likelihood: '4:10y' },
          { id: 'tr_a_comp', type: 'asset_direct', label: 'Compliance', x: 940, y: 175 },
          { id: 'tr_a_serv', type: 'asset_direct', label: 'Service provisioning', x: 940, y: 405 },
          { id: 'tr_m1', type: 'treatment', label: 'T1: Input validation & WAF', x: 350, y: 55 },
          { id: 'tr_m2', type: 'treatment', label: 'T2: Security awareness training', x: 185, y: 530 },
          { id: 'tr_m3', type: 'treatment', label: 'T3: Managed EDR & DB backups', x: 675, y: 530 },
        ],
        edges: [
          { id: 'tre_1', sourceId: 'tr_hacker', targetId: 'tr_ts_web', relationType: 'initiates', vulnerability: 'Use of web application' },
          { id: 'tre_2', sourceId: 'tr_ts_web', targetId: 'tr_ui_pii', relationType: 'leads_to', likelihood: '0.2' },
          { id: 'tre_3', sourceId: 'tr_employee', targetId: 'tr_ts_email', relationType: 'initiates', likelihood: '5:1y', vulnerability: 'Policy breach' },
          { id: 'tre_4', sourceId: 'tr_ts_email', targetId: 'tr_ui_down', relationType: 'leads_to', likelihood: '0.08', vulnerability: 'Insufficient virus protection' },
          { id: 'tre_5', sourceId: 'tr_ui_pii', targetId: 'tr_a_comp', relationType: 'impacts', consequence: 'major' },
          { id: 'tre_6', sourceId: 'tr_ui_down', targetId: 'tr_a_serv', relationType: 'impacts', consequence: 'high' },
          { id: 'tre_7', sourceId: 'tr_m1', targetId: 'tr_ts_web', relationType: 'treats' },
          { id: 'tre_8', sourceId: 'tr_m2', targetId: 'tr_employee', relationType: 'treats' },
          { id: 'tre_9', sourceId: 'tr_m3', targetId: 'tr_ui_down', relationType: 'treats' },
        ],
      },
      treatment_overview: {
        type: 'treatment_overview',
        nodes: [
          { id: 'to_m1', type: 'treatment', label: 'T1: Input validation & WAF', x: 165, y: 145 },
          { id: 'to_m2', type: 'treatment', label: 'T2: Security awareness training', x: 165, y: 275 },
          { id: 'to_m3', type: 'treatment', label: 'T3: Managed EDR & DB backups', x: 165, y: 405 },
          { id: 'to_r1', type: 'risk', label: 'R1: PII leakage (GDPR)', x: 500, y: 145, riskLevel: 'High' },
          { id: 'to_r2', type: 'risk', label: 'R2: Customer data breach', x: 500, y: 275, riskLevel: 'High' },
          { id: 'to_r3', type: 'risk', label: 'R3: Online store downtime', x: 500, y: 405, riskLevel: 'Medium' },
          { id: 'to_a1', type: 'asset_direct', label: 'Compliance', x: 830, y: 145 },
          { id: 'to_a2', type: 'asset_direct', label: 'Security', x: 830, y: 275 },
          { id: 'to_a3', type: 'asset_direct', label: 'Service provisioning', x: 830, y: 405 },
        ],
        edges: [
          { id: 'toe_1', sourceId: 'to_m1', targetId: 'to_r1', relationType: 'treats' },
          { id: 'toe_2', sourceId: 'to_m1', targetId: 'to_r2', relationType: 'treats' },
          { id: 'toe_3', sourceId: 'to_m2', targetId: 'to_r3', relationType: 'treats' },
          { id: 'toe_4', sourceId: 'to_m3', targetId: 'to_r3', relationType: 'treats' },
          { id: 'toe_5', sourceId: 'to_r1', targetId: 'to_a1', relationType: 'impacts', consequence: 'major' },
          { id: 'toe_6', sourceId: 'to_r2', targetId: 'to_a2', relationType: 'impacts', consequence: 'high' },
          { id: 'toe_7', sourceId: 'to_r3', targetId: 'to_a3', relationType: 'impacts', consequence: 'high' },
        ],
      },
    },
  };
}
