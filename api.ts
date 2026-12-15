import 'server-only'
import { NextResponse } from 'next/server'
import { UnauthorizedError } from '@/lib/session'

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

export function handleApiError(error: unknown) {
  if (error instanceof UnauthorizedError) return jsonError('ログインが必要です', 401)
  console.error('[dokana] API error:', error)
  return jsonError('サーバーエラーが発生しました', 500)
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json()
  } catch {
    return null
  }
}
