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
      checksHtml = `<p class="muted-text">CORAS Calculus is van toepassing op <strong>Threat</strong>- en <strong>Treatment</strong>-diagrammen. Schakel naar een van deze diagrammen om kansberekeningen te controleren.</p>`;
    } else if (result.checks.length === 0) {
      checksHtml = `<p class="muted-text">Nog geen berekenbare paden met kansen gevonden in dit diagram.</p>`;
    } else {
      checksHtml = result.checks.map((c) => {
        const badgeLabel = c.status === 'consistent'
          ? 'Consistent'
          : (c.status === 'inconsistent' ? 'Inconsistent' : 'Let op');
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
              <th>Incident / Risico</th>
              <th>Kans</th>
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
      : `<p class="muted-text">Geen ongewenste incidenten of risico's in dit diagram.</p>`;

    this.analysisContainer.innerHTML = `
      <div class="inspector-section">
        <h3>CORAS Calculus</h3>
        <label class="checkbox-field" title="Schakel tussen volledig (alle paden gemodelleerd) en incompleet diagram">
          <input id="chk-complete-diagram" type="checkbox" ${this.store.isCompleteDiagram ? 'checked' : ''} />
          <span>Diagram is compleet (alle oorzaken gemodelleerd)</span>
        </label>
        ${checksHtml}
      </div>

      <div class="inspector-section">
        <h3>Risico-overzicht (${result.risks.length})</h3>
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
          <button class="seg-btn ${lang === 'nl' ? 'active' : ''}" data-sem-lang="nl">Nederlands</button>
          <button class="seg-btn ${lang === 'en' ? 'active' : ''}" data-sem-lang="en">English</button>
        </div>
        <button id="btn-copy-semantics" class="btn btn-ghost btn-sm">Kopieer</button>
      </div>
      <p class="muted-text">
        Automatische schematische vertaling volgens CORAS-semantiek (Solhaug &amp; Stølen, 2013).
      </p>
      ${statements.length > 0
        ? `<ol class="semantics-list">${statements.map((s) => `<li class="semantics-item">${escapeXml(s)}</li>`).join('')}</ol>`
        : `<div class="empty-state">Voeg elementen en relaties toe om semantische beschrijvingen te genereren.</div>`}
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
        this.notify('Semantiek gekopieerd naar klembord.', 'success');
      } catch {
        this.notify('Kon niet naar klembord kopiëren.', 'error');
      }
    });
  }
}
