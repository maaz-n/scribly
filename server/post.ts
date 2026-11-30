"use server"

import { db } from "@/db/db"
import { comments, Post, post, postLikes, user } from "@/db/schema"
import { sanitizePostHtml } from "@/lib/sanitize"
import { publiclyVisible } from "@/lib/post-visibility"
import { addCommentSchema, createPostSchema, updatePostSchema, type AddCommentInput, type CreatePostInput, type UpdatePostInput } from "@/lib/validation"
import { getCurrentUser } from "@/server/auth"
import { and, desc, eq, ne } from "drizzle-orm"

// Post bodies are stored as raw TipTap HTML. Sanitize every read so untrusted
// markup never crosses the server/client boundary, including into the editor.
const sanitizePost = (p: Post): Post => ({
    ...p,
    content: sanitizePostHtml(p.content),
})

const SLUG_TAKEN = "That URL slug is already taken. Try a different title."

// Postgres unique-violation code, wrapped by Drizzle in `cause`.
const isUniqueViolation = (error: unknown) =>
    (error as { cause?: { code?: string } }).cause?.code === "23505"

export const createPost = async (data: CreatePostInput) => {
    const parsed = createPostSchema.safeParse(data)
    if (!parsed.success) {
        return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid post data" }
    }

    try {
        const user = await getCurrentUser()
        if (!user) return { success: false, message: "You must be signed in to publish a post." }

        const created = await db.insert(post)
            .values({ ...parsed.data, authorId: user.id })
            .onConflictDoNothing({ target: post.slug })
            .returning({ id: post.id })

        if (created.length === 0) return { success: false, message: SLUG_TAKEN }

        const messages = {
            draft: "Draft saved!",
            scheduled: "Post scheduled!",
            published: "Post published!",
        }
        return { success: true, message: messages[parsed.data.status] }

    } catch (error) {
        console.error(error)
        return { success: false, message: "There was an error creating the post" }
    }
}

export const getPosts = async () => {
    try {
        const posts = await db.select().from(post).leftJoin(user, eq(post.authorId, user.id))
            .where(publiclyVisible())
        return posts.reverse().map((row) => ({
            ...row,
            post: sanitizePost(row.post),
        }))
    } catch (error) {
        console.error(error)
    }
}

// Used only by the edit page. Only the author may read their own draft.
export const getPostBySlug = async (slug: string) => {
    try {
        const user = await getCurrentUser()
        if (!user) return undefined

        const requiredPost = await db.select().from(post)
            .where(and(eq(post.slug, slug), eq(post.authorId, user.id)))
            .limit(1)

        return requiredPost[0] ? sanitizePost(requiredPost[0]) : undefined
    } catch (error) {
        console.error(error)
    }
}

export const getPostWithAuthorBySlug = async (slug: string) => {
    try {
        const requiredPost = await db.select().from(post).leftJoin(user, eq(post.authorId, user.id))
            .where(and(eq(post.slug, slug), publiclyVisible()))

        return requiredPost[0]
            ? { ...requiredPost[0], post: sanitizePost(requiredPost[0].post) }
            : undefined
    } catch (error) {
        console.error(error)
    }
}

// Author-only list, including drafts and scheduled posts.
export const getMyPosts = async () => {
    const user = await getCurrentUser()
    if (!user) return []

    try {
        return await db.select().from(post)
            .where(eq(post.authorId, user.id))
            .orderBy(desc(post.createdAt))
    } catch (error) {
        console.error(error)
        return []
    }
}

export const getAuthorName = async (authorId: string) => {
    const author = await db.select().from(user).where(eq(user.id, authorId))
    const authorName = author[0].name
    return authorName
}

export const updatePost = async (postToEdit: UpdatePostInput) => {
    const parsed = updatePostSchema.safeParse(postToEdit)
    if (!parsed.success) {
        return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid post data" }
    }

    try {
        const user = await getCurrentUser()
        if (!user) return { success: false, message: "You must be signed in to edit a post." }

        const { id, title, content, slug, imageUrl, status, scheduledFor } = parsed.data
        if (!id) return { success: false, message: "Post not found" }

        const existing = await db.select().from(post).where(eq(post.id, id)).limit(1)
        if (!existing[0]) return { success: false, message: "Post not found" }
        if (existing[0].authorId !== user.id) {
            return { success: false, message: "You can only edit your own posts." }
        }

        const conflicting = await db.select({ id: post.id }).from(post)
            .where(and(eq(post.slug, slug), ne(post.id, id)))
            .limit(1)
        if (conflicting[0]) return { success: false, message: SLUG_TAKEN }

        // Scope the write to the owner as well, so a concurrent ownership
        // change can never turn this into an edit of someone else's post.
        await db.update(post).set({
            title,
            content,
            slug,
            imageUrl,
            status,
            scheduledFor,
            updatedAt: new Date()
        })
            .where(and(eq(post.id, id), eq(post.authorId, user.id)))
        return { success: true, message: "Post updated" }
    } catch (error) {
        console.error(error)
        if (isUniqueViolation(error)) return { success: false, message: SLUG_TAKEN }
        return { success: false, message: "Error updating the post" }
    }
}

