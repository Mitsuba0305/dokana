'use client'

import { AlertCircle, Loader2, MapPin, Plus, Users, X } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState } from 'react'
import useSWR from 'swr'
import { Button } from '@/components/ui/button'
import { PIN_EMOJIS, TOKYO_STATION } from '@/lib/constants'
import type { Me, Pin } from '@/lib/types'
import { FriendsSheet } from './friends-sheet'
import type { LatLng } from './pin-map'
import { PinDetail } from './pin-detail'
import { PinEditor } from './pin-editor'
import { Sheet } from './sheet'

const PinMap = dynamic(() => import('./pin-map'), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-secondary text-muted-foreground">
      地図を読み込み中…
    </div>
  ),
})

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('読み込みに失敗しました')
  return res.json()
}

type Panel =
  | { type: 'none' }
  | { type: 'detail'; pinId: string }
  | { type: 'edit'; pinId: string }
  | { type: 'create'; pos: LatLng }
  | { type: 'friends' }

export function DokanaApp({ me }: { me: Me }) {
  const { data, mutate } = useSWR<{ pins: Pin[] }>('/api/pins', fetcher, {
    refreshInterval: 30000,
  })
  const pins = data?.pins ?? []

  const [center, setCenter] = useState<LatLng>(TOKYO_STATION)
  const [myLocation, setMyLocation] = useState<LatLng | null>(null)
  const [locationError, setLocationError] = useState<{ title: string; hint: string } | null>(
    null,
  )
  const [recenterKey, setRecenterKey] = useState(0)
  const [placing, setPlacing] = useState(false)
  const [panel, setPanel] = useState<Panel>({ type: 'none' })
  const [draftEmoji, setDraftEmoji] = useState<string>(PIN_EMOJIS[0])

  const [locating, setLocating] = useState(false)

  const moveTo = useCallback((pos: LatLng) => {
    setCenter(pos)
    setRecenterKey((k) => k + 1)
  }, [])

  const fallbackToTokyo = useCallback(
    (title: string, hint: string) => {
      setLocating(false)
      setLocationError({ title, hint })
      moveTo(TOKYO_STATION)
    },
    [moveTo],
  )

  const handleSuccess = useCallback(
    (p: GeolocationPosition) => {
      const pos = { lat: p.coords.latitude, lng: p.coords.longitude }
      setLocating(false)
      setLocationError(null)
      setMyLocation(pos)
      moveTo(pos)
    },
    [moveTo],
  )

  const handleFailure = useCallback(
    (err: GeolocationPositionError) => {
      if (err.code === err.PERMISSION_DENIED) {
        const inFrame = window.self !== window.top
        fallbackToTokyo(
          '位置情報の利用が拒否されました',
          inFrame
            ? 'プレビュー画面の中では位置情報がブロックされることがあります。新しいタブで開いてお試しください。'
            : 'ブラウザのアドレスバー横の設定（またはスマホの設定 → ブラウザ → 位置情報）から「許可」にして、もう一度ボタンを押してください。',
        )
      } else if (err.code === err.POSITION_UNAVAILABLE) {
        fallbackToTokyo(
          '現在地を特定できませんでした',
          '端末の位置情報サービス（GPS）がオフになっていないか確認してください。屋内では電波が届きにくいことがあります。',
        )
      } else {
        fallbackToTokyo(
          '位置情報の取得がタイムアウトしました',
          '電波の良い場所で、もう一度「現在地に移動」を押してください。',
        )
      }
    },
    [fallbackToTokyo],
  )

  // Must be called directly from a tap handler: mobile browsers only show the
  // permission prompt for geolocation requests made during a user gesture.
  const locate = useCallback(() => {
    if (!window.isSecureContext) {
      fallbackToTokyo(
        '安全な接続（https）ではないため位置情報が使えません',
        'https:// から始まるURLでページを開いてください。',
      )
      return
    }
    if (!('geolocation' in navigator)) {
      fallbackToTokyo(
        'このブラウザは位置情報に対応していません',
        '別のブラウザ（Safari や Chrome の最新版）でお試しください。',
      )
      return
    }
    setLocating(true)
    setLocationError(null)
    navigator.geolocation.getCurrentPosition(
      handleSuccess,
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          handleFailure(err)
          return
        }
        // High-accuracy GPS often times out indoors; retry once with network-based positioning.
        navigator.geolocation.getCurrentPosition(handleSuccess, handleFailure, {
          enableHighAccuracy: false,
          timeout: 15000,
          maximumAge: 300000,
        })
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    )
  }, [fallbackToTokyo, handleFailure, handleSuccess])

  useEffect(() => {
    // Auto-locate only when permission was already granted, so no prompt appears without a tap.
    if (!navigator.permissions?.query || !('geolocation' in navigator)) return
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (status.state === 'granted') {
          navigator.geolocation.getCurrentPosition(handleSuccess, () => {}, {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 300000,
          })
        }
      })
      .catch(() => {})
  }, [handleSuccess])

  const selectedPin =
    panel.type === 'detail' || panel.type === 'edit'
      ? (pins.find((p) => p.id === panel.pinId) ?? null)
      : null

  function handleMapClick(pos: LatLng) {
    if (!placing) return
    setPlacing(false)
    setDraftEmoji(PIN_EMOJIS[0])
    setPanel({ type: 'create', pos })
  }

  function startPlacing() {
    setPanel({ type: 'none' })
    setPlacing(true)
  }

  function placeAtMyLocation() {
    setPlacing(false)
    setDraftEmoji(PIN_EMOJIS[0])
    setPanel({ type: 'create', pos: myLocation ?? center })
  }

  const close = () => setPanel({ type: 'none' })
  const draft = panel.type === 'create' ? { ...panel.pos, emoji: draftEmoji } : null

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <main className="absolute inset-0 z-0">
        <h1 className="sr-only">Dokana 地図</h1>
        <PinMap
          center={center}
          myLocation={myLocation}
          pins={pins}
          draft={draft}
          selectedId={selectedPin?.id ?? null}
          placing={placing}
          recenterKey={recenterKey}
          onMapClick={handleMapClick}
          onPinClick={(pin) => {
            setPlacing(false)
            setPanel({ type: 'detail', pinId: pin.id })
          }}
        />
      </main>

      <header className="pointer-events-none absolute inset-x-0 top-0 z-[500] flex items-start justify-between gap-3 p-3">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-card py-1.5 pl-1.5 pr-4 shadow-md">
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-full bg-secondary text-xl"
          >
            {me.avatar}
          </span>
          <span className="font-heading text-xl font-extrabold tracking-tight">Dokana</span>
        </div>
        <Button
          variant="secondary"
          className="pointer-events-auto h-11 gap-2 rounded-full bg-card px-4 shadow-md hover:bg-secondary"
          onClick={() => {
            setPlacing(false)
            setPanel({ type: 'friends' })
          }}
        >
          <Users className="size-5" aria-hidden="true" />
          <span className="text-sm font-bold">つながり</span>
        </Button>
      </header>

      {placing && (
        <div className="pointer-events-none absolute inset-x-0 top-20 z-[500] flex justify-center px-4">
          <p
            role="status"
            className="pointer-events-auto flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm text-background shadow-md"
          >
            地図をタップしてピンを刺そう
            <button
              type="button"
              onClick={() => setPlacing(false)}
              aria-label="ピンを刺すのをやめる"
              className="rounded-full p-0.5 hover:bg-muted-foreground/30"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </p>
        </div>
      )}

      {panel.type === 'none' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex flex-col gap-3 p-4 pb-8">
          {locationError && (
            <div
              role="alert"
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-destructive/30 bg-card p-4 shadow-lg"
            >
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-sm font-bold text-foreground">{locationError.title}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {locationError.hint}
                </p>
                <p className="text-xs text-muted-foreground">いまは東京駅周辺を表示しています。</p>
              </div>
              <button
                type="button"
                onClick={() => setLocationError(null)}
                aria-label="メッセージを閉じる"
                className="rounded-full p-1 text-muted-foreground hover:bg-secondary"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          )}
          <div className="flex items-end justify-between gap-3">
          <Button
            variant="secondary"
            onClick={locate}
            disabled={locating}
            aria-busy={locating}
            className="pointer-events-auto h-14 gap-2 rounded-full border-2 border-primary bg-card px-5 text-base font-bold text-foreground shadow-lg hover:bg-secondary"
          >
            {locating ? (
              <Loader2 className="size-5 animate-spin text-primary" aria-hidden="true" />
            ) : (
              <span aria-hidden="true">📍</span>
            )}
            {locating ? '取得中…' : '現在地に移動'}
          </Button>
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            {placing && (
              <Button
                variant="secondary"
                onClick={placeAtMyLocation}
                className="h-11 gap-2 rounded-full bg-card px-4 shadow-md hover:bg-secondary"
              >
                <MapPin className="size-4" aria-hidden="true" />
                <span className="text-sm font-bold">現在地に刺す</span>
              </Button>
            )}
            <Button
              onClick={placing ? () => setPlacing(false) : startPlacing}
              className="h-14 gap-2 rounded-full px-6 text-base font-bold shadow-lg"
            >
              {placing ? (
                <X className="size-5" aria-hidden="true" />
              ) : (
                <Plus className="size-5" aria-hidden="true" />
              )}
              {placing ? 'やめる' : 'ピンを刺す'}
            </Button>
          </div>
          </div>
        </div>
      )}

      {panel.type === 'create' && (
        <Sheet title="新しいピン" onClose={close}>
          <PinEditor
            mode="create"
            position={panel.pos}
            onEmojiChange={setDraftEmoji}
            onDone={async (id) => {
              await mutate()
              setPanel({ type: 'detail', pinId: id })
            }}
            onCancel={close}
          />
        </Sheet>
      )}

      {panel.type === 'edit' && selectedPin && (
        <Sheet title="ピンを編集" onClose={close}>
          <PinEditor
            mode="edit"
            pin={selectedPin}
            onDone={async (id) => {
              await mutate()
              setPanel({ type: 'detail', pinId: id })
            }}
            onCancel={() => setPanel({ type: 'detail', pinId: selectedPin.id })}
          />
        </Sheet>
      )}

      {panel.type === 'detail' && selectedPin && (
        <Sheet title={`${selectedPin.author.name}のピン`} onClose={close}>
          <PinDetail
            pin={selectedPin}
            onEdit={() => setPanel({ type: 'edit', pinId: selectedPin.id })}
            onDeleted={async () => {
              close()
              await mutate()
            }}
            onChanged={() => mutate()}
          />
        </Sheet>
      )}

      {panel.type === 'friends' && (
        <Sheet title="つながり" onClose={close}>
          <FriendsSheet me={me} onChanged={() => mutate()} />
        </Sheet>
      )}
    </div>
  )
}
