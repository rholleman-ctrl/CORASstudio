/**
 * @fileoverview Rechter Analyse- en Semantiek-tabbladen.
 * Presenteert uitkomsten van CalculusEngine en SemanticsGenerator.
 */
import { analyzeDiagram } from '../domain/CalculusEngine.js';
import { generateSemantics } from '../domain/SemanticsGenerator.js';
import { escapeXml } from '../rendering/SvgRenderer.js';

export class AnalysisView {
  constructor(analysisContainer, semanticsContainer, badgeEl, store, notify) {
    this.analysisContainer = analysisContainer;
    this.semanticsContainer = semanticsContainer;
    this.badgeEl = badgeEl;
    this.store = store;
    this.notify = notify;
  }

  render() {
    this._renderCalculus();
    this._renderSemantics();
  }

  _renderCalculus() {
    const result = analyzeDiagram(
      this.store.activeDiagram,
      this.store.likelihoodScale,
      { isComplete: this.store.isCompleteDiagram }
    );

    if (!result.applicable) {
      this.badgeEl.textContent = '—';
      this.badgeEl.className = 'badge badge-neutral';
    } else if (result.inconsistentCount > 0) {
      this.badgeEl.textContent = String(result.inconsistentCount);
      this.badgeEl.className = 'badge badge-err';
    } else {
      this.badgeEl.textContent = 'OK';
      this.badgeEl.className = 'badge badge-ok';
    }

    let checksHtml = '';
    if (!result.applicable) {
      checksHtml = `<p class="muted-text">CORAS Calculus applies to <strong>Threat</strong> and <strong>Treatment</strong> diagrams. Switch to one of these diagrams to check likelihood calculations.</p>`;
    } else if (result.checks.length === 0) {
      checksHtml = `<p class="muted-text">No computable paths with likelihoods found in this diagram yet.</p>`;
    } else {
      checksHtml = result.checks.map((c) => {
        const badgeLabel = c.status === 'consistent'
          ? 'Consistent'
          : (c.status === 'inconsistent' ? 'Inconsistent' : 'Note');
        const badgeCls = c.status === 'consistent'
          ? 'badge-ok'
          : (c.status === 'inconsistent' ? 'badge-err' : 'badge-warn');

        return `
          <div class="analysis-card ${c.status}" data-focus-node="${c.nodeId}" style="cursor:pointer;">
            <div class="analysis-card-head">
              <span class="analysis-card-title">${escapeXml(c.nodeLabel)}</span>
              <span class="badge ${badgeCls}">${badgeLabel}</span>
            </div>
            <div class="analysis-formula">${escapeXml(c.formula)}</div>
            <div class="analysis-msg">${escapeXml(c.message)}</div>
          </div>
        `;
      }).join('');
    }

    const risksHtml = result.risks.length > 0
      ? `
        <table class="mini-table">
          <thead>
            <tr>
              <th>Incident / Risk</th>
              <th>Likelihood</th>
              <th>Asset</th>
              <th>Impact</th>
            </tr>
          </thead>
          <tbody>
            ${result.risks.map((r) => `
              <tr data-focus-node="${r.nodeId}" style="cursor:pointer;">
                <td>${escapeXml(r.name)}</td>
                <td><code>${escapeXml(r.likelihood)}</code></td>
                <td>${escapeXml(r.asset)}</td>
                <td><strong>${escapeXml(r.consequence)}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
      : `<p class="muted-text">No unwanted incidents or risks in this diagram.</p>`;

    this.analysisContainer.innerHTML = `
      <div class="inspector-section">
        <h3>CORAS Calculus</h3>
        <label class="checkbox-field" title="Toggle between complete (all paths modeled) and incomplete diagram">
          <input id="chk-complete-diagram" type="checkbox" ${this.store.isCompleteDiagram ? 'checked' : ''} />
          <span>Diagram is complete (all causes modeled)</span>
        </label>
        ${checksHtml}
      </div>

      <div class="inspector-section">
        <h3>Risk Overview (${result.risks.length})</h3>
        ${risksHtml}
      </div>
    `;

    this.analysisContainer.querySelector('#chk-complete-diagram')?.addEventListener('change', (e) => {
      this.store.setCompleteDiagram(e.target.checked);
    });

    this.analysisContainer.querySelectorAll('[data-focus-node]').forEach((el) => {
      el.addEventListener('click', () => {
        const nodeId = el.getAttribute('data-focus-node');
        this.store.setSelection({ kind: 'node', id: nodeId });
      });
    });
  }

  _renderSemantics() {
    const lang = this.store.semanticsLang;
    const statements = generateSemantics(this.store.activeDiagram, lang);

    this.semanticsContainer.innerHTML = `
      <div class="semantics-toolbar">
        <div class="segmented-control">
          <button class="seg-btn ${lang === 'en' ? 'active' : ''}" data-sem-lang="en">English</button>
          <button class="seg-btn ${lang === 'nl' ? 'active' : ''}" data-sem-lang="nl">Nederlands</button>
        </div>
        <button id="btn-copy-semantics" class="btn btn-ghost btn-sm">Copy</button>
      </div>
      <p class="muted-text">
        Automatic schematic translation according to CORAS semantics (Solhaug &amp; Stølen, 2013).
      </p>
      ${statements.length > 0
        ? `<ol class="semantics-list">${statements.map((s) => `<li class="semantics-item">${escapeXml(s)}</li>`).join('')}</ol>`
        : `<div class="empty-state">Add elements and relations to generate semantic descriptions.</div>`}
    `;

    this.semanticsContainer.querySelectorAll('[data-sem-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.store.setSemanticsLang(btn.getAttribute('data-sem-lang'));
      });
    });

    this.semanticsContainer.querySelector('#btn-copy-semantics')?.addEventListener('click', async () => {
      const text = statements.map((s, i) => `${i + 1}. ${s}`).join('\n');
      try {
        await navigator.clipboard.writeText(text);
        this.notify('Semantics copied to clipboard.', 'success');
      } catch {
        this.notify('Could not copy to clipboard.', 'error');
      }
    });
  }
}
