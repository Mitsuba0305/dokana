'use client'

import { X } from 'lucide-react'
import { useEffect, useId } from 'react'

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  const titleId = useId()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <section
      role="dialog"
      aria-labelledby={titleId}
      className="absolute inset-x-0 bottom-0 z-[600] flex max-h-[78dvh] flex-col rounded-t-3xl bg-card shadow-2xl animate-in slide-in-from-bottom duration-200 md:inset-y-3 md:left-auto md:right-3 md:max-h-none md:w-96 md:rounded-3xl md:slide-in-from-right"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
        <h2 id={titleId} className="font-heading truncate text-lg font-extrabold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="閉じる"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary hover:bg-muted"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
    </section>
  )
}
