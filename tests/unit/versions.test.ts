import assert from 'node:assert/strict';
import test from 'node:test';
import { compareVersions, isValidVersion, type Target } from '../../tooling/src/compat/versions.ts';
import { judgeLicence } from '../../tooling/src/validate/dependencies.ts';

const target = (version_scheme: string, order?: string[]): Target => ({ id: 't', name: 'T', category: 'x', version_scheme, order });

test('versions are ordered by their scheme, never as text', () => {
  assert.ok(compareVersions(target('numeric-dotted'), '3.10', '3.9') > 0);
  assert.ok(compareVersions(target('semver'), '18.10.0', '18.9.3') > 0);
  assert.ok(compareVersions(target('major-numeric'), '100', '99') > 0);
  assert.ok(compareVersions(target('calver'), '2024.10', '2024.3') > 0);
  assert.equal(compareVersions(target('semver'), '1.0', '1.0.0'), 0);
});

test('semver prereleases follow section 11 of the spec', () => {
  const order = ['1.0.0-alpha', '1.0.0-alpha.1', '1.0.0-alpha.beta', '1.0.0-beta', '1.0.0-beta.2', '1.0.0-beta.11', '1.0.0-rc.1', '1.0.0'];
  for (let i = 1; i < order.length; i++) assert.ok(compareVersions(target('semver'), order[i - 1]!, order[i]!) < 0, `${order[i - 1]} < ${order[i]}`);
});

test('named schemes use their declared order', () => {
  const spec = target('spec-edition', ['3', '5', '5.1', '2015']);
  assert.ok(compareVersions(spec, '5.1', '2015') < 0);
  assert.ok(!isValidVersion(spec, '4'));
  assert.throws(() => compareVersions(spec, '4', '5'), RangeError);
});

test('invalid versions are rejected per scheme', () => {
  assert.ok(isValidVersion(target('semver'), '0.10'));
  assert.ok(!isValidVersion(target('semver'), '1.2.3.4'));
  assert.ok(!isValidVersion(target('major-numeric'), '3.6'));
  assert.ok(!isValidVersion(target('numeric-dotted'), '3.x'));
});

test('dependency licences follow the policy', () => {
  assert.equal(judgeLicence('MIT'), 'allowed');
  assert.equal(judgeLicence('(MIT OR GPL-3.0)'), 'allowed');
  assert.equal(judgeLicence('MIT AND GPL-3.0-only'), 'blocked');
  assert.equal(judgeLicence('AGPL-3.0'), 'blocked');
  assert.equal(judgeLicence('CC-BY-NC-4.0'), 'blocked');
  assert.equal(judgeLicence('MPL-2.0'), 'review');
  assert.equal(judgeLicence('Something-Unheard-Of'), 'review');
});
