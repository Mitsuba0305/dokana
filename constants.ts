export const TOKYO_STATION = { lat: 35.681236, lng: 139.767125 }

export const PIN_EMOJIS = [
  '📍', '😀', '🥰', '😎', '🤔', '🥳', '🔥', '🌸',
  '⭐', '🍜', '☕', '🎵', '🐶', '🐱', '🌈', '💤',
  '🏠', '🏢', '🏫', '🌊', '⛰️', '🎡', '🍺', '🛍️',
] as const

export const AVATARS = ['🙂', '😺', '🐻', '🐰', '🦊', '🐧', '🐸', '🦄', '🐼', '🐯', '🐙', '🌻'] as const

export const REACTION_EMOJIS = ['❤️', '👍', '😂', '😮', '🥹', '🔥'] as const

export const MOODS = [
  { key: 'happy', label: '嬉しい', emoji: '😊' },
  { key: 'sad', label: '悲しい', emoji: '😢' },
  { key: 'nervous', label: 'ドキドキ', emoji: '💓' },
  { key: 'excited', label: 'ワクワク', emoji: '🤩' },
  { key: 'shy', label: '恥ずかしい', emoji: '😳' },
  { key: 'relaxed', label: 'ゆったり', emoji: '😌' },
  { key: 'tired', label: '疲れた', emoji: '😮‍💨' },
  { key: 'angry', label: '怒ってる', emoji: '😠' },
] as const

export const ACTIVITIES = [
  { key: 'work', label: '仕事', emoji: '💼' },
  { key: 'study', label: '勉強', emoji: '📚' },
  { key: 'meal', label: 'ご飯', emoji: '🍚' },
  { key: 'bath', label: 'お風呂', emoji: '🛁' },
  { key: 'exercise', label: '運動', emoji: '🏃' },
  { key: 'commute', label: '移動', emoji: '🚃' },
  { key: 'shopping', label: '買い物', emoji: '🛒' },
  { key: 'cafe', label: 'カフェ', emoji: '☕' },
  { key: 'play', label: '遊び', emoji: '🎮' },
  { key: 'sleep', label: '睡眠', emoji: '😴' },
] as const

export const MAX_MESSAGE_LENGTH = 280
export const MAX_MEDIA_PER_PIN = 4
export const MAX_MEDIA_BYTES = 4 * 1024 * 1024
export const MAX_VIDEO_SECONDS = 5
export const PIN_LIFETIME_MS = 24 * 60 * 60 * 1000

export const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const VIDEO_MIMES = ['video/mp4', 'video/webm', 'video/quicktime']

export function extractFirstEmoji(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' })
    const first = segmenter.segment(trimmed)[Symbol.iterator]().next().value?.segment
    if (first && /\p{Extended_Pictographic}/u.test(first)) return first
    return null
  }
  const match = trimmed.match(/\p{Extended_Pictographic}/u)
  return match ? match[0] : null
}

export function findMood(key: string | null | undefined) {
  return MOODS.find((m) => m.key === key) ?? null
}

export function findActivity(key: string | null | undefined) {
  if (!key) return null
  const preset = ACTIVITIES.find((a) => a.key === key)
  if (preset) return preset
  if (key.startsWith('custom:')) {
    const rest = key.slice(7)
    const idx = rest.indexOf(':')
    if (idx > 0) {
      return { key, emoji: rest.slice(0, idx), label: rest.slice(idx + 1) }
    }
  }
  return null
}
