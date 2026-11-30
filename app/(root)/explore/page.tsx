import PostsList from "@/components/posts-list"
import { getPosts } from "@/server/post"
import { searchPosts } from "@/server/search"

interface ExplorePageProps {
  searchParams: Promise<{ q?: string }>
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const { q } = await searchParams
  const query = (q ?? "").trim()

  // A query uses ranked Postgres full-text results; without one, show everything.
  const posts = query
    ? (await searchPosts(query)).map((result) => ({
        post: result.post,
        authorName: result.authorName ?? "Unknown",
        snippet: result.snippet,
      }))
    : ((await getPosts()) ?? []).map((row) => ({
        post: row.post,
        authorName: row.user?.name ?? "Unknown",
        snippet: undefined,
      }))

  return (
    <section className="min-h-screen py-16 px-6 pt-50 lg:pt-60 bg-background">
      <div className="max-w-7xl mx-auto">

        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground">
            Explore <span className="text-primary">Blogs</span>
          </h1>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
            Discover insightful blogs from different authors and topics.
            Dive into technology, travel, health, business, and more.
          </p>
        </div>

        {query && (
          <p className="-mt-6 mb-8 text-center text-sm text-muted-foreground">
            {posts.length} {posts.length === 1 ? "result" : "results"} for “{query}”
          </p>
        )}

        <PostsList key={query} posts={posts} searchTerm={query} />
      </div>
    </section>
  )
}
