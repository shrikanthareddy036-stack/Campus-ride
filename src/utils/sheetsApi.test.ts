import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractResponseId,
  generateFallbackUserId,
  parsePostResponse,
  registerUserInSheet,
} from '../services/sheetsApi';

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
  assert.ok(generateFallbackUserId().startsWith('ID_'));
});

test('parsePostResponse treats empty body as success and surfaces explicit backend errors', () => {
  assert.deepEqual(parsePostResponse(''), { status: 'success' });
  assert.deepEqual(parsePostResponse('   '), { status: 'success' });
  assert.throws(
    () => parsePostResponse(JSON.stringify({ status: 'error', message: 'Duplicate Gmail ID' })),
    /Duplicate Gmail ID/
  );
  assert.throws(() => parsePostResponse('<html>Error</html>'), /Unexpected response format/);
  assert.throws(() => parsePostResponse('[]'), /Invalid response payload/);
});

test('registerUserInSheet sends text/plain POST with nested data & user containing id and handles missing response id', async () => {
  const originalFetch = globalThis.fetch;
  let capturedBody: Record<string, unknown> | undefined;
  let capturedHeaders: Record<string, string> | undefined;
  let capturedMode: string | undefined;

  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    capturedMode = init?.mode;
    capturedHeaders = init?.headers as Record<string, string>;
    capturedBody = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
    return new Response(JSON.stringify({ status: 'success' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const res = await registerUserInSheet({
      name: 'Priya Singh',
      email: 'priya@gmail.com',
      phone: '9876543210',
      photo: 'data:image/jpeg;base64,abc',
    });

    assert.equal(capturedHeaders?.['Content-Type'], 'text/plain;charset=utf-8');
    assert.notEqual(capturedMode, 'no-cors');
    assert.equal(capturedBody?.sheet, 'Users');
    assert.ok(typeof capturedBody?.id === 'string' && String(capturedBody.id).startsWith('ID_'));
    assert.equal((capturedBody?.data as Record<string, unknown>)?.id, capturedBody?.id);
    assert.equal((capturedBody?.user as Record<string, unknown>)?.id, capturedBody?.id);
    assert.ok(res.id.startsWith('ID_'));
    assert.equal(res.user.id, res.id);
    assert.equal(res.user.email, 'priya@gmail.com');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('registerUserInSheet stops and throws backend message on status error', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ status: 'error', message: 'Quota exceeded' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        registerUserInSheet({
          name: 'Priya Singh',
          email: 'priya@gmail.com',
          phone: '9876543210',
          photo: 'data:image/jpeg;base64,abc',
        }),
      /Quota exceeded/
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
