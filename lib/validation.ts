import { z } from "zod";

// Shared by the forms and the server actions. Client validation is for UX;
// the server re-validates the same shape because a client can be bypassed.
export const postFormSchema = z.object({
  imageUrl: z.url("Enter a valid URL"),
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z.string().regex(/^[a-z0-9-]+$/, "Invalid URL slug"),
  content: z.string().min(20, "Content should be at least 20 characters"),
});

export const createPostSchema = postFormSchema.strict();

export const updatePostSchema = postFormSchema.extend({
  id: z.string().min(1),
}).strict();

export const commentFormSchema = z.object({
  content: z.string().trim().min(1, "Please write a comment").max(2000),
});

export const addCommentSchema = commentFormSchema.extend({
  postId: z.string().min(1),
}).strict();

export type PostFormValues = z.infer<typeof postFormSchema>;
export type CommentFormValues = z.infer<typeof commentFormSchema>;
export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type AddCommentInput = z.infer<typeof addCommentSchema>;
