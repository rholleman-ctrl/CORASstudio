/**
 * @fileoverview Modulaire SVG-iconen voor alle officiële CORAS-constructen.
 * Ondersteunt zowel Vector SVG-iconen als de originele CORAS PNG-assets
 * én de grafische CORAS Change Modes (before, after, before-after).
 */

const PNG_BASE = './assets/icons/';

export function renderPalettePreview(nodeType, iconStyle = 'svg', isDark = false) {
  return `<svg viewBox="-32 -28 64 56" width="32" height="28" xmlns="http://www.w3.org/2000/svg">
    ${renderGlyph(nodeType, { iconStyle, scale: 0.72, forPalette: true, isDark })}
  </svg>`;
}

export function renderVulnerabilityGlyph(iconStyle = 'svg', changeMode = 'standard') {
  const layerOffset = changeMode === 'after' || changeMode === 'before-after';
  const backFill = changeMode === 'after' ? '#111827' : '#ffffff';

  if (iconStyle === 'png') {
    return `<g class="vuln-icon">
      ${layerOffset ? `<rect x="-15" y="-17" width="30" height="34" rx="5" fill="${backFill}" stroke="#111827" stroke-width="1.2" opacity="0.9"/>` : ''}
      <image href="${PNG_BASE}vulnerability.png" x="-14" y="-18" width="28" height="36" preserveAspectRatio="xMidYMid meet"/>
    </g>`;
  }

  const padlockSvg = (fill) => `
    <path d="M -8 -2 C -11 -16, 4 -22, 12 -11 L 9 -8 C 4 -15, -5 -12, -3 -2 Z"
          fill="${fill}" stroke="#111827" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M -11 -2 L 11 -2 L 11 6 C 11 13, 6 17, 0 17 C -6 17, -11 13, -11 6 Z"
          fill="${fill}" stroke="#111827" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="0" cy="4.5" r="2.3" fill="#111827"/>
    <path d="M -1.5 6.5 L 1.5 6.5 L 2.5 12.5 L -2.5 12.5 Z" fill="#111827"/>
  `;

  return `<g class="vuln-icon">
    ${layerOffset ? `<g transform="translate(-4, -3)">${padlockSvg(backFill)}</g>` : ''}
    ${padlockSvg('#c8102e')}
  </g>`;
}

