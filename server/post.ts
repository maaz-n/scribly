"use server"

import { db } from "@/db/db"
import { AddComment, comments, CreatePost, Post, post, postLikes, user } from "@/db/schema"
import { sanitizePostHtml } from "@/lib/sanitize"
import { and, eq } from "drizzle-orm"

// Post bodies are stored as raw TipTap HTML. Sanitize every read so untrusted
// markup never crosses the server/client boundary, including into the editor.
const sanitizePost = (p: Post): Post => ({
    ...p,
    content: sanitizePostHtml(p.content),
})

export const createPost = async (data: CreatePost) => {
    try {
        await db.insert(post).values(data)
        return { success: true, message: "Post published!" }

    } catch (error) {
        console.error(error)
        return { success: false, message: "There was an error creating the post" }
    }
}

export const getPosts = async () => {
    try {
        const posts = await db.select().from(post).leftJoin(user, eq(post.authorId, user.id))
        return posts.reverse().map((row) => ({
            ...row,
            post: sanitizePost(row.post),
        }))
    } catch (error) {
        console.error(error)
    }
}

export const getPostBySlug = async (slug: string) => {
    try {
        const requiredPost = await db.select().from(post).where(eq(post.slug, slug))

        return requiredPost[0] ? sanitizePost(requiredPost[0]) : undefined
    } catch (error) {
        console.error(error)
    }
}

export const getPostWithAuthorBySlug = async (slug: string) => {
    try {
        const requiredPost = await db.select().from(post).leftJoin(user, eq(post.authorId, user.id)).where(eq(post.slug, slug))

        return requiredPost[0]
            ? { ...requiredPost[0], post: sanitizePost(requiredPost[0].post) }
            : undefined
    } catch (error) {
        console.error(error)
    }
}

export const getAuthorName = async (authorId: string) => {
    const author = await db.select().from(user).where(eq(user.id, authorId))
    const authorName = author[0].name
    return authorName
}

export const updatePost = async (postToEdit: CreatePost) => {
    try {
        const { id, title, content, slug, imageUrl } = postToEdit
        if (!id) {
            return { success: false, message: "Post not found" }
        }
        await db.update(post).set({
            title,
            content,
            slug,
            imageUrl,
            updatedAt: new Date()
        })
            .where(eq(post.id, id))
        return { success: true, message: "Post updated" }
    } catch (error) {
        console.error(error)
        return { success: false, message: "Error updating the post" }
    }
}

export const deletePost = async (id: string) => {
    try {
        await db.delete(post).where(eq(post.id, id))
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

export const likePost = async (postId: string, userId: string) => {
    try {
        await db.insert(postLikes).values({ postId, userId })
    } catch (error) {
        console.error(error)
    }
}

export const unlikePost = async (postId: string, userId: string) => {
    try {
        await db.delete(postLikes).where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)))
    } catch (error) {
        console.error(error)
    }
}

export const getLikedPosts = async (userId: string) => {
    try {
        const posts = await db.select().from(postLikes).innerJoin(post, eq(postLikes.postId, post.id)).where(eq(postLikes.userId, userId))

        const onlyPosts = posts.map((row) => sanitizePost(row.post))
        return onlyPosts
    } catch (error) {
        console.error(error)
    }
}

export const addComment = async (data: AddComment) => {
    try {
        await db.insert(comments).values(data)
        return { success: true, message: "Comment added!" }
    } catch (error) {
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
        await db.delete(comments).where(eq(comments.id, commentId))
        return { success: true, message: "Comment deleted!" }
    } catch (error) {
        console.error(error)
        return { success: false, message: "There was an error deleting the comment" }
    }
}