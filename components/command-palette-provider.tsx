"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import { useHotkeys } from "react-hotkeys-hook"

import { CommandPalette } from "./command-palette"

const CommandPaletteContext = createContext<{ open: () => void }>({
  open: () => {},
})

export function useCommandPalette() {
  return useContext(CommandPaletteContext)
}

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)

  // `mod` is Cmd on macOS and Ctrl on Windows/Linux.
  useHotkeys(
    "mod+k",
    (event) => {
      event.preventDefault()
      setIsOpen((value) => !value)
    },
    { enableOnFormTags: true }
  )

  return (
    <CommandPaletteContext.Provider value={{ open: () => setIsOpen(true) }}>
      {children}
      <CommandPalette open={isOpen} onOpenChange={setIsOpen} />
    </CommandPaletteContext.Provider>
  )
}