export function renderGlyph(nodeType, { iconStyle = 'svg', changeMode = 'standard', scale = 1, forPalette = false, isDark = false } = {}) {
  const isDouble = changeMode === 'after' || changeMode === 'before-after';
  const backFill = changeMode === 'after' ? '#111827' : '#ffffff';
  const dashed = changeMode === 'after' ? '4 2.5' : '';

  if (iconStyle === 'png' && !forPalette) {
    const map = {
      party: 'stakeholder.png',
      asset_direct: 'asset.png',
      asset_indirect: 'asset.png',
      threat_deliberate: 'threat-human-deliberate.png',
      threat_accidental: 'threat-human-accidental.png',
      threat_non_human: 'threat-non-human.png',
      risk: 'risk.png',
      treatment: 'treatment.png',
    };
    if (map[nodeType]) {
      const opacity = nodeType === 'asset_indirect' ? '0.68' : '1';
      const darkHalo = isDark
        ? `<circle cx="0" cy="0" r="28" fill="#e2e8f0" fill-opacity="0.16"/>`
        : '';
      return `<g transform="scale(${scale})">
        ${darkHalo}
        ${isDouble ? `<rect x="-24" y="-26" width="48" height="52" rx="6" fill="${backFill}" stroke="${isDark ? '#cbd5e1' : '#111827'}" stroke-width="1.4"/>` : ''}
        <image href="${PNG_BASE}${map[nodeType]}" x="-24" y="-26" width="48" height="52" opacity="${opacity}" preserveAspectRatio="xMidYMid meet"/>
      </g>`;
    }
  }

  let body = '';
  switch (nodeType) {
    case 'party':
      body = svgParty();
      break;
    case 'asset_direct':
      body = svgAsset(false, isDouble, backFill);
      break;
    case 'asset_indirect':
      body = svgAsset(true, isDouble, backFill);
      break;
    case 'threat_deliberate':
      body = svgThreatHuman(true, isDouble, backFill, isDark);
      break;
    case 'threat_accidental':
      body = svgThreatHuman(false, isDouble, backFill, isDark);
      break;
    case 'threat_non_human':
      body = svgThreatNonHuman(isDouble, backFill, isDark);
      break;
    case 'threat_scenario':
      body = forPalette
        ? `<ellipse cx="0" cy="4" rx="26" ry="16" fill="#fff" stroke="#111827" stroke-width="1.8"/>${svgWarningTriangle(0, -14, 0.72)}`
        : svgWarningTriangle(0, 0, 1);
      break;
    case 'unwanted_incident':
      body = forPalette
        ? `<rect x="-24" y="-12" width="48" height="28" fill="#fff" stroke="#111827" stroke-width="1.8"/>${svgYellowBurst(18, -11, 0.75)}`
        : svgYellowBurst(0, 0, 1);
      break;
    case 'risk':
      body = forPalette
        ? `${svgWarningTriangle(0, 2, 1.35)}`
        : svgWarningTriangle(0, 0, 1.15);
      break;
    case 'treatment':
      body = forPalette
        ? `<rect x="-26" y="-14" width="52" height="30" rx="8" fill="#f0fdf4" stroke="#15803d" stroke-width="1.8" stroke-dasharray="4 2.5"/>${svgWrench(17, -11, 0.75)}`
        : svgWrench(0, 0, 1);
      break;
    default:
      body = `<circle cx="0" cy="0" r="16" fill="#e2e8f0" stroke="#334155" stroke-width="1.6"/>`;
  }

  return `<g transform="scale(${scale})" ${dashed ? `data-change-dashed="true"` : ''}>${body}</g>`;
}

export function svgWarningTriangle(cx = 0, cy = 0, scale = 1, fill = '#ffffff', border = '#b91c1c') {
  return `<g transform="translate(${cx}, ${cy}) scale(${scale})">
    <polygon points="0,-16 16,12 -16,12" fill="${fill}" stroke="${border}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="-1.6" y="-6.5" width="3.2" height="10" rx="1" fill="#111827"/>
    <circle cx="0" cy="7.2" r="2" fill="#111827"/>
  </g>`;
}

export function svgYellowBurst(cx = 0, cy = 0, scale = 1) {
  return `<g transform="translate(${cx}, ${cy}) scale(${scale})">
    <polygon points="0,-19 4,-7 15,-14 9,-3 20,2 8,6 15,16 3,9 0,20 -4,9 -15,15 -9,5 -20,1 -9,-4 -15,-14 -4,-7"
             fill="#fde047" stroke="#111827" stroke-width="1.5" stroke-linejoin="round"/>
  </g>`;
}

export function svgWrench(cx = 0, cy = 0, scale = 1) {
  return `<g transform="translate(${cx}, ${cy}) scale(${scale})">
    <path d="M -12 -14 C -6 -17, 1 -14, 3 -8 L 16 5 C 19 8, 19 12, 16 15 C 13 18, 9 18, 6 15 L -7 2 C -13 0, -16 -7, -13 -13 L -7 -7 L -4 -10 Z"
          fill="#4d9a2a" stroke="#111827" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="11.5" cy="10.5" r="2" fill="#ffffff" stroke="#111827" stroke-width="1.2"/>
  </g>`;
}

