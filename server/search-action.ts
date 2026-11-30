"use server"

import { searchPosts, type SearchResult } from "./search"

// Client components call this action; the query logic stays server-only.
export async function searchPostsAction(query: string): Promise<SearchResult[]> {
  return searchPosts(query)
}
