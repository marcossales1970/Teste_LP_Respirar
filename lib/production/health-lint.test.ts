import assert from 'node:assert/strict';
import test from 'node:test';
import { lintHealthText, lintScriptHealth } from './health-lint';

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
test('does not lint prohibited guardrails as published script text', () => {
  const result = lintScriptHealth({
    id: 'safe-script',
    generatedAt: '2026-09-12T00:00:00.000Z',
    revision: 1,
    sourceContextPack: 'producao/context-packs/safe-script.json',
    status: 'approved',
    type: 'alc',
    target: 'autopercepcao-alc',
    avatarId: 'avatar-ok',
    durationSeconds: { min: 25, max: 40 },
    scenes: [],
    fullText: 'Observe sua respiracao com calma. O contexto tambem importa.',
    cta: 'Observe',
    deliveryNotes: ['Manter linguagem educativa.'],
    prohibited: ['nao diagnosticar', 'nao prescrever tecnica universal'],
    nextGate: 'heygen_render_preparation',
    approval: { status: 'approved', approvedAt: '2026-09-12T00:00:00.000Z', approvedBy: 'human' },
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
});