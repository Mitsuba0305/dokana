import 'server-only'
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import type { Me } from '@/lib/types'

const COOKIE_NAME = 'dokana_session'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export function newSessionToken() {
  return randomBytes(32).toString('base64url')
}

export function newFriendCode() {
  let code = ''
  for (let i = 0; i < 8; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
  return code
}

function cookieOptions(maxAge: number) {
  const isDev = process.env.NODE_ENV === 'development'
  return {
    httpOnly: true,
    path: '/',
    maxAge,
    // The v0 preview renders the app in a cross-site iframe during development.
    // Browsers that block third-party cookies still accept partitioned (CHIPS) ones.
    sameSite: isDev ? ('none' as const) : ('lax' as const),
    secure: isDev ? true : process.env.NODE_ENV === 'production',
    ...(isDev ? { partitioned: true } : {}),
  }
}

export async function setSessionCookie(token: string) {
  const store = await cookies()
  store.set(COOKIE_NAME, token, cookieOptions(COOKIE_MAX_AGE))
}

export async function clearSessionCookie() {
  const store = await cookies()
  store.set(COOKIE_NAME, '', cookieOptions(0))
}

export async function getCurrentUser(): Promise<Me | null> {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (!token || token.length > 200) return null
  const [user] = await db
    .select({ id: users.id, name: users.name, avatar: users.avatar, friendCode: users.friendCode })
    .from(users)
    .where(eq(users.tokenHash, hashToken(token)))
    .limit(1)
  return user ?? null
}

export async function requireUser(): Promise<Me> {
  const user = await getCurrentUser()
  if (!user) throw new UnauthorizedError()
  return user
}

export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized')
  }
}
