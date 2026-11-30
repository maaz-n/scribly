import { NextRequest } from "next/server";

import { db } from "@/db/db";
import { post } from "@/db/schema";
import { and, eq, lte } from "drizzle-orm";

export async function GET(request: NextRequest) {
  // Vercel sends CRON_SECRET as a Bearer token. Reject everything else.
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const published = await db
      .update(post)
      .set({ status: "published", scheduledFor: null, updatedAt: new Date() })
      .where(and(eq(post.status, "scheduled"), lte(post.scheduledFor, new Date())))
      .returning({ id: post.id });

    return Response.json({ published: published.length });
  } catch (error) {
    console.error(error);
    return new Response("Error publishing scheduled posts", { status: 500 });
  }
}
