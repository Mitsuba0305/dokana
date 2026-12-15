import 'server-only'
import { and, asc, eq, inArray, lte, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import { connections, media, pins, users } from '@/lib/db/schema'
import { ACTIVITIES, MAX_MESSAGE_LENGTH, MOODS, PIN_EMOJIS } from '@/lib/constants'
import type { Pin, PinMedia } from '@/lib/types'

export async function deleteExpiredPins() {
  const now = new Date()
  const expired = await db.select({ id: pins.id }).from(pins).where(lte(pins.expiresAt, now))
  if (expired.length === 0) return
  const ids = expired.map((p) => p.id)
  await db.delete(media).where(inArray(media.pinId, ids))
  await db.delete(pins).where(inArray(pins.id, ids))
}

const pinColumns = {
  id: pins.id,
  userId: pins.userId,
  lat: pins.lat,
  lng: pins.lng,
  emoji: pins.emoji,
  mood: pins.mood,
  activity: pins.activity,
  message: pins.message,
  published: pins.published,
  createdAt: pins.createdAt,
  expiresAt: pins.expiresAt,
  authorName: users.name,
  authorAvatar: users.avatar,
}

type PinRow = {
  id: string
  userId: string
  lat: number
  lng: number
  emoji: string
  mood: string | null
  activity: string | null
  message: string
  published: boolean
  createdAt: Date
  expiresAt: Date
  authorName: string
  authorAvatar: string
}

async function attachMedia(rows: PinRow[], viewerId: string | null): Promise<Pin[]> {
  const ids = rows.map((r) => r.id)
  const mediaRows = ids.length
    ? await db
        .select({ id: media.id, pinId: media.pinId, kind: media.kind })
        .from(media)
        .where(inArray(media.pinId, ids))
        .orderBy(asc(media.createdAt))
    : []
  const byPin = new Map<string, PinMedia[]>()
  for (const m of mediaRows) {
    const list = byPin.get(m.pinId) ?? []
    list.push({ id: m.id, kind: m.kind === 'video' ? 'video' : 'image' })
    byPin.set(m.pinId, list)
  }
  return rows.map((r) => ({
    id: r.id,
    lat: r.lat,
    lng: r.lng,
    emoji: r.emoji,
    mood: r.mood,
    activity: r.activity,
    message: r.message,
    published: r.published,
    createdAt: r.createdAt.toISOString(),
    expiresAt: r.expiresAt.toISOString(),
    isMine: viewerId === r.userId,
    author: { name: r.authorName, avatar: r.authorAvatar },
    media: byPin.get(r.id) ?? [],
  }))
}

export async function getVisiblePins(viewerId: string): Promise<Pin[]> {
  await deleteExpiredPins()
  const friendIds = db
    .select({ id: connections.friendId })
    .from(connections)
    .where(eq(connections.userId, viewerId))

  const rows = await db
    .select(pinColumns)
    .from(pins)
    .innerJoin(users, eq(users.id, pins.userId))
    .where(
      or(
        eq(pins.userId, viewerId),
        and(eq(pins.published, true), inArray(pins.userId, friendIds)),
      ),
    )
    .orderBy(asc(pins.createdAt))
  return attachMedia(rows, viewerId)
}

export async function getSharedPin(id: string): Promise<Pin | null> {
  await deleteExpiredPins()
  const [row] = await db
    .select(pinColumns)
    .from(pins)
    .innerJoin(users, eq(users.id, pins.userId))
    .where(and(eq(pins.id, id), eq(pins.published, true)))
    .limit(1)
  if (!row) return null
  const [pin] = await attachMedia([row], null)
  return pin
}

export type PinInput = {
  emoji: string
  mood: string | null
  activity: string | null
  message: string
  published: boolean
}

export function parsePinInput(body: unknown): PinInput | null {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const emoji = typeof b.emoji === 'string' ? b.emoji : ''
  if (!(PIN_EMOJIS as readonly string[]).includes(emoji)) return null
  const mood = b.mood == null || b.mood === '' ? null : String(b.mood)
  if (mood && !MOODS.some((m) => m.key === mood)) return null
  const activity = b.activity == null || b.activity === '' ? null : String(b.activity)
  if (activity && !ACTIVITIES.some((a) => a.key === activity)) return null
  const message = typeof b.message === 'string' ? b.message.trim() : ''
  if (message.length > MAX_MESSAGE_LENGTH) return null
  const published = b.published === true
  return { emoji, mood, activity, message, published }
}

export function parseLatLng(body: unknown): { lat: number; lng: number } | null {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const lat = Number(b.lat)
  const lng = Number(b.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  return { lat, lng }
}
