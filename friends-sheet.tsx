'use client'

import { Check, Copy, UserMinus } from 'lucide-react'
import { useState } from 'react'
import useSWR from 'swr'
import { Button } from '@/components/ui/button'
import type { Friend, Me } from '@/lib/types'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export function FriendsSheet({ me, onChanged }: { me: Me; onChanged: () => void }) {
  const { data, mutate } = useSWR<{ friends: Friend[] }>('/api/connections', fetcher)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [copied, setCopied] = useState(false)

  async function add(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)
    setSuccess(null)
    const res = await fetch('/api/connections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })
    const body = await res.json()
    setPending(false)
    if (!res.ok) {
      setError(body.error ?? '追加できませんでした')
      return
    }
    setCode('')
    setSuccess(`${body.friend.name}さんとつながりました`)
    await mutate()
    onChanged()
  }

  async function removeFriend(friend: Friend) {
    if (!window.confirm(`${friend.name}さんとのつながりを解除しますか？`)) return
    await fetch('/api/connections', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ friendId: friend.id }),
    })
    await mutate()
    onChanged()
  }

  async function copyCode() {
    await navigator.clipboard.writeText(me.friendCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const friends = data?.friends ?? []

  return (
    <div className="flex flex-col gap-6 pb-2">
      <section className="flex flex-col gap-2 rounded-xl bg-accent p-4 text-accent-foreground">
        <h3 className="text-sm font-bold">あなたのフレンドコード</h3>
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-2xl font-bold tracking-[0.2em]">{me.friendCode}</span>
          <Button size="sm" variant="secondary" className="gap-1.5 bg-card" onClick={copyCode}>
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'コピー済み' : 'コピー'}
          </Button>
        </div>
        <p className="text-xs leading-relaxed">このコードを友だちに伝えると、お互いのピンが見えるようになります。</p>
      </section>

      <form onSubmit={add} className="flex flex-col gap-2">
        <label htmlFor="friend-code" className="text-sm font-bold">
          友だちのコードを入力
        </label>
        <div className="flex gap-2">
          <input
            id="friend-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={8}
            autoComplete="off"
            placeholder="ABCD2345"
            className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 font-mono text-base uppercase tracking-widest outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button type="submit" className="h-11 px-5 font-bold" disabled={pending || code.length !== 8}>
            つながる
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="text-sm font-medium">
            {success}
          </p>
        )}
      </form>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-bold">つながっている人（{friends.length}）</h3>
        {friends.length === 0 ? (
          <p className="rounded-xl bg-secondary px-4 py-6 text-center text-sm leading-relaxed text-muted-foreground">
            まだ誰ともつながっていません
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {friends.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-secondary">
                <span className="flex items-center gap-3">
                  <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-secondary text-xl">
                    {f.avatar}
                  </span>
                  <span className="font-medium">{f.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => removeFriend(f)}
                  aria-label={`${f.name}さんとのつながりを解除`}
                  className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive"
                >
                  <UserMinus className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
