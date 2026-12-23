import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

/*
 * Row level security is on for every table and there are no policies. Supabase
 * serves the public schema to anyone holding the publishable key, so this closes
 * it. Openlet connects as the tables' owner, which the setting does not affect.
 */

const time = (name: string) => timestamp(name, { withTimezone: true })

/** One row per person. The id is the one Supabase Auth gives them. */
export const profiles = pgTable('profiles', {
  id: text('id').primaryKey(),
  name: text('name').notNull().default(''),
  createdAt: time('created_at').notNull().defaultNow(),
}).enableRLS()

export const sets = pgTable(
  'sets',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    subject: text('subject').notNull().default(''),
    /** A preset or `solid:#rrggbb`, then `|` and an icon name. See covers.ts. */
    cover: text('cover').notNull().default('default'),
    visibility: text('visibility', { enum: ['private', 'public'] })
      .notNull()
      .default('private'),
    createdAt: time('created_at').notNull().defaultNow(),
    updatedAt: time('updated_at').notNull().defaultNow(),
  },
  (t) => [index('sets_user_id_idx').on(t.userId), index('sets_visibility_idx').on(t.visibility)],
).enableRLS()

export const cards = pgTable(
  'cards',
  {
    id: text('id').primaryKey(),
    setId: text('set_id')
      .notNull()
      .references(() => sets.id, { onDelete: 'cascade' }),
    term: text('term').notNull(),
    definition: text('definition').notNull().default(''),
    position: integer('position').notNull().default(0),
  },
  (t) => [index('cards_set_id_position_idx').on(t.setId, t.position)],
).enableRLS()

/**
 * What one person knows about one card. A row appears with the first rating or
 * star; `dueAt` stays empty until there is a rating.
 */
export const cardProgress = pgTable(
  'card_progress',
  {
    userId: text('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    cardId: text('card_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    isStarred: boolean('is_starred').notNull().default(false),
    dueAt: time('due_at'),
    lastReviewAt: time('last_review_at'),
    stability: doublePrecision('stability').notNull().default(0),
    difficulty: doublePrecision('difficulty').notNull().default(0),
    /** 0 new, 1 learning, 2 review, 3 relearning. */
    state: smallint('state').notNull().default(0),
    learningStep: integer('learning_step').notNull().default(0),
    scheduledDays: doublePrecision('scheduled_days').notNull().default(0),
    reps: integer('reps').notNull().default(0),
    lapses: integer('lapses').notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.cardId] }),
    index('card_progress_card_id_idx').on(t.cardId),
    index('card_progress_user_id_due_at_idx').on(t.userId, t.dueAt),
  ],
).enableRLS()

export const folders = pgTable(
  'folders',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    createdAt: time('created_at').notNull().defaultNow(),
    updatedAt: time('updated_at').notNull().defaultNow(),
  },
  (t) => [index('folders_user_id_idx').on(t.userId)],
).enableRLS()

export const folderSets = pgTable(
  'folder_sets',
  {
    folderId: text('folder_id')
      .notNull()
      .references(() => folders.id, { onDelete: 'cascade' }),
    setId: text('set_id')
      .notNull()
      .references(() => sets.id, { onDelete: 'cascade' }),
    addedAt: time('added_at').notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.folderId, t.setId] }),
    index('folder_sets_set_id_idx').on(t.setId),
  ],
).enableRLS()

export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  resetAt: time('reset_at').notNull(),
}).enableRLS()
