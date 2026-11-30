import "server-only";

import { db } from "@/db/db";
import { post, user, type Post } from "@/db/schema";
import { sanitizePostHtml } from "@/lib/sanitize";
import { publiclyVisible } from "@/lib/post-visibility";
import { and, desc, eq, sql } from "drizzle-orm";

export interface SearchResult {
  post: Post;
  authorName: string | null;
  rank: number;
  snippet: string;
}

const MAX_QUERY_LENGTH = 100;
const RESULT_LIMIT = 20;

/**
 * Full-text search over post title and body.
 * `websearch_to_tsquery` accepts normal search-box input (words, quoted
 * phrases, `-` exclusions) and never throws on malformed input.
 * The query is parsed once per call and reused by the match, rank and snippet.
 */
export async function searchPosts(rawQuery: string): Promise<SearchResult[]> {
  const query = rawQuery.trim().slice(0, MAX_QUERY_LENGTH);
  if (!query) return [];

  const toQuery = () => sql`websearch_to_tsquery('english', ${query})`;
  const rank = sql<number>`ts_rank(${post.searchVector}, ${toQuery()})`;
  const snippet = sql<string>`ts_headline(
    'english',
    regexp_replace(${post.content}, '<[^>]*>', ' ', 'g'),
    ${toQuery()},
    'StartSel=<mark>, StopSel=</mark>, MaxFragments=2, MinWords=12, MaxWords=24'
  )`;

  const rows = await db
    .select({
      post: post,
      authorName: user.name,
      rank,
      snippet,
    })
    .from(post)
    .leftJoin(user, eq(post.authorId, user.id))
    .where(and(sql`${post.searchVector} @@ ${toQuery()}`, publiclyVisible()))
    .orderBy(desc(rank))
    .limit(RESULT_LIMIT);

  return rows.map((row) => ({
    post: { ...row.post, content: sanitizePostHtml(row.post.content) },
    authorName: row.authorName,
    rank: row.rank,
    // ts_headline adds <mark> tags around matches; sanitize before rendering.
    snippet: sanitizePostHtml(row.snippet),
  }));
}
