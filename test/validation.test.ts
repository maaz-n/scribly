import { describe, expect, it } from "vitest";

import {
  addCommentSchema,
  createPostSchema,
  updatePostSchema,
} from "@/lib/validation";

const validPost = {
  imageUrl: "https://example.com/cover.png",
  title: "  A real title  ",
  slug: "a-real-title",
  content: "x".repeat(40),
  status: "published" as const,
};

describe("createPostSchema", () => {
  it("accepts a valid post and trims the title", () => {
    const result = createPostSchema.parse(validPost);
    expect(result.title).toBe("A real title");
  });

  it("accepts the bundled placeholder cover for a post without an upload", () => {
    expect(
      createPostSchema.safeParse({ ...validPost, imageUrl: "/cover.png" }).success
    ).toBe(true);
  });

  it.each([
    ["invalid image URL", { imageUrl: "not-a-url" }],
    ["empty title", { title: "   " }],
    ["overlong title", { title: "x".repeat(201) }],
    ["slug with spaces", { slug: "hello world" }],
    ["slug with unsafe characters", { slug: "../admin" }],
    ["short content", { content: "too short" }],
  ])("rejects %s", (_label, patch) => {
    expect(createPostSchema.safeParse({ ...validPost, ...patch }).success).toBe(false);
  });

  it("rejects a client-supplied authorId (strict schema)", () => {
    expect(
      createPostSchema.safeParse({ ...validPost, authorId: "someone-else" }).success
    ).toBe(false);
  });
});

describe("updatePostSchema", () => {
  it("requires an id", () => {
    expect(updatePostSchema.safeParse(validPost).success).toBe(false);
    expect(updatePostSchema.safeParse({ ...validPost, id: "post-1" }).success).toBe(true);
  });
});

describe("addCommentSchema", () => {
  it("accepts a postId and comment body", () => {
    expect(addCommentSchema.safeParse({ postId: "p1", content: "Nice post" }).success).toBe(true);
  });

  it("rejects empty or oversized comments and a forged userId", () => {
    expect(addCommentSchema.safeParse({ postId: "p1", content: "" }).success).toBe(false);
    expect(
      addCommentSchema.safeParse({ postId: "p1", content: "x".repeat(2001) }).success
    ).toBe(false);
    expect(
      addCommentSchema.safeParse({ postId: "p1", content: "ok", userId: "someone-else" }).success
    ).toBe(false);
  });
});
