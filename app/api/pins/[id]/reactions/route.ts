import { and, eq, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { handleApiError, jsonError, readJson } from '@/lib/api'
import { extractFirstEmoji } from '@/lib/constants'
import { db } from '@/lib/db'
import { connections, pins } from '@/lib/db/schema'
import { ensureReactionsTable } from '@/lib/pins'
import { requireUser } from '@/lib/session'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser()
    const { id: pinId } = await params
    const body = await readJson(req)
    const rawEmoji =
      body && typeof body === 'object' && 'emoji' in body
        ? String((body as { emoji: unknown }).emoji)
        : ''
    const emoji = extractFirstEmoji(rawEmoji)
    if (!emoji) return jsonError('絵文字を1つ選んでください', 400)

    const [pin] = await db.select().from(pins).where(eq(pins.id, pinId)).limit(1)
    if (!pin) return jsonError('ピンが見つかりません', 404)

    // 本人か、公開ピンのフレンドのみリアクション可能
    if (pin.userId !== user.id) {
      if (!pin.published) return jsonError('権限がありません', 403)
      const [conn] = await db
        .select()
        .from(connections)
        .where(and(eq(connections.userId, user.id), eq(connections.friendId, pin.userId)))
        .limit(1)
      if (!conn) return jsonError('フレンドのみリアクションできます', 403)
    }

    await ensureReactionsTable()

    const existing = await db.execute(sql`
      SELECT 1 FROM dk_reactions
      WHERE pin_id = ${pinId} AND user_id = ${user.id} AND emoji = ${emoji}
      LIMIT 1
    `)

    if ((existing.rows ?? []).length > 0) {
      await db.execute(sql`
        DELETE FROM dk_reactions
        WHERE pin_id = ${pinId} AND user_id = ${user.id} AND emoji = ${emoji}
      `)
    } else {
      await db.execute(sql`
        INSERT INTO dk_reactions (pin_id, user_id, emoji)
        VALUES (${pinId}, ${user.id}, ${emoji})
      `)
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleApiError(error)
  }
}
