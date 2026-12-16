import { and, eq, gt } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { media, pins } from '@/lib/db/schema'
import { handleApiError, jsonError } from '@/lib/api'
import { getCurrentUser, requireUser } from '@/lib/session'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(req: Request, { params }: Ctx) {
  try {
    const { id } = await params
    const [row] = await db
      .select({
        mime: media.mime,
        data: media.data,
        ownerId: media.userId,
        published: pins.published,
      })
      .from(media)
      .innerJoin(pins, eq(pins.id, media.pinId))
      .where(and(eq(media.id, id), gt(pins.expiresAt, new Date())))
      .limit(1)
    if (!row) return jsonError('見つかりません', 404)

    if (!row.published) {
      const viewer = await getCurrentUser()
      if (viewer?.id !== row.ownerId) return jsonError('見つかりません', 404)
    }

    const data = row.data
    const total = data.length
    const baseHeaders = {
      'Content-Type': row.mime,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    }

    const range = req.headers.get('range')
    const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range) : null
    if (match) {
      const start = match[1] ? Number(match[1]) : Math.max(0, total - Number(match[2]))
      const end = match[1] && match[2] ? Math.min(Number(match[2]), total - 1) : total - 1
      if (start >= total || start > end) {
        return new NextResponse(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } })
      }
      return new NextResponse(new Uint8Array(data.subarray(start, end + 1)), {
        status: 206,
        headers: {
          ...baseHeaders,
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Content-Length': String(end - start + 1),
        },
      })
    }

    return new NextResponse(new Uint8Array(data), {
      headers: { ...baseHeaders, 'Content-Length': String(total) },
    })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const me = await requireUser()
    const { id } = await params
    const deleted = await db
      .delete(media)
      .where(and(eq(media.id, id), eq(media.userId, me.id)))
      .returning({ id: media.id })
    if (deleted.length === 0) return jsonError('見つかりません', 404)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleApiError(error)
  }
}
