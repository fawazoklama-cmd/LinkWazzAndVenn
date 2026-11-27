import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesContent = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

test('firestore.rules enforces default deny and rules_version 2', () => {
  assert.match(rulesContent, /rules_version = '2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
});

test('firestore.rules validates all blueprint collections and admin gates', () => {
  const requiredMatches = [
    'match /settings/{settingId}',
    'match /links/{linkId}',
    'match /media/{mediaId}',
    'match /analytics/{eventId}',
    'match /admins/{uid}',
  ];
  for (const m of requiredMatches) {
    assert.ok(rulesContent.includes(m), `Missing rule block: ${m}`);
  }
  assert.ok(rulesContent.includes('request.auth.token.email_verified == true'));
  assert.ok(rulesContent.includes('incoming().diff(existing()).affectedKeys().hasOnly('));
  assert.ok(rulesContent.includes('isValidId('));
});
