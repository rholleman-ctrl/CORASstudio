/**
 * @fileoverview Rechter Inspector-tabblad: bewerken van eigenschappen van een
 * geselecteerde node of relatie (incl. kwetsbaarheid op pijl en CORAS Change Mode).
 */
import { CHANGE_MODES, RISK_LEVELS } from '../config/corasSpec.js';
import { escapeXml } from '../rendering/SvgRenderer.js';

export class InspectorView {
  constructor(container, store) {
    this.container = container;
    this.store = store;
  }

  render() {
    const sel = this.store.selection;
    if (!sel) {
      this._renderDiagramOverview();
      return;
    }

    if (sel.kind === 'node') {
      const node = this.store.activeDiagram.getNode(sel.id);
      if (node) {
        this._renderNodeInspector(node);
        return;
      }
    }

    if (sel.kind === 'edge') {
      const edge = this.store.activeDiagram.getEdge(sel.id);
      if (edge) {
        this._renderEdgeInspector(edge);
        return;
      }
    }

    this._renderDiagramOverview();
  }

  _renderDiagramOverview() {
    const d = this.store.activeDiagram;
    const vulns = d.edges.filter((e) => e.vulnerability).length;
    this.container.innerHTML = `
      <div class="empty-state">
        <p><strong>No element selected</strong></p>
        <p>Click an element or arrow in the diagram to edit properties, likelihoods, vulnerabilities, or the <em>Change Mode</em>.</p>
        <hr style="border:none;border-top:1px solid var(--border-light);margin:14px 0;">
        <p style="margin:0;">Current diagram: <strong>${d.nodes.length}</strong> elements, <strong>${d.edges.length}</strong> relations, <strong>${vulns}</strong> vulnerabilities.</p>
      </div>
    `;
  }

  _renderNodeInspector(node) {
    const spec = node.spec;
    const changeOpts = CHANGE_MODES.map(
      (m) => `<option value="${m.id}" ${node.changeMode === m.id ? 'selected' : ''}>${m.label}</option>`
    ).join('');

    const riskOpts = RISK_LEVELS.map(
      (lvl) => `<option value="${lvl}" ${node.riskLevel === lvl ? 'selected' : ''}>${lvl}</option>`
    ).join('');

    const showLikelihoodAfter = node.changeMode === 'before-after';

    this.container.innerHTML = `
      <div class="inspector-section">
        <h3>${escapeXml(spec.name)}</h3>
        <div class="field">
          <label for="inp-node-label">Name / Label</label>
          <textarea id="inp-node-label" rows="2">${escapeXml(node.label)}</textarea>
        </div>

        ${spec.supportsLikelihood ? `
          <div class="field">
            <label for="inp-node-likelihood">${showLikelihoodAfter ? 'Likelihood / Frequency (Before)' : 'Likelihood / Frequency'}</label>
            <input id="inp-node-likelihood" type="text" value="${escapeXml(node.likelihood)}" placeholder="e.g. rare, unlikely, 2:1y, 5:10y" />
            <div class="field-hint">Supports scale values (rare, unlikely) or frequencies (20:1y, 5:10y).</div>
          </div>
          ${showLikelihoodAfter ? `
            <div class="field">
              <label for="inp-node-likelihood-after">Likelihood / Frequency (After)</label>
              <input id="inp-node-likelihood-after" type="text" value="${escapeXml(node.likelihoodAfter)}" placeholder="e.g. 20:10y or possible" />
            </div>
          ` : ''}
        ` : ''}

        ${spec.supportsRiskLevel ? `
          <div class="field">
            <label for="inp-node-risk">Risk Level</label>
            <select id="inp-node-risk">${riskOpts}</select>
          </div>
        ` : ''}
      </div>

      <div class="inspector-section">
        <h3>CORAS Change Mode</h3>
        <div class="field">
          <label for="inp-node-change">Change Status (Section 4.5)</label>
          <select id="inp-node-change">${changeOpts}</select>
        </div>
      </div>

      <div class="inspector-section">
        <h3>Size &amp; Position</h3>
        <div class="field-row">
          <div class="field">
            <label for="inp-node-w">Width</label>
            <input id="inp-node-w" type="number" min="60" max="400" value="${Math.round(node.width)}" />
          </div>
          <div class="field">
            <label for="inp-node-h">Height</label>
            <input id="inp-node-h" type="number" min="50" max="300" value="${Math.round(node.height)}" />
          </div>
        </div>
        <div class="field">
          <label for="inp-node-notes">Notes / Assumptions</label>
          <textarea id="inp-node-notes" rows="2" placeholder="Optional notes for the analysis...">${escapeXml(node.notes)}</textarea>
        </div>
      </div>

      <button id="btn-inspector-delete" class="btn btn-danger" style="width:100%;">Delete element</button>
    `;

    this._bindNodeHandlers(node.id);
  }

  _bindNodeHandlers(nodeId) {
    const bindInput = (id, prop, transform = (v) => v, rerenderInspector = false) => {
      const el = this.container.querySelector(`#${id}`);
      if (!el) return;
      el.addEventListener('change', () => {
        this.store.updateNode(nodeId, { [prop]: transform(el.value) });
        if (rerenderInspector) this.render();
      });
    };

    bindInput('inp-node-label', 'label');
    bindInput('inp-node-likelihood', 'likelihood', (v) => v.trim());
    bindInput('inp-node-likelihood-after', 'likelihoodAfter', (v) => v.trim());
    bindInput('inp-node-risk', 'riskLevel');
    bindInput('inp-node-change', 'changeMode', (v) => v, true);
    bindInput('inp-node-w', 'width', (v) => Math.max(60, Number(v) || 120));
    bindInput('inp-node-h', 'height', (v) => Math.max(50, Number(v) || 80));
    bindInput('inp-node-notes', 'notes');

    this.container.querySelector('#btn-inspector-delete')?.addEventListener('click', () => {
      this.store.deleteSelection();
    });
  }

