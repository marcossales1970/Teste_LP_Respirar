import assert from 'node:assert/strict';
import test from 'node:test';
import { lintHealthText } from './health-lint';

test('blocks clinical claims before paid render or publication', () => {
  const result = lintHealthText('Este metodo cura ansiedade e resolve sua respiracao.');

  assert.equal(result.ok, false);
  assert.equal(result.findings.some((finding) => finding.code === 'clinical_claim'), true);
});

test('accepts educational observation language', () => {
  const result = lintHealthText('Observe sua respiracao com calma. O contexto tambem importa.');

  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
});

test('warns when safe educational anchor is missing', () => {
  const result = lintHealthText('Respire melhor em poucos minutos.');

  assert.equal(result.ok, true);
  assert.equal(result.findings[0]?.code, 'missing_disclaimer');
});
