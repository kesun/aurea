import { sqliteTable, text, integer, blob } from 'drizzle-orm/sqlite-core'
// These tables describe the existing database. Schema changes require a separate migration.
export const library = sqliteTable('library', { rev: integer('rev').notNull(), body: text('body').notNull() })
export const preferences = sqliteTable('hair_preferences', {
  id: integer('id').primaryKey(),
  body: text('body').notNull(),
})
export const photos = sqliteTable('photos', {
  id: text('id').primaryKey(),
  jpeg: blob('jpeg', { mode: 'buffer' }).notNull(),
})
