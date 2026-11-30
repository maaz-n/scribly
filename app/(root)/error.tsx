"use client"

import Link from "next/link"
import { useEffect } from "react"
import { buttonVariants } from "@/components/ui/button"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <section className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 pt-40 text-center bg-background">
      <div>
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-muted-foreground">
          We couldn&apos;t load this page. You can try again.
        </p>
      </div>
      <div className="flex gap-4">
        <button onClick={() => reset()} className={buttonVariants()}>
          Try again
        </button>
        <Link href="/explore" className={buttonVariants({ variant: "outline" })}>
          Explore blogs
        </Link>
      </div>
    </section>
  )
}
