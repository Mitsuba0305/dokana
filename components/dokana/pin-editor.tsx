'use client'

import { ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  ACTIVITIES,
  IMAGE_MIMES,
  MAX_MEDIA_BYTES,
  MAX_MEDIA_PER_PIN,
  MAX_MESSAGE_LENGTH,
  MAX_VIDEO_SECONDS,
  MOODS,
  PIN_EMOJIS,
  VIDEO_MIMES,
  extractFirstEmoji,
} from '@/lib/constants'
import type { Pin } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ChoiceGrid } from './choice-grid'
import type { LatLng } from './pin-map'

type Props =
  | {
      mode: 'create'
      position: LatLng
      pin?: undefined
      onEmojiChange?: (emoji: string) => void
      onDone: (id: string) => void
      onCancel: () => void
    }
  | {
      mode: 'edit'
      pin: Pin
      position?: undefined
      onEmojiChange?: undefined
      onDone: (id: string) => void
      onCancel: () => void
    }

type PendingFile = { id: string; file: File; url: string; kind: 'image' | 'video' }

const emojiOptions = PIN_EMOJIS.map((e) => ({ key: e, emoji: e }))

function parseInitialCustomActivity(act: string | null | undefined) {
  if (!act || !act.startsWith('custom:')) return { emoji: '✨', label: '' }
  const rest = act.slice(7)
  const idx = rest.indexOf(':')
  if (idx <= 0) return { emoji: '✨', label: '' }
  return { emoji: rest.slice(0, idx), label: rest.slice(idx + 1) }
}

function videoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url)
      resolve(video.duration)
    }
    video.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('動画を読み込めませんでした'))
    }
    video.src = url
  })
}

