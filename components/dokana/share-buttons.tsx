'use client'

import { Check, Link2, Share2 } from 'lucide-react'
import { useState } from 'react'
import type { Pin } from '@/lib/types'
import { shareText } from './pin-detail'

export function ShareButtons({ pin }: { pin: Pin }) {
  const [copied, setCopied] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const url = typeof window !== 'undefined' ? `${window.location.origin}/p/${pin.id}` : `/p/${pin.id}`
  const text = shareText(pin)

  function openWindow(href: string) {
    window.open(href, '_blank', 'noopener,noreferrer')
  }

  async function copyLink() {
    await navigator.clipboard.writeText(`${text}\n${url}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function shareNative(forInstagram: boolean) {
    setNote(null)
    if (!navigator.share) {
      await copyLink()
      setNote(
        forInstagram
          ? 'リンクをコピーしました。Instagramのストーリーやメッセージに貼り付けてください。'
          : 'リンクをコピーしました。',
      )
      return
    }
    const data: ShareData = { title: 'Dokana', text, url }
    const image = pin.media.find((m) => m.kind === 'image')
    if (forInstagram && image) {
      try {
        const blob = await fetch(`/api/media/${image.id}`).then((r) => r.blob())
        const file = new File([blob], 'dokana.jpg', { type: blob.type })
        if (navigator.canShare?.({ files: [file] })) data.files = [file]
      } catch {}
    }
    try {
      await navigator.share(data)
    } catch {}
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-bold">シェアする</span>
      <div className="grid grid-cols-4 gap-2">
        <ShareTile
          label="LINE"
          onClick={() =>
            openWindow(`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`)
          }
          badge={<span className="text-[11px] font-extrabold">LINE</span>}
          badgeClass="bg-[#06c755] text-white"
        />
        <ShareTile
          label="Instagram"
          onClick={() => shareNative(true)}
          badge={<span className="text-[11px] font-extrabold">IG</span>}
          badgeClass="bg-[#e1306c] text-white"
        />
        <ShareTile
          label="X"
          onClick={() =>
            openWindow(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`)
          }
          badge={<span className="text-sm font-extrabold">X</span>}
          badgeClass="bg-foreground text-background"
        />
        <ShareTile
          label={copied ? 'コピー済み' : 'その他'}
          onClick={() => shareNative(false)}
          badge={copied ? <Check className="size-4" /> : navigatorHasShare() ? <Share2 className="size-4" /> : <Link2 className="size-4" />}
          badgeClass="bg-secondary text-foreground"
        />
      </div>
      {note && <p className="text-xs leading-relaxed text-muted-foreground">{note}</p>}
    </div>
  )
}

function navigatorHasShare() {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function'
}

function ShareTile({
  label,
  onClick,
  badge,
  badgeClass,
}: {
  label: string
  onClick: () => void
  badge: React.ReactNode
  badgeClass: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 rounded-xl py-2 hover:bg-secondary"
    >
      <span aria-hidden="true" className={`flex size-11 items-center justify-center rounded-full ${badgeClass}`}>
        {badge}
      </span>
      <span className="text-xs font-medium">{label}</span>
    </button>
  )
}