  _renderEdgeInspector(edge) {
    const d = this.store.activeDiagram;
    const src = d.getNode(edge.sourceId);
    const tgt = d.getNode(edge.targetId);
    const isImpact = edge.relationType === 'impacts';
    const isBeforeAfter = edge.changeMode === 'before-after';
    const hasVuln = Boolean(edge.vulnerability);
    const allowVuln = edge.relationType === 'initiates' || edge.relationType === 'leads_to';

    const changeOpts = (selected) => CHANGE_MODES.map(
      (m) => `<option value="${m.id}" ${selected === m.id ? 'selected' : ''}>${m.label}</option>`
    ).join('');

    this.container.innerHTML = `
      <div class="inspector-section">
        <h3>Relation (${escapeXml(edge.relationType)})</h3>
        <p class="muted-text" style="margin-bottom:10px;">
          <strong>${escapeXml(src?.label || '?')}</strong> → <strong>${escapeXml(tgt?.label || '?')}</strong>
        </p>

        ${isImpact ? `
          <div class="field">
            <label for="inp-edge-consequence">${isBeforeAfter ? 'Consequence (Before)' : 'Consequence'}</label>
            <input id="inp-edge-consequence" type="text" value="${escapeXml(edge.consequence)}" placeholder="e.g. minor, moderate, major, high" />
          </div>
          ${isBeforeAfter ? `
            <div class="field">
              <label for="inp-edge-consequence-after">Consequence (After)</label>
              <input id="inp-edge-consequence-after" type="text" value="${escapeXml(edge.consequenceAfter)}" placeholder="e.g. high" />
            </div>
          ` : ''}
        ` : (edge.relationType === 'initiates' || edge.relationType === 'leads_to' ? `
          <div class="field">
            <label for="inp-edge-likelihood">
              ${edge.relationType === 'initiates' ? 'Initiation frequency' : 'Conditional likelihood'}
              ${isBeforeAfter ? ' (Before)' : ''}
            </label>
            <input id="inp-edge-likelihood" type="text" value="${escapeXml(edge.likelihood)}"
                   placeholder="${edge.relationType === 'initiates' ? 'e.g. 5:1y' : 'e.g. 0.5 or 0.2'}" />
          </div>
          ${isBeforeAfter ? `
            <div class="field">
              <label for="inp-edge-likelihood-after">Value (After)</label>
              <input id="inp-edge-likelihood-after" type="text" value="${escapeXml(edge.likelihoodAfter)}" placeholder="e.g. 0.3" />
            </div>
          ` : ''}
        ` : '')}
      </div>

      ${allowVuln ? `
        <div class="inspector-section">
          <h3>Vulnerability on arrow</h3>
          <label class="checkbox-field">
            <input id="chk-edge-vuln" type="checkbox" ${hasVuln ? 'checked' : ''} />
            <span>Show vulnerability (red padlock)</span>
          </label>
          ${hasVuln ? `
            <div class="field">
              <label for="inp-edge-vuln">Vulnerability name</label>
              <input id="inp-edge-vuln" type="text" value="${escapeXml(edge.vulnerability)}" placeholder="e.g. Insufficient input validation" />
            </div>
            <div class="field">
              <label for="inp-edge-vuln-change">Vulnerability Change Mode</label>
              <select id="inp-edge-vuln-change">${changeOpts(edge.vulnerabilityChangeMode)}</select>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <div class="inspector-section">
        <h3>CORAS Change Mode (Arrow)</h3>
        <div class="field">
          <label for="inp-edge-change">Change Status</label>
          <select id="inp-edge-change">${changeOpts(edge.changeMode)}</select>
        </div>
      </div>

      <button id="btn-inspector-delete" class="btn btn-danger" style="width:100%;">Delete relation</button>
    `;

    this._bindEdgeHandlers(edge.id);
  }

  _bindEdgeHandlers(edgeId) {
    const bindInput = (id, prop, rerenderInspector = false) => {
      const el = this.container.querySelector(`#${id}`);
      if (!el) return;
      el.addEventListener('change', () => {
        this.store.updateEdge(edgeId, { [prop]: el.value.trim() });
        if (rerenderInspector) this.render();
      });
    };

    bindInput('inp-edge-likelihood', 'likelihood');
    bindInput('inp-edge-likelihood-after', 'likelihoodAfter');
    bindInput('inp-edge-consequence', 'consequence');
    bindInput('inp-edge-consequence-after', 'consequenceAfter');
    bindInput('inp-edge-vuln', 'vulnerability');
    bindInput('inp-edge-vuln-change', 'vulnerabilityChangeMode');
    bindInput('inp-edge-change', 'changeMode', true);

    this.container.querySelector('#chk-edge-vuln')?.addEventListener('change', (e) => {
      this.store.updateEdge(edgeId, {
        vulnerability: e.target.checked ? 'New vulnerability' : '',
      });
      this.render();
    });

    this.container.querySelector('#btn-inspector-delete')?.addEventListener('click', () => {
      this.store.deleteSelection();
    });
  }
}
