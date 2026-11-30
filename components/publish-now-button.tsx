"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Send } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { publishPost } from "@/server/post"

export function PublishNowButton({ postId }: { postId: string }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const handlePublish = async () => {
    try {
      setIsLoading(true)
      const result = await publishPost(postId)
      if (result.success) {
        toast.success(result.message)
        router.refresh()
      } else {
        toast.error(result.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Button size="sm" variant="outline" onClick={handlePublish} disabled={isLoading}>
      <Send className="size-3.5" />
      {isLoading ? "Publishing…" : "Publish now"}
    </Button>
  )
}
