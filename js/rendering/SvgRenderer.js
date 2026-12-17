/**
 * @fileoverview Declaratieve SVG-renderer voor het actieve CORAS-diagram.
 */
import {
  renderGlyph,
  renderVulnerabilityGlyph,
  svgWarningTriangle,
  svgYellowBurst,
  svgWrench,
} from './IconRegistry.js';

export class SvgRenderer {
  constructor(svgEl) {
    this.svg = svgEl;
    this.defs = svgEl.querySelector('#canvas-defs');
    this.viewportGroup = svgEl.querySelector('#viewport-group');
    this.layerGrid = svgEl.querySelector('#layer-grid');
    this.layerFrames = svgEl.querySelector('#layer-frames');
    this.layerEdges = svgEl.querySelector('#layer-edges');
    this.layerNodes = svgEl.querySelector('#layer-nodes');
    this.layerOverlay = svgEl.querySelector('#layer-overlay');

    this._initDefs();
  }

  _getThemePalette(isDark) {
    return isDark
      ? {
          grid: '#1e293b',
          arrow: '#cbd5e1',
          frameFill: '#111827',
          frameStroke: '#475569',
          canvasText: '#f1f5f9',
          nodeText: '#0f172a',
          nodeBadge: '#1e3a8a',
          edgePillBg: '#1e293b',
          edgePillBorder: '#475569',
          edgePillText: '#f1f5f9',
        }
      : {
          grid: '#e2e8f0',
          arrow: '#1e293b',
          frameFill: '#ffffff',
          frameStroke: '#334155',
          canvasText: '#0f172a',
          nodeText: '#0f172a',
          nodeBadge: '#1e3a8a',
          edgePillBg: '#ffffff',
          edgePillBorder: '#e2e8f0',
          edgePillText: '#0f172a',
        };
  }

  _initDefs(isDark = false) {
    const p = this._getThemePalette(isDark);
    this.defs.innerHTML = `
      <pattern id="coras-grid-pattern" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M 20 0 L 0 0 0 20" fill="none" stroke="${p.grid}" stroke-width="0.7" />
      </pattern>
      <marker id="arrow-default" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 L 2.5 5 z" fill="${p.arrow}" />
      </marker>
      <marker id="arrow-selected" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 L 2.5 5 z" fill="#2563eb" />
      </marker>
      <marker id="arrow-treatment" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 L 2.5 5 z" fill="#15803d" />
      </marker>
    `;
  }

  applyViewport(viewport, showGrid = true) {
    this.viewportGroup.setAttribute(
      'transform',
      `translate(${viewport.x}, ${viewport.y}) scale(${viewport.zoom})`
    );
    this.layerGrid.innerHTML = showGrid
      ? `<rect x="-3000" y="-3000" width="6000" height="6000" fill="url(#coras-grid-pattern)" pointer-events="none"/>`
      : '';
  }

  render(store) {
    const isDark = store.theme === 'dark';
    const p = this._getThemePalette(isDark);
    this._initDefs(isDark);

    const diagram = store.activeDiagram;
    this.applyViewport(store.viewport, store.snapToGrid);

    this.layerFrames.innerHTML = this._renderPartyFrame(diagram, p);
    this.layerEdges.innerHTML = diagram.edges
      .map((edge) => this._renderEdge(edge, diagram, store, p))
      .join('');
    this.layerNodes.innerHTML = diagram.nodes
      .map((node) => this._renderNode(node, store, p))
      .join('');
  }

  renderRubberBand(fromPos, toPos) {
    if (!fromPos || !toPos) {
      this.layerOverlay.innerHTML = '';
      return;
    }
    this.layerOverlay.innerHTML = `
      <line x1="${fromPos.x}" y1="${fromPos.y}" x2="${toPos.x}" y2="${toPos.y}"
            stroke="#2563eb" stroke-width="2" stroke-dasharray="6 4"
            marker-end="url(#arrow-selected)" pointer-events="none" />
    `;
  }

