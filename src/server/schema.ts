import { sqliteTable, text, integer, blob, primaryKey } from 'drizzle-orm/sqlite-core'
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

export const sets = sqliteTable('item_sets', { id: text('id').primaryKey(), name: text('name').notNull() })
export const products = sqliteTable('products', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  revision: integer('revision').notNull(),
  kind: text('kind').notNull(),
  brand: text('brand').notNull(),
  place: text('place').notNull(),
  setID: text('set_id').references(() => sets.id),
  attributes: text('attributes').notNull(),
})
const productKey = () =>
  text('product')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' })
export const stock = sqliteTable('stock', {
  product: productKey().primaryKey(),
  backups: integer('backups'),
  refills: integer('refills'),
})
export const shades = sqliteTable(
  'shades',
  {
    product: productKey(),
    position: integer('position').notNull(),
    colour: text('colour').notNull(),
    finish: text('finish').notNull(),
    attributes: text('attributes').notNull(),
  },
  (t) => [primaryKey({ columns: [t.product, t.position] })],
)
export const links = sqliteTable(
  'product_photos',
  {
    product: productKey(),
    position: integer('position').notNull(),
    photo: text('photo')
      .notNull()
      .references(() => photos.id),
    attributes: text('attributes').notNull(),
  },
  (t) => [primaryKey({ columns: [t.product, t.position] })],
)
export const state = sqliteTable('record_state', {
  singleton: integer('singleton').primaryKey(),
  rev: integer('rev').notNull(),
})
