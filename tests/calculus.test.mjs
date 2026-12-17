/**
 * Unit tests voor de pure domeinlaag (LikelihoodParser & CalculusEngine).
 * Draai direct zonder dependencies via Node.js 18+:
 *   node --test tests/calculus.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { parseLikelihood, formatPerYear } from '../js/domain/LikelihoodParser.js';
import { analyzeDiagram } from '../js/domain/CalculusEngine.js';
import { CorasDiagram } from '../js/models/CorasDiagram.js';
import { createSampleProject } from '../js/config/sampleProject.js';
import { DEFAULT_LIKELIHOOD_SCALE } from '../js/config/corasSpec.js';

test('LikelihoodParser parset frequenties, kansen en schaalwaarden correct', () => {
  const f1 = parseLikelihood('5:10y', DEFAULT_LIKELIHOOD_SCALE);
  assert.equal(f1.min, 0.5);
  assert.equal(f1.max, 0.5);

  const f2 = parseLikelihood('20:1y', DEFAULT_LIKELIHOOD_SCALE);
  assert.equal(f2.min, 20);

  const p1 = parseLikelihood('0.2', DEFAULT_LIKELIHOOD_SCALE);
  assert.equal(p1.kind, 'probability');
  assert.equal(p1.min, 0.2);

  const q1 = parseLikelihood('[unlikely]', DEFAULT_LIKELIHOOD_SCALE);
  assert.equal(q1.min, 2);
  assert.equal(q1.max, 5);
  assert.equal(formatPerYear(0.4), '4:10y');
});

test('CalculusEngine detecteert exact de twee ICOSSAR 2013 Online Store inconsistenties', () => {
  const project = createSampleProject();
  const threatDiagram = CorasDiagram.fromJSON(project.diagrams.threat);

  const completeResult = analyzeDiagram(threatDiagram, DEFAULT_LIKELIHOOD_SCALE, { isComplete: true });
  assert.equal(completeResult.inconsistentCount, 2);

  const downCheck = completeResult.checks.find((c) => c.nodeId === 'ui_down');
  assert.equal(downCheck.status, 'inconsistent');
  assert.equal(downCheck.expectedText, '4:10y');

  const emailCheck = completeResult.checks.find((c) => c.nodeId === 'ts_email');
  assert.equal(emailCheck.status, 'inconsistent');

  const incompleteResult = analyzeDiagram(threatDiagram, DEFAULT_LIKELIHOOD_SCALE, { isComplete: false });
  assert.equal(incompleteResult.inconsistentCount, 0);
  assert.ok(incompleteResult.noteCount >= 2);
});
