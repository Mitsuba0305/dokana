import { findActivity, findMood } from '@/lib/constants'
import type { Pin } from '@/lib/types'

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
}

export function PinContent({ pin }: { pin: Pin }) {
  const mood = findMood(pin.mood)
  const activity = findActivity(pin.activity)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-14 shrink-0 items-center justify-center rounded-full rounded-bl-md border-[3px] border-primary bg-card text-3xl -rotate-45"
        >
          <span className="rotate-45">{pin.emoji}</span>
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="flex items-center gap-1.5 font-bold">
            <span aria-hidden="true">{pin.author.avatar}</span>
            <span className="truncate">{pin.author.name}</span>
            {pin.isMine && (
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">自分</span>
            )}
          </span>
          <span className="text-xs text-muted-foreground">{timeLabel(pin.createdAt)} に刺したピン</span>
        </div>
      </div>

      {(mood || activity) && (
        <dl className="flex flex-wrap gap-2">
          {mood && (
            <div className="flex items-center gap-2 rounded-full bg-accent px-3 py-1.5 text-accent-foreground">
              <dt className="sr-only">気持ち</dt>
              <dd className="flex items-center gap-1.5 text-sm font-bold">
                <span aria-hidden="true">{mood.emoji}</span>
                {mood.label}
              </dd>
            </div>
          )}
          {activity && (
            <div className="flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5">
              <dt className="sr-only">していること</dt>
              <dd className="flex items-center gap-1.5 text-sm font-bold">
                <span aria-hidden="true">{activity.emoji}</span>
                {activity.label}
              </dd>
            </div>
          )}
        </dl>
      )}

      {pin.message && (
        <p className="whitespace-pre-wrap text-pretty break-words leading-relaxed">{pin.message}</p>
      )}

      {pin.media.length > 0 && (
        <div className={pin.media.length === 1 ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-2 gap-2'}>
          {pin.media.map((m) =>
            m.kind === 'video' ? (
              <video
                key={m.id}
                src={`/api/media/${m.id}`}
                controls
                playsInline
                loop
                muted
                className="aspect-square w-full rounded-xl bg-secondary object-cover"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={m.id}
                src={`/api/media/${m.id}`}
                alt={`${pin.author.name}が投稿した写真`}
                className="aspect-square w-full rounded-xl bg-secondary object-cover"
              />
            ),
          )}
        </div>
      )}
    </div>
  )
}
