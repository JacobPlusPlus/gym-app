import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { hashPassword, hashSessionToken, verifyPassword } from '../src/auth/crypto.js'

describe('authentication cryptography', () => {
  it('stores a password as a salted hash and verifies only the original password', async () => {
    const password = 'correct-horse-battery'
    const encodedHash = await hashPassword(password)

    assert.notEqual(encodedHash, password)
    assert.notEqual(await hashPassword(password), encodedHash)
    assert.equal(await verifyPassword(password, encodedHash), true)
    assert.equal(await verifyPassword('wrong-password', encodedHash), false)
  })

  it('rejects malformed password hashes', async () => {
    assert.equal(await verifyPassword('password', 'not-a-hash'), false)
  })

  it('creates deterministic token hashes', () => {
    const token = 'example-session-token'

    assert.equal(hashSessionToken(token), hashSessionToken(token))
    assert.notEqual(hashSessionToken(token), token)
  })
})
