-- Slugs are public URLs: a duplicate makes one of the posts unreachable.
-- Give any pre-existing duplicates a unique suffix before adding the constraint.
WITH ranked AS (
  SELECT "id", "slug",
         ROW_NUMBER() OVER (
           PARTITION BY "slug" ORDER BY "created_at", "id"
         ) AS duplicate_number
  FROM "post"
)
UPDATE "post" AS p
SET "slug" = ranked."slug" || '-' || ranked.duplicate_number || '-' || substring(ranked."id" from 1 for 8)
FROM ranked
WHERE p."id" = ranked."id" AND ranked.duplicate_number > 1;
--> statement-breakpoint
ALTER TABLE "post" ADD CONSTRAINT "post_slug_unique" UNIQUE ("slug");
