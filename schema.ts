import {
  boolean,
  customType,
  doublePrecision,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return 'bytea'
  },
})

export const users = pgTable('dk_users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  avatar: text('avatar').notNull().default('🙂'),
  friendCode: text('friend_code').notNull().unique(),
  tokenHash: text('token_hash').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const connections = pgTable(
  'dk_connections',
  {
    userId: text('user_id').notNull(),
    friendId: text('friend_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.friendId] })],
)

export const pins = pgTable('dk_pins', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  emoji: text('emoji').notNull(),
  mood: text('mood'),
  activity: text('activity'),
  message: text('message').notNull().default(''),
  published: boolean('published').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
})

export const media = pgTable('dk_media', {
  id: text('id').primaryKey(),
  pinId: text('pin_id').notNull(),
  userId: text('user_id').notNull(),
  kind: text('kind').notNull(),
  mime: text('mime').notNull(),
  data: bytea('data').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
