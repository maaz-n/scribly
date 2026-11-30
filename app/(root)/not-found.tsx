import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <section className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 pt-40 text-center bg-background">
      <p className="text-6xl font-bold text-primary">404</p>
      <div>
        <h1 className="text-2xl font-semibold">This page doesn&apos;t exist</h1>
        <p className="mt-2 text-muted-foreground">
          The post may have been deleted, or the link is wrong.
        </p>
      </div>
      <div className="flex gap-4">
        <Link href="/explore" className={buttonVariants()}>Explore blogs</Link>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>Go home</Link>
      </div>
    </section>
  )
}
