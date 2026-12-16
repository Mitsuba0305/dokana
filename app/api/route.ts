import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { pins } from '@/lib/db/schema'
import { PIN_LIFETIME_MS } from '@/lib/constants'
import { handleApiError, jsonError, readJson } from '@/lib/api'
import { getVisiblePins, parseLatLng, parsePinInput } from '@/lib/pins'
import { requireUser } from '@/lib/session'

export async function GET() {
  try {
    const me = await requireUser()
    const list = await getVisiblePins(me.id)
    return NextResponse.json({ pins: list })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(req: Request) {
  try {
    const me = await requireUser()
    const body = await readJson(req)
    const input = parsePinInput(body)
    const position = parseLatLng(body)
    if (!input || !position) return jsonError('ピンの内容が正しくありません', 400)

    const id = randomUUID()
    const now = Date.now()
    await db.insert(pins).values({
      id,
      userId: me.id,
      ...position,
      ...input,
      createdAt: new Date(now),
      expiresAt: new Date(now + PIN_LIFETIME_MS),
    })
    return NextResponse.json({ id }, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
