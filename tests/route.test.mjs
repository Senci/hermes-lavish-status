import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sameRoute, sameActivation, boardUrl, routeMode } from '../desktop/src/route.mjs'

const local = { connectionId: 'desk', profile: 'worker' }
const remote = { connectionId: 'server', profile: 'worker' }

test('route matching requires both the same machine and the same bot', () => {
  assert(sameRoute(local, { ...local }))
  assert(!sameRoute(local, remote))
  assert(!sameRoute(local, { ...local, profile: 'other' }))
  assert(!sameRoute(null, null))
})

test('remote or unresolved backends cannot open a desktop-loopback board', () => {
  for (const host of ['127.0.0.2', '[::1]', 'localhost.', '0.0.0.0']) {
    const url = `http://${host}:4387/session/abc`
    assert.equal(boardUrl(url, 'ssh'), '')
    assert.equal(boardUrl(url, undefined), '')
    assert.equal(boardUrl(url, 'local'), url)
  }
  assert.equal(boardUrl('https://reviews.example.com/session/abc', 'ssh'), 'https://reviews.example.com/session/abc')
  assert.equal(boardUrl('https://[2001:4860::1]/review', 'ssh'), 'https://[2001:4860::1]/review')
  assert.equal(boardUrl('http://[::ffff:127.0.0.1]/review', 'ssh'), '')
  assert.equal(boardUrl('file:///etc/hosts', 'local'), '')
})

test('a same-route reactivation no longer matches an older badge', () => {
  assert(sameActivation(local, 10, { ...local }, 10))
  assert(!sameActivation(local, 10, { ...local }, 11))
  assert(!sameActivation(local, 10, remote, 10))
})

test('a promised registry resolves the matching machine, and failures stay unknown', async () => {
  assert.equal(await routeMode(local, async () => [{ ...remote, mode: 'remote' }, { ...local, mode: 'local' }]), 'local')
  assert.equal(await routeMode(local, async () => { throw new Error('offline') }), undefined)
})
