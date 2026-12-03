import { pgTable, serial, text, real, boolean, timestamp, customType, integer, primaryKey, uuid, uniqueIndex, jsonb } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

export const siteFiles = pgTable('sitedata_files', {
    key: text('key').primaryKey(),
    content: bytea('content').notNull(),
});

export const transferChunks = pgTable('gallery_transfer_chunks', {
    id: uuid('id').notNull(),
    index: integer('part').notNull(),
    content: bytea('content').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, table => [primaryKey({ columns: [table.id, table.index] })]);

export const paintings = pgTable('paintings', {
    id: serial('id').primaryKey(),
    title: text('title'),
    description: text('description'),
    price: real('price'),
    priceMode: text('price_mode'),
    width: real('width'),
    height: real('height'),
    sold: boolean('sold').default(false),
    acquisitionStatus: text('acquisition_status'),
    year: integer('year'),
    medium: text('medium'),
    support: text('support'),
    imageUrl: text('image_url').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    seoAltText: text('seo_alt_text'),
    externalLink: text('external_link'),
    slug: text('slug').unique(),
});

export const biography = pgTable('biography', {
    id: serial('id').primaryKey(),
    content: text('content').notNull(),
    imageUrl: text('image_url'),
});

export const reviews = pgTable('reviews', {
    id: serial('id').primaryKey(),
    title: text('title'),
    author: text('author'),
    content: text('content').notNull(), // This might store the summary or full content if small, but we'll use filePath for MD
    source: text('source'),
    date: text('date'),
    type: text('type').default('review'), // 'review' or 'article'
    imageUrl: text('image_url'),
    filePath: text('file_path'),
    slug: text('slug').unique(),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    seoAltText: text('seo_alt_text'),
});

export const users = pgTable('users', {
    id: serial('id').primaryKey(),
    username: text('username').notNull().unique(),
    password: text('password').notNull(),
});

export const pressEntries = pgTable('press_entries', {
    id: uuid('id').defaultRandom().primaryKey(),
    title: text('title').notNull(),
    publication: text('publication').notNull(),
    year: integer('year'),
    url: text('url').notNull().unique(),
    description: text('description').notNull(),
    published: boolean('published').default(false).notNull(),
    featured: boolean('featured').default(false).notNull(),
    paintingId: integer('painting_id').references(() => paintings.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, table => [uniqueIndex('press_entries_single_featured').on(table.featured).where(sql`${table.featured}`)]);

export const artworkPalettes = pgTable('artwork_palettes', {
    key: text('key').primaryKey(),
    palette: jsonb('palette').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const adminShareLinks = pgTable('admin_share_links', {
    id: uuid('id').defaultRandom().primaryKey(),
    label: text('label').notNull(),
    scope: text('scope').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
});

export const settings = pgTable('settings', {
    id: serial('id').primaryKey(),
    navbarTitle: text('navbar_title').default('Galleria Ermetica'),
    email: text('email'),
    phone: text('phone'),
    whatsapp: text('whatsapp'),
    instagram: text('instagram'),
    facebook: text('facebook'),
    appearance: jsonb('appearance'),
});

export const externalLinks = pgTable('external_links', {
    id: serial('id').primaryKey(),
    label: text('label').notNull(),
    url: text('url').notNull(),
    icon: text('icon').notNull(), // 'instagram', 'facebook', 'whatsapp', 'twitter', 'linkedin', 'youtube', 'globe', 'mail', 'phone'
    order: serial('order').notNull(),
});

export const seoMetadata = pgTable('seo_metadata', {
    id: serial('id').primaryKey(),
    pageKey: text('page_key').notNull().unique(), // 'home', 'biography', 'reviews', 'contact'
    title: text('title'), // Provides valid <title> tag
    h1: text('h1'), // Provides visible <h1> tag
    subtitle: text('subtitle'),
    description: text('description'),
    imageAltText: text('image_alt_text'),
});
