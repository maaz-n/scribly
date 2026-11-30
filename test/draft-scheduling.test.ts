import { describe, expect, it } from "vitest";

import { createPostSchema, updatePostSchema } from "@/lib/validation";

const base = {
  imageUrl: "https://example.com/a.png",
  title: "A future post",
  slug: "a-future-post",
  content: "x".repeat(40),
};

// datetime-local strings are interpreted in local time, so build it locally.
const later = new Date(Date.now() + 48 * 60 * 60 * 1000);
const pad = (n: number) => String(n).padStart(2, "0");
const future = `${later.getFullYear()}-${pad(later.getMonth() + 1)}-${pad(later.getDate())}T${pad(later.getHours())}:${pad(later.getMinutes())}`;

describe("draft and scheduling validation", () => {
  it("accepts a draft and clears any schedule", () => {
    const result = createPostSchema.parse({ ...base, status: "draft" });
    expect(result.status).toBe("draft");
    expect(result.scheduledFor).toBeNull();
  });

  it("accepts a scheduled post and converts the date", () => {
    const result = createPostSchema.parse({
      ...base,
      status: "scheduled",
      scheduledFor: future,
    });
    expect(result.status).toBe("scheduled");
    expect(result.scheduledFor).toBeInstanceOf(Date);
  });

  it("requires a future time when scheduling", () => {
    expect(
      createPostSchema.safeParse({ ...base, status: "scheduled" }).success
    ).toBe(false);
    expect(
      createPostSchema.safeParse({
        ...base,
        status: "scheduled",
        scheduledFor: "2020-01-01T00:00",
      }).success
    ).toBe(false);
  });

  it("rejects unknown statuses", () => {
    expect(createPostSchema.safeParse({ ...base, status: "archived" }).success).toBe(false);
  });

  it("keeps the id on scheduled updates", () => {
    const result = updatePostSchema.parse({
      ...base,
      id: "post-1",
      status: "scheduled",
      scheduledFor: future,
    });
    expect(result.id).toBe("post-1");
    expect(result.scheduledFor).toBeInstanceOf(Date);
  });
});
