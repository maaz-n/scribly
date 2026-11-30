import { relations, sql, type SQL } from "drizzle-orm";
import { boolean, customType, index, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";

// Drizzle has no native tsvector type. Postgres keeps this generated from the
// post fields, so there is no indexer or sync job to maintain.
const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified")
    .$defaultFn(() => false)
    .notNull(),
  image: text("image"),
  createdAt: timestamp("created_at")
    .$defaultFn(() => /* @__PURE__ */ new Date())
    .notNull(),
  updatedAt: timestamp("updated_at")
    .$defaultFn(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").$defaultFn(
    () => /* @__PURE__ */ new Date(),
  ),
  updatedAt: timestamp("updated_at").$defaultFn(
    () => /* @__PURE__ */ new Date(),
  ),
});


export const post = pgTable("post", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: text("title").notNull(),
  content: text("content").notNull(),
  // Title matches outrank body matches; HTML tags are dropped from the body so
  // markup tokens like "strong" never show up in results.
  searchVector: tsvector("search_vector")
    .notNull()
    .generatedAlwaysAs(
      (): SQL => sql`setweight(to_tsvector('english', ${post.title}), 'A') || setweight(to_tsvector('english', regexp_replace(${post.content}, '<[^>]*>', ' ', 'g')), 'B')`,
    ),
  slug: text("slug").notNull(),
  imageUrl: text("imageUrl").notNull(),
  authorId: text("authorId").notNull().references(() => user.id, { onDelete: "cascade" }),
  // Existing posts default to published; Drizzle adds a CHECK constraint for the enum.
  status: text("status", { enum: ["draft", "scheduled", "published"] })
    .notNull()
    .default("published"),
  scheduledFor: timestamp("scheduled_for"),
  createdAt: timestamp("created_at").$defaultFn(() => new Date()),
  updatedAt: timestamp("updated_at").$defaultFn(() => new Date()),
}, (table) => [
  unique("post_slug_unique").on(table.slug),
  index("post_search_vector_idx").using("gin", table.searchVector),
  index("post_status_scheduled_idx").on(table.status, table.scheduledFor),
])

export const postLikes = pgTable("post_likes", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  postId: text("postId").notNull().references(() => post.id, { onDelete: "cascade" }),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
}, (table) => [
  unique("post_user_unique").on(table.userId, table.postId)
])

export const comments = pgTable("comments", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  postId: text("postId").notNull().references(() => post.id, { onDelete: "cascade" }),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
  content: text("comment").notNull(),
  createdAt: timestamp("created_at").$defaultFn(() => new Date()),
})

export type User = typeof user.$inferSelect
export type Post = typeof post.$inferSelect
export type CreatePost = typeof post.$inferInsert;
export type Comment = typeof comments.$inferSelect
export type AddComment = typeof comments.$inferInsert

export const userRelations = relations(user, ({ many }) => ({
  posts: many(post)
}))

export const postRelations = relations(post, ({ one }) => ({
  author: one(user, {
    fields: [post.authorId],
    references: [user.id]
  })
}))

export const schema = { user, session, account, verification, post, postLikes, comments }