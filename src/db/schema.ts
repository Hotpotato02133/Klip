import {
  index,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const links = pgTable(
  "links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 50 }).notNull().unique(),
    targetUrl: text("target_url").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("links_created_at_idx").on(table.createdAt),
  ]
);

export const clicks = pgTable(
  "clicks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    linkId: uuid("link_id")
      .notNull()
      .references(() => links.id, { onDelete: "cascade" }),
    country: varchar("country", { length: 10 }).notNull().default("LOCAL"),
    deviceType: varchar("device_type", { length: 20 })
      .notNull()
      .default("desktop"),
    browser: varchar("browser", { length: 50 }).notNull().default("Unknown"),
    os: varchar("os", { length: 50 }).notNull().default("Unknown"),
    referrer: text("referrer"),
    clickedAt: timestamp("clicked_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("clicks_clicked_at_idx").on(table.clickedAt),
    index("clicks_link_id_clicked_at_idx").on(table.linkId, table.clickedAt),
  ]
);

export type LinkRecord = typeof links.$inferSelect;
export type NewLinkRecord = typeof links.$inferInsert;
export type ClickRecord = typeof clicks.$inferSelect;
export type NewClickRecord = typeof clicks.$inferInsert;

export interface CachedLinkPayload {
  id: string;
  targetUrl: string;
  expiresAt: string | null;
}
