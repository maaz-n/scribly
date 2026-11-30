import Link from "next/link"
import { redirect } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PublishNowButton } from "@/components/publish-now-button"
import { effectiveStatus } from "@/lib/post-status"
import { getCurrentUser } from "@/server/auth"
import { getMyPosts } from "@/server/post"

const badges = {
  draft: { label: "Draft", variant: "secondary" as const },
  scheduled: { label: "Scheduled", variant: "outline" as const },
  published: { label: "Published", variant: "default" as const },
}

export default async function MyPostsPage() {
  const currentUser = await getCurrentUser()
  if (!currentUser) redirect("/login")

  const posts = await getMyPosts()

  return (
    <section className="min-h-screen py-16 px-6 pt-50 lg:pt-60 bg-background">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My posts</h1>
            <p className="mt-2 text-muted-foreground">Drafts, scheduled posts and everything you&apos;ve published.</p>
          </div>
          <Link href="/create">
            <Button>New post</Button>
          </Link>
        </div>

        {posts.length === 0 ? (
          <p className="py-16 text-center text-muted-foreground">You haven&apos;t written anything yet.</p>
        ) : (
          <ul className="space-y-3">
            {posts.map((post) => {
              const status = effectiveStatus(post)

              return (
              <li key={post.id} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant={badges[status].variant}>{badges[status].label}</Badge>
                    {status === "scheduled" && post.scheduledFor && (
                      <span className="text-xs text-muted-foreground">
                        {post.scheduledFor.toLocaleString()}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 font-medium">{post.title}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {status !== "published" && <PublishNowButton postId={post.id} />}
                  <Link href={`/post/edit/${post.slug}`}>
                    <Button size="sm" variant="ghost">Edit</Button>
                  </Link>
                </div>
              </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
