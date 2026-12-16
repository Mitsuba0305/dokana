'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { AVATARS, extractFirstEmoji } from '@/lib/constants'
import { cn } from '@/lib/utils'

export function Onboarding() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState<string>(AVATARS[0])
  const [customEmojiInput, setCustomEmojiInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const [cookieBlocked, setCookieBlocked] = useState(false)

  function handleCustomAvatar(value: string) {
    setCustomEmojiInput(value)
    const extracted = extractFirstEmoji(value)
    if (extracted) {
      setAvatar(extracted)
      setCustomEmojiInput(extracted)
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)
    setCookieBlocked(false)
    try {
      const res = await fetch('/api/me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, avatar }),
        credentials: 'same-origin',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'はじめられませんでした')
        return
      }
      const check = await fetch('/api/me', { cache: 'no-store', credentials: 'same-origin' })
      const { user } = await check.json()
      if (!user) {
        setCookieBlocked(true)
        setError('ブラウザがCookieをブロックしているため、ログイン状態を保存できませんでした。')
        return
      }
      router.refresh()
    } catch {
      setError('通信に失敗しました。もう一度お試しください。')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-10">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <header className="flex flex-col items-center gap-3 text-center">
          <div
            aria-hidden="true"
            className="flex size-20 items-center justify-center rounded-full rounded-bl-md border-4 border-primary bg-card text-4xl shadow-lg -rotate-45"
          >
            <span className="rotate-45">{avatar}</span>
          </div>
          <h1 className="font-heading text-5xl font-extrabold tracking-tight">Dokana</h1>
          <p className="text-pretty leading-relaxed text-muted-foreground">
            {'いま、どこで、どんな気持ち？'}
            <br />
            {'地図にピンを刺して、繋がっている人にそっと伝えよう。ピンは24時間で消えます。'}
          </p>
        </header>

        <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-xl bg-card p-5 shadow-sm">
          <div className="flex flex-col gap-2">
            <label htmlFor="name" className="text-sm font-bold">
              ニックネーム
            </label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              required
              placeholder="例: はなこ"
              className="h-12 rounded-lg border border-input bg-background px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-bold">アイコン</legend>
            <div className="grid grid-cols-6 gap-2">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={avatar === a}
                  aria-label={`アイコン ${a}`}
                  onClick={() => {
                    setAvatar(a)
                    setCustomEmojiInput('')
                  }}
                  className={cn(
                    'flex aspect-square items-center justify-center rounded-lg text-2xl transition-colors',
                    avatar === a ? 'bg-accent ring-2 ring-foreground' : 'bg-secondary hover:bg-muted',
                  )}
                >
                  {a}
                </button>
              ))}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <label htmlFor="custom-avatar" className="text-xs text-muted-foreground">
                好きな絵文字を入力：
              </label>
              <input
                id="custom-avatar"
                type="text"
                value={customEmojiInput}
                onChange={(e) => handleCustomAvatar(e.target.value)}
                placeholder="🦄"
                className="h-9 w-16 rounded-lg border border-input bg-background text-center text-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </fieldset>

          {error && (
            <div role="alert" className="flex flex-col gap-2 text-sm text-destructive">
              <p className="leading-relaxed">{error}</p>
              {cookieBlocked && (
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-foreground underline underline-offset-4"
                >
                  新しいタブで開く
                </a>
              )}
            </div>
          )}

          <Button type="submit" size="lg" disabled={pending || !name.trim()} className="h-12 text-base font-bold">
            {pending ? 'じゅんび中…' : 'はじめる'}
          </Button>
          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            登録不要。この端末にアカウントが保存されます。
          </p>
        </form>
      </div>
    </main>
  )
}
