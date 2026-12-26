import test from 'node:test';
import assert from 'node:assert/strict';
import { extractResponseId, generateFallbackUserId, parsePostResponse } from '../services/sheetsApi';

test('parsePostResponse accepts exact Apps Script success payload with id, row, and data', () => {
  const raw = JSON.stringify({
    status: 'success',
    id: 'USR-1042',
    row: ['USR-1042', 'Rahul Sharma', 'rahul@gmail.com'],
    data: { id: 'USR-1042', name: 'Rahul Sharma', email: 'rahul@gmail.com' },
  });
  const parsed = parsePostResponse(raw);
  assert.equal(parsed.status, 'success');
  assert.equal(extractResponseId(parsed), 'USR-1042');
});

test('extractResponseId safely falls back across id, data.id, user.id, and row[0]', () => {
  assert.equal(extractResponseId({ status: 'success', data: { id: 'D-901' } }), 'D-901');
  assert.equal(extractResponseId({ status: 'success', user: { id: 'U-22' } }), 'U-22');
  assert.equal(extractResponseId({ status: 'success', row: ['ROW-5', 'Test'] }), 'ROW-5');
  assert.equal(extractResponseId({ status: 'success' }), '');
  assert.equal(extractResponseId(undefined), '');
  assert.equal(extractResponseId(null), '');
  assert.ok(generateFallbackUserId().startsWith('USR-'));
});

test('parsePostResponse treats empty/opaque body as success and surfaces explicit backend errors', () => {
  assert.deepEqual(parsePostResponse(''), { status: 'success' });
  assert.deepEqual(parsePostResponse('   '), { status: 'success' });
  assert.throws(
    () => parsePostResponse(JSON.stringify({ status: 'error', message: 'Duplicate Gmail ID' })),
    /Duplicate Gmail ID/
  );
  assert.throws(() => parsePostResponse('<html>Error</html>'), /Unexpected response format/);
  assert.throws(() => parsePostResponse('[]'), /Invalid response payload/);
});
