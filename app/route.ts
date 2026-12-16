import { randomUUID } from 'node:crypto'
import { and, count, eq, gt } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { media, pins } from '@/lib/db/schema'
import { IMAGE_MIMES, MAX_MEDIA_BYTES, MAX_MEDIA_PER_PIN, VIDEO_MIMES } from '@/lib/constants'
import { handleApiError, jsonError } from '@/lib/api'
import { requireUser } from '@/lib/session'

type Ctx = { params: Promise<{ id: string }> }

export async function POST(req: Request, { params }: Ctx) {
  try {
    const me = await requireUser()
    const { id } = await params

    const [pin] = await db
      .select({ id: pins.id })
      .from(pins)
      .where(and(eq(pins.id, id), eq(pins.userId, me.id), gt(pins.expiresAt, new Date())))
      .limit(1)
    if (!pin) return jsonError('ピンが見つかりません', 404)

    const [{ value: existing }] = await db
      .select({ value: count() })
      .from(media)
      .where(eq(media.pinId, id))
    if (existing >= MAX_MEDIA_PER_PIN) {
      return jsonError(`写真・動画は${MAX_MEDIA_PER_PIN}つまでです`, 400)
    }

    const form = await req.formData().catch(() => null)
    const file = form?.get('file')
    if (!(file instanceof File)) return jsonError('ファイルがありません', 400)
    if (file.size === 0 || file.size > MAX_MEDIA_BYTES) {
      return jsonError('ファイルサイズは4MBまでです', 400)
    }
    const mime = file.type
    const kind = IMAGE_MIMES.includes(mime) ? 'image' : VIDEO_MIMES.includes(mime) ? 'video' : null
    if (!kind) return jsonError('対応していないファイル形式です', 400)

    const mediaId = randomUUID()
    await db.insert(media).values({
      id: mediaId,
      pinId: id,
      userId: me.id,
      kind,
      mime,
      data: Buffer.from(await file.arrayBuffer()),
    })
    return NextResponse.json({ id: mediaId, kind }, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
