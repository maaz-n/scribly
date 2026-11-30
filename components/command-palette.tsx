"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { useDebounce } from "use-debounce"
import { Compass, FileText, Heart, PenLine, Search } from "lucide-react"

import {
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { searchPostsAction } from "@/server/search-action"
import type { SearchResult } from "@/server/search"

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [debouncedQuery] = useDebounce(query, 250)
  const [isSearching, startTransition] = useTransition()

  const visibleResults = debouncedQuery.trim() ? results : []

  useEffect(() => {
    if (!debouncedQuery.trim()) return

    let cancelled = false
    startTransition(async () => {
      const found = await searchPostsAction(debouncedQuery)
      if (!cancelled) setResults(found)
    })
    return () => {
      cancelled = true
    }
  }, [debouncedQuery])

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setQuery("")
      setResults([])
    }
    onOpenChange(nextOpen)
  }

  const goTo = (href: string) => {
    onOpenChange(false)
    setQuery("")
    router.push(href)
  }

  const links = [
    { label: "Explore blogs", href: "/explore", icon: Compass },
    { label: "Write a post", href: "/create", icon: PenLine },
    { label: "Liked posts", href: "/liked-posts", icon: Heart },
  ]

  return (
    <CommandDialog open={open} onOpenChange={handleOpenChange}>
      <CommandInput
        placeholder="Search posts or type a command..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {isSearching && (
          <p className="px-3 py-2 text-xs text-muted-foreground">Searching…</p>
        )}

        {visibleResults.length > 0 && (
          <CommandGroup heading="Posts">
            {visibleResults.map(({ post, snippet }) => (
              <CommandItem
                key={post.id}
                value={`post-${post.id}`}
                onSelect={() => goTo(`/post/${post.slug}`)}
              >
                <FileText className="size-4 shrink-0 opacity-60" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{post.title}</span>
                  <span
                    className="block truncate text-xs text-muted-foreground [&_mark]:bg-primary/20 [&_mark]:text-foreground"
                    dangerouslySetInnerHTML={{ __html: snippet }}
                  />
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {query.trim() && !isSearching && visibleResults.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No posts matched your search.
          </p>
        )}

        <CommandSeparator />
        <CommandGroup heading="Navigate">
          {links.map(({ label, href, icon: Icon }) => (
            <CommandItem key={href} value={`nav-${href}`} onSelect={() => goTo(href)}>
              <Icon className="size-4 shrink-0 opacity-60" />
              <span>{label}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        {!query && (
          <p className="flex items-center gap-2 border-t px-4 py-2 text-xs text-muted-foreground">
            <Search className="size-3" /> Type to search titles and post content
          </p>
        )}
      </CommandList>
    </CommandDialog>
  )
}
