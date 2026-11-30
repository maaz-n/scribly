import "server-only";

import { and, eq, lte, or, type SQL } from "drizzle-orm";

import { post } from "@/db/schema";

/**
 * Public visibility: published posts, plus scheduled posts whose time has
 * arrived. Filtering on read means a delayed cron never hides a due post and
 * never leaks an early one.
 */
export function publiclyVisible(): SQL {
  return or(
    eq(post.status, "published"),
    and(eq(post.status, "scheduled"), lte(post.scheduledFor, new Date()))
  )!;
}