  clearOverlay() {
    this.layerOverlay.innerHTML = '';
  }

  _renderPartyFrame(diagram, p) {
    if (diagram.type !== 'asset') return '';
    const party = diagram.nodes.find((n) => n.type === 'party');
    if (!party) return '';

    const others = diagram.nodes.filter((n) => n.id !== party.id);
    const minX = Math.min(party.x - 68, ...others.map((n) => n.x - 95));
    const minY = Math.min(party.y - 68, ...others.map((n) => n.y - 80));
    const maxX = Math.max(party.x + 260, ...others.map((n) => n.x + 95));
    const maxY = Math.max(party.y + 200, ...others.map((n) => n.y + 85));

    const w = Math.max(420, maxX - minX);
    const h = Math.max(300, maxY - minY);
    const boxW = Math.min(150, Math.max(120, party.x - minX + 75));
    const boxH = Math.min(148, Math.max(120, party.y - minY + 75));

    return `
      <g class="asset-party-frame" pointer-events="none">
        <rect x="${minX}" y="${minY}" width="${w}" height="${h}" rx="28" ry="28"
              fill="${p.frameFill}" fill-opacity="0.78" stroke="${p.frameStroke}" stroke-width="1.6"/>
        <path d="M ${minX} ${minY + boxH} L ${minX + boxW} ${minY + boxH} L ${minX + boxW} ${minY}"
              fill="none" stroke="${p.frameStroke}" stroke-width="1.4"/>
      </g>
    `;
  }

