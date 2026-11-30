import type { PostStatus } from "@/lib/validation";

/**
 * A scheduled post is publicly live once its time arrives. That is decided by
 * the database filter on every read (see lib/post-visibility.ts); the stored
 * status is never rewritten. This helper gives the UI the same answer so
 * badges, edit defaults and actions agree with what readers see.
 */
export function effectiveStatus(post: {
  status: PostStatus;
  scheduledFor: Date | null;
}): PostStatus {
  if (
    post.status === "scheduled" &&
    post.scheduledFor &&
    post.scheduledFor.getTime() <= Date.now()
  ) {
    return "published";
  }

  return post.status;
}
