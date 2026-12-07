import assert from 'node:assert/strict'
import test from 'node:test'
import { readLogMutation } from '../server/log-mutation.ts'

const post = { foodId: 'water', quantity: 0.5, date: '2024-02-29' }

function parse(method, body) {
  const request = new Request('http://localhost/api/logs', { method, body })
  return readLogMutation(request, method)
}

test('accepts fractional servings on a leap day', async () => {
  assert.deepEqual(await parse('POST', JSON.stringify(post)), {
    method: 'POST',
    ...post,
    userId: undefined,
  })
})

test('rejects malformed bodies without returning a server error', async () => {
  for (const body of ['{', 'null', '[]', '1', 'true', '"food"']) {
    assert.equal(await parse('POST', body), null)
  }
})

test('rejects invalid dates and non-positive or non-numeric create quantities', async () => {
  for (const date of ['2025-02-29', '2024-04-31', '2024-7-12', '2024-01-01T00:00:00Z']) {
    assert.equal(await parse('POST', JSON.stringify({ ...post, date })), null)
  }
  for (const quantity of [0, -1, '1', true]) {
    assert.equal(await parse('POST', JSON.stringify({ ...post, quantity })), null)
  }
  assert.equal(await parse('POST', JSON.stringify(post).replace('0.5', '1e999')), null)
})

test('preserves numeric zero for removing a serving through PATCH', async () => {
  const mutation = await parse('PATCH', '{"id":"log-1","quantity":0,"userId":"user-1"}')
  assert.deepEqual(mutation, { method: 'PATCH', id: 'log-1', quantity: 0, userId: 'user-1' })
  assert.equal(await parse('PATCH', '{"id":"log-1","quantity":"0"}'), null)
  assert.equal(await parse('PATCH', '{"id":"log-1","quantity":1e999}'), null)
})

test('validates identifiers before routing a mutation', async () => {
  assert.equal(await parse('POST', JSON.stringify({ ...post, foodId: ' ' })), null)
  assert.equal(await parse('POST', JSON.stringify({ ...post, userId: 42 })), null)
  assert.equal(await parse('DELETE', '{"id":{}}'), null)
  assert.deepEqual(await parse('DELETE', '{"id":"log-1"}'), {
    method: 'DELETE',
    id: 'log-1',
    userId: undefined,
  })
})
