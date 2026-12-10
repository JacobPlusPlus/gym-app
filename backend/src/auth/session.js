import 'dotenv/config'
import jwt from 'jsonwebtoken'

const secret = process.env.JWT_SECRET
if (!secret || Buffer.byteLength(secret) < 32) {
  throw new Error('JWT_SECRET must be a strong random secret (at least 32 bytes)')
}

const SESSION_DURATION_MS = 15 * 60 * 1000
const issuer = 'moja-aplikacja'
const audience = 'moje-api'
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
}

export function setSession(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, secret, {
    algorithm: 'HS256',
    expiresIn: SESSION_DURATION_MS / 1000,
    issuer,
    audience,
  })
  res.cookie('session', token, { ...cookieOptions, maxAge: SESSION_DURATION_MS })
}

export function verifySession(token) {
  const payload = jwt.verify(token, secret, {
    algorithms: ['HS256'], issuer, audience,
  })
  if (typeof payload !== 'object' || typeof payload.sub !== 'string' ||
      !payload.sub || !Number.isInteger(payload.exp)) {
    throw new Error('Invalid JWT claims')
  }
  return payload
}

export function clearSession(res) {
  res.clearCookie('session', cookieOptions)
}
