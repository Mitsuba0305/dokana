import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { extractFirstEmoji } from '@/lib/constants'
import { handleApiError, jsonError, readJson } from '@/lib/api'
import {
  getCurrentUser,
  hashToken,
  newFriendCode,
  newSessionToken,
  requireUser,
  setSessionCookie,
} from '@/lib/session'

function parseProfile(body: unknown) {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const name = typeof b.name === 'string' ? b.name.trim() : ''
  const rawAvatar = typeof b.avatar === 'string' ? b.avatar : ''
  const avatar = extractFirstEmoji(rawAvatar)
  if (name.length < 1 || name.length > 20) return null
  if (!avatar) return null
  return { name, avatar }
}

export async function GET() {
  try {
    const user = await getCurrentUser()
    return NextResponse.json({ user })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(req: Request) {
  try {
    const existing = await getCurrentUser()
    if (existing) return NextResponse.json({ user: existing })

    const profile = parseProfile(await readJson(req))
    if (!profile) return jsonError('名前（1〜20文字）とアイコン（絵文字）を選んでください', 400)

    const token = newSessionToken()
    const id = randomUUID()
    for (let attempt = 0; attempt < 5; attempt++) {
      const friendCode = newFriendCode()
      try {
        await db.insert(users).values({
          id,
          name: profile.name,
          avatar: profile.avatar,
          friendCode,
          tokenHash: hashToken(token),
        })
        await setSessionCookie(token)
        return NextResponse.json({ user: { id, ...profile, friendCode } }, { status: 201 })
      } catch (error) {
        if ((error as { code?: string }).code !== '23505') throw error
      }
    }
    return jsonError('アカウントを作成できませんでした', 500)
  } catch (error) {
    return handleApiError(error)
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser()
    const profile = parseProfile(await readJson(req))
    if (!profile) return jsonError('名前（1〜20文字）とアイコン（絵文字）を選んでください', 400)
    await db.update(users).set(profile).where(eq(users.id, user.id))
    return NextResponse.json({ user: { ...user, ...profile } })
  } catch (error) {
    return handleApiError(error)
  }
}
