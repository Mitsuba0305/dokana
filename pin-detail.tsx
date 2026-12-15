'use client'

import { Clock, Lock, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { findActivity, findMood } from '@/lib/constants'
import type { Pin } from '@/lib/types'
import { PinContent } from './pin-content'
import { ShareButtons } from './share-buttons'

export function remainingLabel(expiresAt: string) {
  const ms = new Date(expiresAt).getTime() - Date.now()
  if (ms <= 0) return 'まもなく消えます'
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  return h > 0 ? `あと${h}時間${m}分で消えます` : `あと${m}分で消えます`
}

export function shareText(pin: Pin) {
  const mood = findMood(pin.mood)
  const activity = findActivity(pin.activity)
  const parts = [
    `${pin.emoji} ${pin.author.name}のピン`,
    mood ? `気持ち: ${mood.label}` : null,
    activity ? `いま: ${activity.label}` : null,
    pin.message || null,
  ].filter(Boolean)
  return `${parts.join(' / ')} #Dokana`
}

export function PinDetail({
  pin,
  onEdit,
  onDeleted,
  onChanged,
}: {
  pin: Pin
  onEdit: () => void
  onDeleted: () => void
  onChanged: () => void
}) {
  const [deleting, setDeleting] = useState(false)
  const [publishing, setPublishing] = useState(false)

  async function remove() {
    if (!window.confirm('このピンを削除しますか？')) return
    setDeleting(true)
    const res = await fetch(`/api/pins/${pin.id}`, { method: 'DELETE' })
    if (res.ok) onDeleted()
    else setDeleting(false)
  }

  async function publish() {
    setPublishing(true)
    await fetch(`/api/pins/${pin.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emoji: pin.emoji,
        mood: pin.mood,
        activity: pin.activity,
        message: pin.message,
        published: true,
      }),
    })
    setPublishing(false)
    onChanged()
  }

  return (
    <div className="flex flex-col gap-5 pb-2">
      <PinContent pin={pin} />

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="size-3.5" aria-hidden="true" />
        {remainingLabel(pin.expiresAt)}
        {pin.isMine && !pin.published && (
          <span className="ml-2 flex items-center gap-1">
            <Lock className="size-3.5" aria-hidden="true" />
            非公開
          </span>
        )}
      </p>

      {pin.published ? (
        <ShareButtons pin={pin} />
      ) : (
        pin.isMine && (
          <Button onClick={publish} disabled={publishing} className="h-12 text-base font-bold">
            {publishing ? '公開中…' : 'つながりに公開する'}
          </Button>
        )
      )}

      {pin.isMine && (
        <div className="flex gap-2">
          <Button variant="secondary" className="h-11 flex-1 gap-2" onClick={onEdit}>
            <Pencil className="size-4" aria-hidden="true" />
            編集
          </Button>
          <Button
            variant="secondary"
            className="h-11 flex-1 gap-2 text-destructive hover:text-destructive"
            onClick={remove}
            disabled={deleting}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            削除
          </Button>
        </div>
      )}
    </div>
  )
}
