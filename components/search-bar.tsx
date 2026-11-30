"use client"

import { Search } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import React, { useEffect, useState } from "react"
import { useDebounce } from "use-debounce"
import { Input } from "./ui/input"

interface SearchBarProps {
  className?: string
  defaultValue?: string
}

export default function SearchBar({ className, defaultValue = "" }: SearchBarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [value, setValue] = useState(defaultValue)
  const [debouncedValue] = useDebounce(value, 300)

  // Keep the input in sync with the URL (back/forward navigation, refresh).
  useEffect(() => {
    setValue(defaultValue)
  }, [defaultValue])

  // Search state lives in ?q= so results are server-rendered and shareable.
  useEffect(() => {
    const query = debouncedValue.trim()
    if (query === defaultValue.trim()) return

    const params = new URLSearchParams()
    if (query) params.set("q", query)
    const search = params.toString()
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false })
  }, [debouncedValue, defaultValue, pathname, router])

  return (
    <div className={`relative w-full max-w-md ${className}`}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-5 w-5" />
      <Input
        type="text"
        placeholder="Search posts..."
        className="pl-10"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </div>
  )
}
