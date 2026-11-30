import { z } from "zod";

export const postStatus = z.enum(["draft", "scheduled", "published"]);
export type PostStatus = z.infer<typeof postStatus>;

// Accepts an uploaded Blob URL or the bundled placeholder path. New posts
// start with the placeholder and can get a real cover later in the editor.
function isImageRef(value: string) {
  if (value.startsWith("/")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// Shared by the forms and the server actions. Client validation is for UX;
// the server re-validates the same shape because a client can be bypassed.
const postFields = z.object({
  imageUrl: z.string().min(1, "Upload a cover image.").refine(isImageRef, "Upload a cover image."),
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z.string().regex(/^[a-z0-9-]+$/, "Invalid URL slug"),
  content: z.string().min(20, "Content should be at least 20 characters"),
  status: postStatus,
  // datetime-local gives a string; the server converts it to a Date.
  scheduledFor: z.string().optional(),
});

type ScheduleInput = { status: PostStatus; scheduledFor?: string };

function checkSchedule(value: ScheduleInput, ctx: z.RefinementCtx) {
  if (value.status !== "scheduled") return;

  if (!value.scheduledFor) {
    ctx.addIssue({
      code: "custom",
      path: ["scheduledFor"],
      message: "Choose when to publish",
    });
    return;
  }

  const date = new Date(value.scheduledFor);
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    ctx.addIssue({
      code: "custom",
      path: ["scheduledFor"],
      message: "Choose a future date and time",
    });
  }
}

function toPostData(value: ScheduleInput & {
  imageUrl: string;
  title: string;
  slug: string;
  content: string;
}) {
  return {
    imageUrl: value.imageUrl,
    title: value.title,
    slug: value.slug,
    content: value.content,
    status: value.status,
    scheduledFor: value.status === "scheduled" ? new Date(value.scheduledFor!) : null,
  };
}

// No transform here: react-hook-form needs input and output types to match.
export const postFormSchema = postFields.strict().superRefine(checkSchedule);

export const createPostSchema = postFormSchema.transform(toPostData);

export const updatePostSchema = postFields
  .extend({ id: z.string().min(1) })
  .strict()
  .superRefine(checkSchedule)
  .transform((value) => ({ ...toPostData(value), id: value.id }));

export const commentFormSchema = z.object({
  content: z.string().trim().min(1, "Please write a comment").max(2000),
});

export const addCommentSchema = commentFormSchema.extend({
  postId: z.string().min(1),
}).strict();

// Forms hold the raw string; server actions receive the transformed Date.
export type PostFormValues = z.infer<typeof postFormSchema>;
export type CommentFormValues = z.infer<typeof commentFormSchema>;
// Actions receive raw form values and parse them internally.
export type CreatePostInput = z.input<typeof createPostSchema>;
export type UpdatePostInput = z.input<typeof updatePostSchema>;
export type AddCommentInput = z.infer<typeof addCommentSchema>;
