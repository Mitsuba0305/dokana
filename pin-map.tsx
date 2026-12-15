'use client'

import L from 'leaflet'
import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import type { Pin } from '@/lib/types'

export type LatLng = { lat: number; lng: number }

type Props = {
  center: LatLng
  myLocation: LatLng | null
  pins: Pin[]
  draft: (LatLng & { emoji: string }) | null
  selectedId: string | null
  placing: boolean
  recenterKey: number
  onMapClick: (pos: LatLng) => void
  onPinClick: (pin: Pin) => void
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

function pinIcon(emoji: string, classes: string) {
  return L.divIcon({
    className: `dokana-pin ${classes}`,
    html: `<div class="dokana-pin-inner"><span>${escapeHtml(emoji)}</span></div>`,
    iconSize: [44, 44],
    iconAnchor: [6, 50],
  })
}

const meIcon = L.divIcon({
  className: '',
  html: '<div class="dokana-me-dot"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

function ClickHandler({ onMapClick }: { onMapClick: (pos: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

function Recenter({ center, recenterKey }: { center: LatLng; recenterKey: number }) {
  const map = useMap()
  useEffect(() => {
    map.flyTo([center.lat, center.lng], Math.max(map.getZoom(), 15), { duration: 0.8 })
    // Only recenter when the key changes, not on every center prop update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterKey, map])
  return null
}

function PlacingCursor({ placing }: { placing: boolean }) {
  const map = useMap()
  useEffect(() => {
    map.getContainer().style.cursor = placing ? 'crosshair' : ''
  }, [placing, map])
  return null
}

export default function PinMap({
  center,
  myLocation,
  pins,
  draft,
  selectedId,
  placing,
  recenterKey,
  onMapClick,
  onPinClick,
}: Props) {
  const markers = useMemo(
    () =>
      pins.map((pin) => ({
        pin,
        icon: pinIcon(
          pin.emoji,
          [pin.isMine ? '' : 'is-friend', pin.id === selectedId ? 'is-selected' : ''].join(' '),
        ),
      })),
    [pins, selectedId],
  )

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={15}
      zoomControl={false}
      className="size-full"
      attributionControl
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <ClickHandler onMapClick={onMapClick} />
      <Recenter center={center} recenterKey={recenterKey} />
      <PlacingCursor placing={placing} />
      {myLocation && (
        <Marker position={[myLocation.lat, myLocation.lng]} icon={meIcon} interactive={false} />
      )}
      {markers.map(({ pin, icon }) => (
        <Marker
          key={pin.id}
          position={[pin.lat, pin.lng]}
          icon={icon}
          title={`${pin.author.name}のピン`}
          eventHandlers={{ click: () => onPinClick(pin) }}
        />
      ))}
      {draft && (
        <Marker position={[draft.lat, draft.lng]} icon={pinIcon(draft.emoji, 'is-draft')} />
      )}
    </MapContainer>
  )
}
