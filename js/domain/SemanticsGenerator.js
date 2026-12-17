/**
 * @fileoverview Schematische vertaling van CORAS-diagrammen naar gestructureerd
 * Nederlands of Engels proza (conform Sectie 4.3 van Solhaug & Stølen, 2013).
 */

const CHANGE_LABEL = {
  nl: {
    before: '[vervalt na wijziging] ',
    after: '[nieuw na wijziging] ',
    'before-after': '[gewijzigd] ',
    standard: '',
  },
  en: {
    before: '[before change] ',
    after: '[after change] ',
    'before-after': '[modified] ',
    standard: '',
  },
};

export function generateSemantics(diagram, lang = 'nl') {
  const statements = [];
  const prefixOf = (mode) => CHANGE_LABEL[lang]?.[mode || 'standard'] || '';

  const parties = diagram.nodes.filter((n) => n.type === 'party');
  const directAssets = diagram.nodes.filter((n) => n.type === 'asset_direct');
  const indirectAssets = diagram.nodes.filter((n) => n.type === 'asset_indirect');

  if (parties.length > 0 && (directAssets.length > 0 || indirectAssets.length > 0)) {
    const partyNames = parties.map((p) => p.label).join(', ');
    if (directAssets.length > 0) {
      const names = directAssets.map((a) => `"${a.label}"`).join(', ');
      statements.push(
        lang === 'nl'
          ? `Belanghebbende "${partyNames}" kent waarde toe aan de directe assets: ${names}.`
          : `Party "${partyNames}" assigns value to the direct assets: ${names}.`
      );
    }
    if (indirectAssets.length > 0) {
      const names = indirectAssets.map((a) => `"${a.label}"`).join(', ');
      statements.push(
        lang === 'nl'
          ? `De indirecte asset(s) ${names} worden uitsluitend geschaad via schade aan andere assets.`
          : `The indirect asset(s) ${names} are harmed only via harm to other assets.`
      );
    }
  }

  for (const edge of diagram.edges) {
    const src = diagram.getNode(edge.sourceId);
    const tgt = diagram.getNode(edge.targetId);
    if (!src || !tgt) continue;

    const pfx = prefixOf(edge.changeMode);
    const ann = edge.getAnnotationText();
    const vulnText = edge.vulnerability
      ? (lang === 'nl'
        ? ` door misbruik van kwetsbaarheid "${edge.vulnerability}"`
        : ` by exploiting vulnerability "${edge.vulnerability}"`)
      : '';

    if (edge.relationType === 'harms') {
      statements.push(
        lang === 'nl'
          ? `${pfx}Schade aan asset "${src.label}" kan leiden tot schade aan asset "${tgt.label}".`
          : `${pfx}Harm to asset "${src.label}" may cause harm to asset "${tgt.label}".`
      );
    } else if (edge.relationType === 'initiates') {
      const freq = ann
        ? (lang === 'nl' ? ` met frequentie ${ann}` : ` with frequency ${ann}`)
        : '';
      statements.push(
        lang === 'nl'
          ? `${pfx}Dreiging "${src.label}" initieert "${tgt.label}"${vulnText}${freq}.`
          : `${pfx}Threat "${src.label}" initiates "${tgt.label}"${vulnText}${freq}.`
      );
    } else if (edge.relationType === 'leads_to') {
      const prob = ann
        ? (lang === 'nl' ? ` met conditionele kans ${ann}` : ` with conditional likelihood ${ann}`)
        : '';
      statements.push(
        lang === 'nl'
          ? `${pfx}"${src.label}" leidt tot "${tgt.label}"${vulnText}${prob}.`
          : `${pfx}"${src.label}" leads to "${tgt.label}"${vulnText}${prob}.`
      );
    } else if (edge.relationType === 'impacts') {
      const cons = ann
        ? (lang === 'nl' ? ` met consequentie "${ann}"` : ` with consequence "${ann}"`)
        : '';
      const lik = src.getFormattedLikelihood();
      const likPart = lik
        ? (lang === 'nl' ? ` (kans ${lik})` : ` (likelihood ${lik})`)
        : '';
      statements.push(
        lang === 'nl'
          ? `${pfx}"${src.label}"${likPart} schaadt asset "${tgt.label}"${cons}.`
          : `${pfx}"${src.label}"${likPart} harms asset "${tgt.label}"${cons}.`
      );
    } else if (edge.relationType === 'treats') {
      statements.push(
        lang === 'nl'
          ? `${pfx}Maatregel "${src.label}" mitigeert "${tgt.label}".`
          : `${pfx}Treatment "${src.label}" mitigates "${tgt.label}".`
      );
    }
  }

  for (const node of diagram.nodes) {
    if (node.type === 'risk' && node.riskLevel) {
      const pfx = prefixOf(node.changeMode);
      statements.push(
        lang === 'nl'
          ? `${pfx}Risico "${node.label}" heeft risiconiveau "${node.riskLevel}".`
          : `${pfx}Risk "${node.label}" is assigned risk level "${node.riskLevel}".`
      );
    }
  }

  return statements;
}