  _renderNode(node, store, p) {
    const isSelected = store.selection?.kind === 'node' && store.selection.id === node.id;
    const isConnectSrc = store.connectSourceId === node.id;
    const isAfter = node.changeMode === 'after';
    const isDouble = node.changeMode === 'after' || node.changeMode === 'before-after';
    const backFill = isAfter ? '#111827' : '#ffffff';
    const dashAttr = isAfter ? 'stroke-dasharray="5 3"' : '';
    const riskBadgeColor = {
      Low: '#16a34a',
      Medium: '#d97706',
      High: '#dc2626',
      Critical: '#7f1d1d',
    }[node.riskLevel] || '#475569';

    let shapeMarkup = '';

    if (node.type === 'threat_scenario') {
      const rx = node.width / 2;
      const ry = node.height / 2;
      const lik = node.getFormattedLikelihood();
      const lines = wrapText(node.label, Math.max(16, Math.floor(node.width / 8.5)));
      if (lik) lines.push(lik);

      shapeMarkup = `
        ${isDouble ? `<ellipse cx="-5" cy="-4" rx="${rx}" ry="${ry}" fill="${backFill}" stroke="#111827" stroke-width="1.4" opacity="0.9"/>` : ''}
        <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="#ffffff" stroke="#111827" stroke-width="1.7" ${dashAttr}/>
        ${isDouble ? `<g transform="translate(-4, -3)">${svgWarningTriangle(0, -ry + 2, 0.9, backFill, '#111827')}</g>` : ''}
        ${svgWarningTriangle(0, -ry + 2, 0.9)}
        ${renderMultilineText(lines, 0, 2, 12.5, lik ? lines.length - 1 : -1)}
      `;
    } else if (node.type === 'unwanted_incident') {
      const hw = node.width / 2;
      const hh = node.height / 2;
      const lik = node.getFormattedLikelihood();
      const lines = wrapText(node.label, Math.max(16, Math.floor(node.width / 8.2)));
      if (lik) lines.push(lik);

      shapeMarkup = `
        ${isDouble ? `<rect x="${-hw - 5}" y="${-hh - 4}" width="${node.width}" height="${node.height}" fill="${backFill}" stroke="#111827" stroke-width="1.4"/>` : ''}
        <rect x="${-hw}" y="${-hh}" width="${node.width}" height="${node.height}" fill="#ffffff" stroke="#111827" stroke-width="1.7" ${dashAttr}/>
        ${svgYellowBurst(hw - 4, -hh + 2, 0.95)}
        ${renderMultilineText(lines, 0, 2, 12.5, lik ? lines.length - 1 : -1)}
      `;
    } else if (node.type === 'risk') {
      const hw = node.width / 2;
      const hh = node.height / 2;
      const lines = wrapText(node.label, 18);
      shapeMarkup = `
        ${isDouble ? `<rect x="${-hw - 5}" y="${-hh - 4}" width="${node.width}" height="${node.height}" rx="12" fill="${backFill}" stroke="#111827" stroke-width="1.4"/>` : ''}
        <rect x="${-hw}" y="${-hh}" width="${node.width}" height="${node.height}" rx="12" fill="#fff5f5" stroke="#b91c1c" stroke-width="1.8" ${dashAttr}/>
        ${svgWarningTriangle(-hw + 14, -hh + 4, 0.95)}
        ${renderMultilineText(lines, 0, -4, 12.5, -1)}
        <rect x="-34" y="${hh - 21}" width="68" height="16" rx="8" fill="${riskBadgeColor}"/>
        <text x="0" y="${hh - 9.5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffffff" font-family="Inter, sans-serif">${escapeXml(node.riskLevel || 'Risk')}</text>
      `;
    } else if (node.type === 'treatment') {
      const hw = node.width / 2;
      const hh = node.height / 2;
      const lines = wrapText(node.label, 20);
      shapeMarkup = `
        <rect x="${-hw}" y="${-hh}" width="${node.width}" height="${node.height}" rx="12"
              fill="#f0fdf4" stroke="#15803d" stroke-width="1.8" stroke-dasharray="6 3"/>
        ${svgWrench(hw - 6, -hh + 4, 0.85)}
        ${renderMultilineText(lines, 0, 2, 12, -1)}
      `;
    } else {
      const lines = wrapText(node.label, 18);
      shapeMarkup = `
        <g transform="translate(0, -10)">
          ${renderGlyph(node.type, { iconStyle: store.iconStyle, changeMode: node.changeMode, scale: 1, isDark: store.theme === 'dark' })}
        </g>
        ${renderMultilineText(lines, 0, 32, 12.5, -1, 'top', p.canvasText)}
      `;
    }

    const hw = node.width / 2 + 7;
    const hh = node.height / 2 + 7;
    const selRing = isSelected || isConnectSrc
      ? `<rect x="${-hw}" y="${-hh}" width="${hw * 2}" height="${hh * 2}" rx="10"
               fill="none" stroke="${isConnectSrc ? '#0ea5e9' : '#2563eb'}"
               stroke-width="2" stroke-dasharray="5 3" pointer-events="none"/>`
      : '';

    const handle = node.type !== 'party'
      ? `<circle class="connect-handle" data-connect-from="${node.id}" cx="${node.width / 2 + 2}" cy="0" r="6"
                 fill="#2563eb" stroke="#ffffff" stroke-width="2">
           <title>Sleep om te verbinden</title>
         </circle>`
      : '';

    return `
      <g class="coras-node ${isSelected ? 'selected' : ''}" data-node-id="${node.id}" transform="translate(${node.x}, ${node.y})">
        ${selRing}
        ${shapeMarkup}
        ${handle}
      </g>
    `;
  }