// "Publish now" for drafts and scheduled posts.
export const publishPost = async (id: string) => {
    try {
        const user = await getCurrentUser()
        if (!user) return { success: false, message: "You must be signed in to publish a post." }

        const existing = await db.select().from(post).where(eq(post.id, id)).limit(1)
        if (!existing[0]) return { success: false, message: "Post not found" }
        if (existing[0].authorId !== user.id) {
            return { success: false, message: "You can only publish your own posts." }
        }

        await db.update(post).set({
            status: "published",
            scheduledFor: null,
            updatedAt: new Date(),
        })
            .where(and(eq(post.id, id), eq(post.authorId, user.id)))
        return { success: true, message: "Post published!" }
    } catch (error) {
        console.error(error)
        return { success: false, message: "Error publishing the post" }
    }
}

export const deletePost = async (id: string) => {
    try {
        const user = await getCurrentUser()
        if (!user) return { success: false, message: "You must be signed in to delete a post." }

        const existing = await db.select().from(post).where(eq(post.id, id)).limit(1)
        if (!existing[0]) return { success: false, message: "Post not found" }
        if (existing[0].authorId !== user.id) {
            return { success: false, message: "You can only delete your own posts." }
        }

        await db.delete(post).where(and(eq(post.id, id), eq(post.authorId, user.id)))
        return { success: true, message: "Post deleted!" }
    } catch (error) {
        console.error(error)
        return { success: false, message: "Error deleting the post" }
    }
}

export const getPostLikes = async (postId: string) => {
    try {
        const likes = await db.select().from(postLikes).where(eq(postLikes.postId, postId))
        return likes
    } catch (error) {
        console.error(error)
    }
}

export const likePost = async (postId: string) => {
    try {
        const user = await getCurrentUser()
        if (!user) return { success: false, message: "You must be signed in to like posts." }

        // The unique (postId, userId) constraint makes repeated clicks harmless.
        await db.insert(postLikes).values({ postId, userId: user.id }).onConflictDoNothing()
        return { success: true, message: "Liked" }
    } catch (error) {
        console.error(error)
        return { success: false, message: "Error liking the post" }
    }
}

export const unlikePost = async (postId: string) => {
    try {
        const user = await getCurrentUser()
        if (!user) return { success: false, message: "You must be signed in to unlike posts." }

        await db.delete(postLikes).where(and(eq(postLikes.postId, postId), eq(postLikes.userId, user.id)))
        return { success: true, message: "Unliked" }
    } catch (error) {
        console.error(error)
        return { success: false, message: "Error unliking the post" }
    }
}

export const getLikedPosts = async () => {
    const user = await getCurrentUser()
    if (!user) return []

    try {
        const posts = await db.select().from(postLikes).innerJoin(post, eq(postLikes.postId, post.id))
            .where(and(eq(postLikes.userId, user.id), publiclyVisible()))

        const onlyPosts = posts.map((row) => sanitizePost(row.post))
        return onlyPosts
    } catch (error) {
        console.error(error)
    }
}

export const addComment = async (data: AddCommentInput) => {
    const parsed = addCommentSchema.safeParse(data)
    if (!parsed.success) {
        return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid comment" }
    }

    try {
        const user = await getCurrentUser()
        if (!user) return { success: false, message: "You must be signed in to comment." }

        await db.insert(comments).values({ ...parsed.data, userId: user.id })
        return { success: true, message: "Comment added!" }
    } catch (error) {
        console.error(error)
        return { success: false, message: "There was an error adding the comment" }
    }
}

export const getPostCommentsWithAuthors = async (postId: string) => {
    try {
        const postCommentsWithAuthor = await db.select().from(comments).leftJoin(user, eq(comments.userId, user.id)).where(eq(comments.postId, postId))
        return postCommentsWithAuthor.reverse()
    } catch (error) {
        console.error(error)
    }
}

export const deleteComment = async (commentId: string) => {
    try {
        const user = await getCurrentUser()
        if (!user) return { success: false, message: "You must be signed in to delete a comment." }

        const existing = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1)
        if (!existing[0]) return { success: false, message: "Comment not found" }
        if (existing[0].userId !== user.id) {
            return { success: false, message: "You can only delete your own comments." }
        }

        await db.delete(comments).where(and(eq(comments.id, commentId), eq(comments.userId, user.id)))
        return { success: true, message: "Comment deleted!" }
    } catch (error) {
        console.error(error)
        return { success: false, message: "There was an error deleting the comment" }
    }
}