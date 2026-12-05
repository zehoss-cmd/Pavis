import test from 'node:test';
import assert from 'node:assert/strict';
import { patentLegalPath } from '../src/domain/patents/legal-path.ts';

const asset = { legal_status: 'unknown', filing_date: null, application_number: null, publication_number: null, registration_number: null };

test('no current stage or completed milestones without record evidence', () => {
  assert.equal(patentLegalPath(asset).stage, null);
  assert.ok(patentLegalPath(asset).steps.every(step => !step.recorded));
});

test('pending patents with a publication number show publication; input numbers alone do not change legal status', () => {
  assert.equal(patentLegalPath({ ...asset, legal_status: 'pending', publication_number: 'EXAMPLE' }).stage, 'publication');
  const unknown = patentLegalPath({ ...asset, registration_number: 'EXAMPLE' });
  assert.equal(unknown.stage, null);
  assert.equal(unknown.steps.at(-1).recorded, true);
});

test('registration does not assert missing filing and publication details; closed cases show actual outcome', () => {
  const grant = patentLegalPath({ ...asset, legal_status: 'granted' });
  assert.equal(grant.stage, 'registered');
  assert.deepEqual(grant.steps.map(step => step.recorded), [false,false,false]);
  const withdrawn = patentLegalPath({ ...asset, legal_status: 'withdrawn' });
  assert.equal(withdrawn.stage, 'closed');
  assert.deepEqual(withdrawn.steps.at(-1), { id: 'closed', label: '취하', recorded: false });
});