  _renderEdge(edge, diagram, store, p) {
    const src = diagram.getNode(edge.sourceId);
    const tgt = diagram.getNode(edge.targetId);
    if (!src || !tgt) return '';

    const isSelected = store.selection?.kind === 'edge' && store.selection.id === edge.id;
    const isTreatment = edge.relationType === 'treats';
    const isDashed = isTreatment || edge.changeMode === 'after';

    const start = computeBoundaryPoint(src, tgt.x, tgt.y);
    const end = computeBoundaryPoint(tgt, src.x, src.y);

    const midX = (start.x + end.x) / 2;
    const midY = (start.y + end.y) / 2;

    const strokeColor = isSelected ? '#2563eb' : (isTreatment ? '#15803d' : p.arrow);
    const marker = isSelected ? 'url(#arrow-selected)' : (isTreatment ? 'url(#arrow-treatment)' : 'url(#arrow-default)');

    let vulnMarkup = '';
    if (edge.vulnerability) {
      const vulnLines = wrapText(edge.vulnerability, 16);
      vulnMarkup = `
        <g transform="translate(${midX}, ${midY})" class="edge-vulnerability" pointer-events="none">
          ${renderVulnerabilityGlyph(store.iconStyle, edge.vulnerabilityChangeMode)}
          ${renderMultilineText(vulnLines, 0, 29, 11.5, -1, 'top', p.canvasText)}
        </g>
      `;
    }

    const ann = edge.getAnnotationText();
    let annMarkup = '';
    if (ann) {
      const t = edge.vulnerability ? 0.28 : 0.48;
      const ax = start.x + (end.x - start.x) * t;
      const ay = start.y + (end.y - start.y) * t - 10;
      const padW = Math.max(26, ann.length * 7 + 10);
      annMarkup = `
        <g transform="translate(${ax}, ${ay})" pointer-events="none">
          <rect x="${-padW / 2}" y="-10" width="${padW}" height="18" rx="4" fill="${p.edgePillBg}" fill-opacity="0.94" stroke="${p.edgePillBorder}" stroke-width="0.8"/>
          <text x="0" y="3" text-anchor="middle" font-size="11.5" font-weight="600" fill="${p.edgePillText}" font-family="Inter, sans-serif">${escapeXml(ann)}</text>
        </g>
      `;
    }

    return `
      <g class="coras-edge ${isSelected ? 'selected' : ''}" data-edge-id="${edge.id}">
        <line class="coras-edge-hit" x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" data-edge-id="${edge.id}"/>
        <line class="coras-edge-line" x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}"
              stroke="${strokeColor}" stroke-width="1.8"
              ${isDashed ? 'stroke-dasharray="6 4"' : ''}
              marker-end="${marker}"/>
        ${vulnMarkup}
        ${annMarkup}
      </g>
    `;
  }
}

function computeBoundaryPoint(node, tx, ty) {
  const dx = tx - node.x;
  const dy = ty - node.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return { x: node.x, y: node.y };

  if (node.type === 'threat_scenario') {
    const rx = node.width / 2 + 2;
    const ry = node.height / 2 + 2;
    const scale = 1 / Math.hypot(dx / rx, dy / ry);
    return { x: node.x + dx * scale, y: node.y + dy * scale };
  }

  const hw = (node.type === 'unwanted_incident' || node.type === 'risk' || node.type === 'treatment')
    ? node.width / 2 + 2
    : 32;
  const hh = (node.type === 'unwanted_incident' || node.type === 'risk' || node.type === 'treatment')
    ? node.height / 2 + 2
    : 32;

  const sx = Math.abs(dx) > 0.001 ? hw / Math.abs(dx) : Infinity;
  const sy = Math.abs(dy) > 0.001 ? hh / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy);
  return { x: node.x + dx * s, y: node.y + dy * s };
}

function wrapText(text, maxChars) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    if ((current + ' ' + words[i]).length <= maxChars) {
      current += ' ' + words[i];
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function renderMultilineText(lines, cx, cy, fontSize, boldIdx = -1, align = 'middle', textColor = '#0f172a') {
  const lineHeight = fontSize * 1.25;
  const startY = align === 'top'
    ? cy
    : cy - ((lines.length - 1) * lineHeight) / 2;

  const tspans = lines.map((line, i) => {
    const y = startY + i * lineHeight;
    const isBadge = i === boldIdx;
    return `<tspan x="${cx}" y="${y}" font-weight="${isBadge ? '700' : '500'}" fill="${isBadge ? '#1e3a8a' : textColor}">${escapeXml(line)}</tspan>`;
  }).join('');

  return `<text text-anchor="middle" font-size="${fontSize}" font-family="Inter, Arial, sans-serif" pointer-events="none">${tspans}</text>`;
}

export function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
