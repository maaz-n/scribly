import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  select: vi.fn(),
}));

vi.mock("@/server/auth", () => ({ getCurrentUser: mocks.getCurrentUser }));

vi.mock("@/db/db", () => ({
  db: {
    insert: mocks.insert,
    update: mocks.update,
    delete: mocks.delete,
    select: mocks.select,
  },
}));

// A chainable query stub: .from().where().limit() / .returning() / .onConflictDoNothing()
const query = () => {
  const q: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const method of [
    "from", "where", "limit", "returning", "onConflictDoNothing", "values",
    "set", "innerJoin", "leftJoin", "orderBy",
  ]) {
    q[method] = vi.fn(() => q);
  }
  q.then = vi.fn((resolve: (value: unknown) => unknown) => Promise.resolve([]).then(resolve));
  return q;
};

import {
  addComment,
  createPost,
  deleteComment,
  deletePost,
  likePost,
  unlikePost,
  updatePost,
} from "@/server/post";

const author = { id: "author-1" };
const postRow = {
  id: "post-1",
  title: "A post",
  slug: "a-post",
  content: "long enough content here",
  imageUrl: "https://example.com/a.png",
  authorId: "author-1",
  status: "published" as const,
  scheduledFor: null,
};

const validPostInput = {
  title: "A post",
  slug: "a-post",
  content: "long enough content here",
  imageUrl: "https://example.com/a.png",
  status: "published" as const,
};

describe("server action authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentUser.mockResolvedValue(author);
  });

  it("rejects unauthenticated writes", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);

    expect((await createPost(validPostInput)).success).toBe(false);
    expect((await updatePost({ ...validPostInput, id: "post-1" })).success).toBe(false);
    expect((await deletePost("post-1")).success).toBe(false);
    expect((await likePost("post-1")).success).toBe(false);
    expect((await unlikePost("post-1")).success).toBe(false);
    expect((await addComment({ postId: "post-1", content: "hi" })).success).toBe(false);
    expect((await deleteComment("c1")).success).toBe(false);
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.delete).not.toHaveBeenCalled();
  });

  it("creates posts with the session author, never a client-supplied id", async () => {
    const q = query();
    q.returning.mockResolvedValue([{ id: "post-1" }]);
    mocks.insert.mockReturnValue(q);

    const result = await createPost(validPostInput);

    expect(result.success).toBe(true);
    expect(q.values.mock.calls.at(-1)?.[0]).toMatchObject({ authorId: "author-1" });
  });

  it("refuses to edit or delete someone else's post", async () => {
    const q = query();
    q.limit.mockResolvedValue([{ ...postRow, authorId: "someone-else" }]);
    mocks.select.mockReturnValue(q);

    expect((await updatePost({ ...validPostInput, id: "post-1" })).success).toBe(false);
    expect((await deletePost("post-1")).success).toBe(false);
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.delete).not.toHaveBeenCalled();
  });

  it("refuses to delete someone else's comment", async () => {
    const q = query();
    q.limit.mockResolvedValue([{ id: "c1", userId: "someone-else" }]);
    mocks.select.mockReturnValue(q);

    expect((await deleteComment("c1")).success).toBe(false);
    expect(mocks.delete).not.toHaveBeenCalled();
  });

  it("likes and comments as the session user", async () => {
    const q = query();
    q.returning.mockResolvedValue([{ id: "post-1" }]);
    mocks.insert.mockReturnValue(q);


    await likePost("post-1");
    expect(q.values.mock.calls.at(-1)?.[0]).toMatchObject({
      postId: "post-1",
      userId: "author-1",
    });

    await addComment({ postId: "post-1", content: "hi" });
    expect(q.values.mock.calls.at(-1)?.[0]).toMatchObject({
      postId: "post-1",
      userId: "author-1",
      content: "hi",
    });
  });

  it("reports a friendly message when a slug is already taken", async () => {
    const q = query();
    q.returning.mockResolvedValue([]);
    mocks.insert.mockReturnValue(q);

    const result = await createPost(validPostInput);

    expect(result.success).toBe(false);
    expect(result.message).toContain("already taken");
  });
});
