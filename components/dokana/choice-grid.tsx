'use client'

import { cn } from '@/lib/utils'

type Option = { key: string; emoji: string; label?: string }

export function ChoiceGrid({
  legend,
  options,
  value,
  onChange,
  columns = 4,
  allowEmpty = false,
}: {
  legend: string
  options: readonly Option[]
  value: string | null
  onChange: (key: string | null) => void
  columns?: 4 | 5 | 6 | 8
  allowEmpty?: boolean
}) {
  const cols = { 4: 'grid-cols-4', 5: 'grid-cols-5', 6: 'grid-cols-6', 8: 'grid-cols-8' }[columns]
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-bold">{legend}</legend>
      <div className={cn('grid gap-2', cols)}>
        {options.map((o) => {
          const active = value === o.key
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={active}
              aria-label={o.label ?? o.emoji}
              onClick={() => onChange(active && allowEmpty ? null : o.key)}
              className={cn(
                'flex flex-col items-center justify-center gap-1 rounded-xl py-2 transition-colors',
                active ? 'bg-accent text-accent-foreground ring-2 ring-foreground' : 'bg-secondary hover:bg-muted',
              )}
            >
              <span className="text-2xl leading-none" aria-hidden="true">
                {o.emoji}
              </span>
              {o.label && <span className="text-xs font-medium">{o.label}</span>}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