export function PinEditor(props: Props) {
  const { mode, pin, onDone, onCancel } = props
  const [emoji, setEmoji] = useState<string>(pin?.emoji ?? PIN_EMOJIS[0])
  const [customPinEmoji, setCustomPinEmoji] = useState<string>(
    pin?.emoji && !(PIN_EMOJIS as readonly string[]).includes(pin.emoji) ? pin.emoji : '',
  )
  const [mood, setMood] = useState<string | null>(pin?.mood ?? null)
  const [activity, setActivity] = useState<string | null>(pin?.activity ?? null)
  const initialCustom = parseInitialCustomActivity(pin?.activity)
  const [customActEmoji, setCustomActEmoji] = useState(initialCustom.emoji)
  const [customActLabel, setCustomActLabel] = useState(initialCustom.label)

  const [message, setMessage] = useState(pin?.message ?? '')
  const [published, setPublished] = useState(pin?.published ?? true)
  const [pending, setPending] = useState<PendingFile[]>([])
  const [removed, setRemoved] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const existing = (pin?.media ?? []).filter((m) => !removed.includes(m.id))
  const mediaCount = existing.length + pending.length

  useEffect(() => {
    return () => pending.forEach((p) => URL.revokeObjectURL(p.url))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function chooseEmoji(key: string | null) {
    if (!key) return
    setEmoji(key)
    setCustomPinEmoji('')
    props.onEmojiChange?.(key)
  }

  function handleCustomPinEmoji(val: string) {
    setCustomPinEmoji(val)
    const extracted = extractFirstEmoji(val)
    if (extracted) {
      setEmoji(extracted)
      setCustomPinEmoji(extracted)
      props.onEmojiChange?.(extracted)
    }
  }

  function handlePresetActivity(key: string | null) {
    setActivity(key)
    if (key) setCustomActLabel('')
  }

  function updateCustomActivity(nextEmoji: string, nextLabel: string) {
    const trimmed = nextLabel.trim()
    if (!trimmed) {
      if (activity?.startsWith('custom:')) setActivity(null)
      return
    }
    const safeEmoji = extractFirstEmoji(nextEmoji) ?? '✨'
    setActivity(`custom:${safeEmoji}:${trimmed}`)
  }

  async function onFiles(files: FileList | null) {
    if (!files) return
    setError(null)
    const next: PendingFile[] = []
    for (const file of Array.from(files)) {
      if (mediaCount + next.length >= MAX_MEDIA_PER_PIN) {
        setError(`写真・動画は${MAX_MEDIA_PER_PIN}つまでです`)
        break
      }
      if (file.size > MAX_MEDIA_BYTES) {
        setError('ファイルサイズは4MBまでです')
        continue
      }
      const isImage = IMAGE_MIMES.includes(file.type)
      const isVideo = VIDEO_MIMES.includes(file.type)
      if (!isImage && !isVideo) {
        setError('対応していないファイル形式です')
        continue
      }
      if (isVideo) {
        const duration = await videoDuration(file).catch(() => Infinity)
        if (!(duration <= MAX_VIDEO_SECONDS + 0.05)) {
          setError(`動画は${MAX_VIDEO_SECONDS}秒以下にしてください`)
          continue
        }
      }
      next.push({
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
        kind: isVideo ? 'video' : 'image',
      })
    }
    setPending((p) => [...p, ...next])
    if (fileRef.current) fileRef.current.value = ''
  }

  function removePending(id: string) {
    setPending((list) => {
      const target = list.find((p) => p.id === id)
      if (target) URL.revokeObjectURL(target.url)
      return list.filter((p) => p.id !== id)
    })
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const body = { emoji, mood, activity, message, published }
      let id = pin?.id
      if (mode === 'create') {
        const res = await fetch('/api/pins', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...body, ...props.position }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error ?? '保存できませんでした')
        id = data.id
      } else {
        const res = await fetch(`/api/pins/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error((await res.json()).error ?? '保存できませんでした')
        for (const mediaId of removed) {
          await fetch(`/api/media/${mediaId}`, { method: 'DELETE' })
        }
      }
      for (const p of pending) {
        const form = new FormData()
        form.append('file', p.file)
        const res = await fetch(`/api/pins/${id}/media`, { method: 'POST', body: form })
        if (!res.ok) throw new Error((await res.json()).error ?? 'アップロードに失敗しました')
      }
      onDone(id as string)
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存できませんでした')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-6 pb-2">
      <div className="flex flex-col gap-2">
        <ChoiceGrid legend="ピンの絵文字" options={emojiOptions} value={emoji} onChange={chooseEmoji} columns={8} />
        <div className="flex items-center gap-2">
          <label htmlFor="custom-pin-emoji" className="text-xs text-muted-foreground">
            または好きな絵文字を入力：
          </label>
          <input
            id="custom-pin-emoji"
            type="text"
            value={customPinEmoji}
            onChange={(e) => handleCustomPinEmoji(e.target.value)}
            placeholder="🦖"
            className="h-9 w-16 rounded-lg border border-input bg-background text-center text-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <span className="text-xs text-muted-foreground">選択中: {emoji}</span>
        </div>
      </div>

      <ChoiceGrid legend="今の気持ち" options={MOODS} value={mood} onChange={setMood} allowEmpty />

      <div className="flex flex-col gap-2">
        <ChoiceGrid
          legend="今していること"
          options={ACTIVITIES}
          value={activity}
          onChange={handlePresetActivity}
          columns={5}
          allowEmpty
        />
        <div className="flex items-center gap-2">
          <input
            type="text"
            aria-label="カスタムの絵文字"
            value={customActEmoji}
            onChange={(e) => {
              const extracted = extractFirstEmoji(e.target.value)
              const val = extracted ?? e.target.value
              setCustomActEmoji(val)
              updateCustomActivity(val, customActLabel)
            }}
            placeholder="✨"
            className="h-10 w-12 shrink-0 rounded-lg border border-input bg-background text-center text-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <input
            type="text"
            aria-label="自由に今していることを入力"
            value={customActLabel}
            maxLength={15}
            onChange={(e) => {
              setCustomActLabel(e.target.value)
              updateCustomActivity(customActEmoji, e.target.value)
            }}
            placeholder="自由入力（例：ギター練習）"
            className="h-10 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="pin-message" className="text-sm font-bold">
          ひとこと
        </label>
        <textarea
          id="pin-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          rows={3}
          placeholder="いまの様子を書いてみよう"
          className="resize-none rounded-xl border border-input bg-background px-4 py-3 text-base leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <span className="self-end text-xs text-muted-foreground">
          {message.length}/{MAX_MESSAGE_LENGTH}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-bold">写真・動画（動画は{MAX_VIDEO_SECONDS}秒以下）</span>
        <div className="grid grid-cols-4 gap-2">
          {existing.map((m) => (
            <MediaThumb
              key={m.id}
              src={'/api/media/' + m.id}
              kind={m.kind}
              onRemove={() => setRemoved((r) => [...r, m.id])}
            />
          ))}
          {pending.map((p) => (
            <MediaThumb key={p.id} src={p.url} kind={p.kind} onRemove={() => removePending(p.id)} />
          ))}
          {mediaCount < MAX_MEDIA_PER_PIN && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border text-muted-foreground hover:bg-secondary"
            >
              <ImagePlus className="size-5" aria-hidden="true" />
              <span className="text-xs">追加</span>
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept={[...IMAGE_MIMES, ...VIDEO_MIMES].join(',')}
          multiple
          className="sr-only"
          aria-label="写真・動画を選ぶ"
          onChange={(e) => onFiles(e.target.files)}
        />
      </div>

      <label className="flex items-center justify-between gap-4 rounded-xl bg-secondary px-4 py-3">
        <span className="flex flex-col">
          <span className="text-sm font-bold">つながりに公開</span>
          <span className="text-xs leading-relaxed text-muted-foreground">
            オフにすると自分だけに表示されます
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={published}
          onChange={(e) => setPublished(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            'relative h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
            published ? 'bg-primary' : 'bg-muted-foreground/40',
          )}
        >
          <span
            className={cn(
              'absolute top-1 size-5 rounded-full bg-card shadow transition-all',
              published ? 'left-6' : 'left-1',
            )}
          />
        </span>
      </label>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="button" variant="secondary" className="h-12 flex-1" onClick={onCancel} disabled={saving}>
          キャンセル
        </Button>
        <Button type="submit" className="h-12 flex-[2] text-base font-bold" disabled={saving}>
          {saving ? '保存中…' : mode === 'create' ? (published ? 'ピンを公開' : 'ピンを保存') : '更新する'}
        </Button>
      </div>
      <p className="text-center text-xs text-muted-foreground">ピンは作成から24時間で自動的に消えます</p>
    </form>
  )
}

function MediaThumb({
  src,
  kind,
  onRemove,
}: {
  src: string
  kind: 'image' | 'video'
  onRemove: () => void
}) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-xl bg-secondary">
      {kind === 'video' ? (
        <video src={src} muted playsInline loop autoPlay className="size-full object-cover" />
      ) : (
        <img src={src} alt="追加した写真" className="size-full object-cover" />
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label="削除"
        className="absolute right-1 top-1 flex size-7 items-center justify-center rounded-full bg-foreground/80 text-background"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}
      
