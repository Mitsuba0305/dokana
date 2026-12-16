import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PinContent } from '@/components/dokana/pin-content'
import { findActivity, findMood } from '@/lib/constants'
import { getSharedPin } from '@/lib/pins'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const pin = await getSharedPin(id)
  if (!pin) return { title: 'Dokana' }
  const mood = findMood(pin.mood)
  const activity = findActivity(pin.activity)
  const title = `${pin.emoji} ${pin.author.name}のピン | Dokana`
  const description =
    [mood?.label, activity?.label, pin.message].filter(Boolean).join(' / ') || '地図に刺したピンをシェアしました'
  const image = pin.media.find((m) => m.kind === 'image')
  return {
    title,
    description,
    openGraph: { title, description, images: image ? [`/api/media/${image.id}`] : undefined },
  }
}

export default async function SharedPinPage({ params }: Props) {
  const { id } = await params
  const pin = await getSharedPin(id)
  if (!pin) notFound()

  const mapUrl = `https://www.openstreetmap.org/?mlat=${pin.lat}&mlon=${pin.lng}#map=16/${pin.lat}/${pin.lng}`

  return (
    <main className="flex min-h-dvh flex-col items-center px-5 py-10">
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link href="/" className="font-heading self-center text-3xl font-extrabold tracking-tight">
          Dokana
        </Link>
        <article className="flex flex-col gap-5 rounded-3xl bg-card p-6 shadow-sm">
          <PinContent pin={pin} />
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-primary underline underline-offset-4"
          >
            地図で場所を見る
          </a>
        </article>
        <p className="text-center text-sm leading-relaxed text-muted-foreground">
          このピンは24時間で消えます。
          <br />
          <Link href="/" className="font-bold text-foreground underline underline-offset-4">
            Dokanaで自分もピンを刺してみる
          </Link>
        </p>
      </div>
    </main>
  )
}