function svgParty() {
  return `<g>
    <circle cx="0" cy="-20" r="7.5" fill="#ffffff" stroke="#111827" stroke-width="1.8"/>
    <path d="M -13 -9 C -13 -12, 13 -12, 13 -9 L 13 7 C 13 10, 9 10, 9 7 L 9 23 C 9 26, 2 26, 2 23 L 2 9 L -2 9 L -2 23 C -2 26, -9 26, -9 23 L -9 7 C -9 10, -13 10, -13 7 Z"
          fill="#b88954" stroke="#111827" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="-3,-11 3,-11 0,2" fill="#111827"/>
    <rect x="10" y="9" width="7" height="13" rx="1" fill="#8b5e34" stroke="#111827" stroke-width="1.4"/>
  </g>`;
}

function svgAsset(indirect, isDouble, backFill) {
  const bag = (fill, dash) => `
    <path d="M -7 -17 C -10 -23, -3 -24, 0 -19 C 3 -24, 10 -23, 7 -17 L 5 -12
             C 17 -8, 22 4, 20 14 C 18 22, 10 25, 0 25 C -10 25, -18 22, -20 14 C -22 4, -17 -8, -5 -12 Z"
          fill="${fill}" stroke="#111827" stroke-width="1.8" ${dash ? 'stroke-dasharray="4 3"' : ''} stroke-linejoin="round"/>
    <rect x="-7.5" y="-14.5" width="15" height="4.2" rx="2" fill="${indirect ? '#ffffff' : '#fde047'}" stroke="#111827" stroke-width="1.3"/>
    <text x="0" y="13" text-anchor="middle" font-size="22" font-weight="700" fill="#111827" font-family="Inter, Arial, sans-serif">$</text>
  `;
  return `<g>
    ${isDouble ? `<g transform="translate(-5, -4)">${bag(backFill, false)}</g>` : ''}
    ${bag(indirect ? '#ffffff' : '#c5965f', indirect)}
  </g>`;
}

function svgThreatHuman(deliberate, isDouble, backFill, isDark = false) {
  const fill = deliberate ? '#111827' : '#ffffff';
  const outline = deliberate && isDark ? '#cbd5e1' : '#111827';
  const hornStroke = deliberate && isDark ? '#e2e8f0' : fill;
  const person = (bodyFill) => `
    ${deliberate ? `<path d="M -9 -22 C -12 -27, -10 -30, -7 -26 M 1 -22 C 4 -27, 2 -30, -1 -26" stroke="${hornStroke}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` : ''}
    <circle cx="-4" cy="-19" r="6.5" fill="${bodyFill}" stroke="${outline}" stroke-width="1.7"/>
    <path d="M -15 -9 C -15 -12, 7 -12, 7 -9 L 7 6 C 7 9, 3 9, 3 6 L 3 23 C 3 26, -3 26, -3 23 L -3 9 L -5 9 L -5 23 C -5 26, -11 26, -11 23 L -11 6 C -11 9, -15 9, -15 6 Z"
          fill="${bodyFill}" stroke="${outline}" stroke-width="1.7" stroke-linejoin="round"/>
  `;
  return `<g>
    ${isDouble ? `<g transform="translate(-5, -4)">${person(backFill)}</g>` : ''}
    ${person(fill)}
    ${svgWarningTriangle(10, -2, 0.85)}
  </g>`;
}

function svgThreatNonHuman(isDouble, backFill, isDark = false) {
  const pole = isDark ? '#cbd5e1' : '#111827';
  const flag = (fill) => `
    <line x1="-17" y1="-21" x2="-17" y2="25" stroke="${pole}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="-17" cy="-22" r="3.5" fill="#ffffff" stroke="${pole}" stroke-width="1.8"/>
    <path d="M -16 -17 C -5 -12, 6 -21, 18 -15 L 18 11 C 6 5, -5 14, -16 9 Z"
          fill="${fill}" stroke="#111827" stroke-width="1.8" stroke-linejoin="round"/>
  `;
  return `<g>
    ${isDouble ? `<g transform="translate(-5, -4)">${flag(backFill)}</g>` : ''}
    ${flag('#ffffff')}
    ${svgWarningTriangle(1, -3, 0.72)}
  </g>`;
}
