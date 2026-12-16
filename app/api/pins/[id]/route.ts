import { and, eq, gt } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { media, pins } from '@/lib/db/schema'
import { handleApiError, jsonError, readJson } from '@/lib/api'
import { parsePinInput } from '@/lib/pins'
import { requireUser } from '@/lib/session'

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const me = await requireUser()
    const { id } = await params
    const input = parsePinInput(await readJson(req))
    if (!input) return jsonError('ピンの内容が正しくありません', 400)
    const updated = await db
      .update(pins)
      .set(input)
      .where(and(eq(pins.id, id), eq(pins.userId, me.id), gt(pins.expiresAt, new Date())))
      .returning({ id: pins.id })
    if (updated.length === 0) return jsonError('ピンが見つかりません', 404)
    return NextResponse.json({ id })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const me = await requireUser()
    const { id } = await params
    const deleted = await db
      .delete(pins)
      .where(and(eq(pins.id, id), eq(pins.userId, me.id)))
      .returning({ id: pins.id })
    if (deleted.length === 0) return jsonError('ピンが見つかりません', 404)
    await db.delete(media).where(eq(media.pinId, id))
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleApiError(error)
  }
}
