export type Me = {
  id: string
  name: string
  avatar: string
  friendCode: string
}

export type Friend = {
  id: string
  name: string
  avatar: string
}

export type PinMedia = {
  id: string
  kind: 'image' | 'video'
}

export type PinReaction = {
  emoji: string
  count: number
  reactedByMe: boolean
}

export type Pin = {
  id: string
  lat: number
  lng: number
  emoji: string
  mood: string | null
  activity: string | null
  message: string
  published: boolean
  createdAt: string
  expiresAt: string
  isMine: boolean
  author: { name: string; avatar: string }
  media: PinMedia[]
  reactions: PinReaction[]
}
