"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { Menu, Search, X } from "lucide-react"
import { ModeSwitcher } from "./mode-switcher"
import CreatePostButton from "./create-post-button"
import LoginButton from "./login-button"
import UserMenu from "./ui/user-menu"
import { Button } from "./ui/button"
import { useCommandPalette } from "./command-palette-provider"

const navLinks = [
  { name: "Home", href: "/" },
  { name: "Explore", href: "/explore" },
]

interface NavbarProps {
  isAuthenticated: boolean
  user?: {
    id: string;
    email: string;
    emailVerified: boolean;
    name: string;
    createdAt: Date;
    updatedAt: Date;
    image?: string | null | undefined;
  }
}

export default function Navbar({ isAuthenticated, user }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const { open: openSearch } = useCommandPalette()

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10)
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] md:w-[80%] max-w-6xl"
    >
      <motion.div
        animate={{
          height: isScrolled ? 56 : 72,
          borderRadius: isScrolled ? 16 : 24,
        }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="bg-background/80 backdrop-blur-md border shadow-sm flex items-center justify-between px-6"
      >
        {/* Logo */}
        <Link
          href="/"
          className="text-xl md:text-2xl font-bold tracking-tight"
        >
          Scribly
        </Link>

        {/* Desktop Links */}
        <div className="hidden md:flex md:items-center gap-6">

          <Button
            variant="outline"
            size="sm"
            onClick={openSearch}
            className="gap-2 text-muted-foreground hover:text-foreground min-w-3xs justify-between"
          >
            <div className="flex gap-2 items-center">

            <Search size={16} />
            <span className="hidden lg:inline">Search</span>
            </div>
            <kbd className="hidden rounded border bg-muted px-1.5 text-[10px] lg:inline">ctrl + k
            </kbd>
          </Button>

          {/* nav links */}
          {navLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className="text-muted-foreground hover:text-foreground transition-colors text-sm font-medium"
            >
              {link.name}
            </Link>
          ))}



          {/* dark/light mode */}
          <ModeSwitcher />

          {isAuthenticated ? (
            <div className="flex items-center gap-4">
              <Link
                href="/posts"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                My posts
              </Link>
              <CreatePostButton />

              {/* user menu wrapper */}
              <div className="flex items-center">
                <UserMenu user={user} />
              </div>
            </div>
          ) : (
            <LoginButton />
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={openSearch} aria-label="Search">
            <Search size={20} />
          </Button>
          <ModeSwitcher />
          <button
            className="p-2 rounded-lg hover:bg-accent"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          {isAuthenticated && (
            <UserMenu user={user} />
          )}
        </div>
      </motion.div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="md:hidden mt-2 bg-background/90 backdrop-blur-md border shadow-sm rounded-xl"
          >
            <div className="flex flex-col p-4 space-y-4">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  {link.name}
                </Link>
              ))}
              <button
                onClick={() => {
                  setIsOpen(false)
                  openSearch()
                }}
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
              >
                <Search size={16} /> Search
              </button>
              {isAuthenticated && (
                <>
                  <Link
                    href="/posts"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setIsOpen(false)}
                  >
                    My posts
                  </Link>
                  <CreatePostButton />
                </>
              )}
              {!isAuthenticated && <LoginButton />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  )
}
