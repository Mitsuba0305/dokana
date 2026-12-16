import { and, asc, eq, or } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { connections, users } from '@/lib/db/schema'
import { handleApiError, jsonError, readJson } from '@/lib/api'
import { requireUser } from '@/lib/session'

export async function GET() {
  try {
    const me = await requireUser()
    const friends = await db
      .select({ id: users.id, name: users.name, avatar: users.avatar })
      .from(connections)
      .innerJoin(users, eq(users.id, connections.friendId))
      .where(eq(connections.userId, me.id))
      .orderBy(asc(connections.createdAt))
    return NextResponse.json({ friends })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(req: Request) {
  try {
    const me = await requireUser()
    const body = (await readJson(req)) as { code?: unknown } | null
    const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : ''
    if (!/^[A-Z0-9]{8}$/.test(code)) return jsonError('8文字のフレンドコードを入力してください', 400)

    const [friend] = await db
      .select({ id: users.id, name: users.name, avatar: users.avatar })
      .from(users)
      .where(eq(users.friendCode, code))
      .limit(1)
    if (!friend) return jsonError('このコードのユーザーが見つかりません', 404)
    if (friend.id === me.id) return jsonError('自分のコードは追加できません', 400)

    await db
      .insert(connections)
      .values([
        { userId: me.id, friendId: friend.id },
        { userId: friend.id, friendId: me.id },
      ])
      .onConflictDoNothing()
    return NextResponse.json({ friend }, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function DELETE(req: Request) {
  try {
    const me = await requireUser()
    const body = (await readJson(req)) as { friendId?: unknown } | null
    const friendId = typeof body?.friendId === 'string' ? body.friendId : ''
    if (!friendId) return jsonError('不正なリクエストです', 400)
    await db
      .delete(connections)
      .where(
        or(
          and(eq(connections.userId, me.id), eq(connections.friendId, friendId)),
          and(eq(connections.userId, friendId), eq(connections.friendId, me.id)),
        ),
      )
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleApiError(error)
  }
}
