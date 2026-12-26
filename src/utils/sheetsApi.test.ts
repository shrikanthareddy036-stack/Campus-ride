import test from 'node:test';
import assert from 'node:assert/strict';
import { extractResponseId, parsePostResponse } from '../services/sheetsApi';

test('parsePostResponse accepts exact Apps Script success payload', () => {
  const raw = JSON.stringify({
    status: 'success',
    id: 'USR-1042',
    user: { id: 'USR-1042', name: 'Rahul Sharma', email: 'rahul@gmail.com' },
    data: { id: 'USR-1042', name: 'Rahul Sharma', email: 'rahul@gmail.com' },
  });
  const parsed = parsePostResponse(raw);
  assert.equal(parsed.status, 'success');
  assert.equal(extractResponseId(parsed), 'USR-1042');
});

test('extractResponseId safely falls back across id, user.id, and data.id', () => {
  assert.equal(extractResponseId({ status: 'success', user: { id: 'U-22' } }), 'U-22');
  assert.equal(extractResponseId({ status: 'success', data: { id: 901 } }), '901');
  assert.equal(extractResponseId({ status: 'success' }), '');
  assert.equal(extractResponseId(undefined), '');
  assert.equal(extractResponseId(null), '');
});

test('parsePostResponse surfaces Apps Script error message and rejects malformed payloads', () => {
  assert.throws(
    () => parsePostResponse(JSON.stringify({ status: 'error', message: 'Duplicate Gmail ID' })),
    /Duplicate Gmail ID/
  );
  assert.throws(() => parsePostResponse(''), /Empty response/);
  assert.throws(() => parsePostResponse('<html>Error</html>'), /Unexpected response format/);
  assert.throws(() => parsePostResponse('[]'), /Invalid response payload/);
});
