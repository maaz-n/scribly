# ✍️ Scribly

[![CI](https://github.com/maaz-n/scribly/actions/workflows/ci.yml/badge.svg)](https://github.com/maaz-n/scribly/actions/workflows/ci.yml)

Scribly is a modern blogging app built with **Next.js** that provides a clean, distraction-free writing experience powered by the **TipTap editor**.  
It started as a personal learning project to explore different aspects of web development, but it’s also a fully functional app where users can create, format, and publish blog posts.

![Scribly cover](/public/cover.png)

---

## 🚀 Features

- 📝 **Rich Text Editor** (powered by TipTap) for a smooth writing experience  
- 🖼️ **Image uploads** — cover images go straight from the browser to Vercel Blob  
- 🔐 **Authentication & Authorization** with Better Auth  
- 📂 **Database Management** with Neon + Drizzle ORM  
- ⚡ **Fast & Scalable Frontend** using Next.js  
- 📱 **Responsive Design** for desktop and mobile  
- 🛡️ **Sanitized user content** — post HTML is filtered with DOMPurify on the server before rendering  
- 🔑 **Server-side authorization** — ownership is verified in server actions; client-supplied user IDs are never trusted  
- ✅ **Shared Zod validation** — the same schemas validate form input in the browser and again on the server  
- 🔗 **Unique post URLs** — slugs are unique in the database, so no post can silently become unreachable  
- 🔎 **Full-text search** — ranked Postgres search over titles and bodies, with highlighted snippets  
- 📅 **Drafts & scheduled publishing** — save drafts, schedule posts, or publish immediately  
- ⌘K **Command palette** — search posts and jump to pages from a keyboard-first popup  
- 🌱 Built with scalability and clean code in mind  

---

## 🛠️ Tech Stack

- **Frontend & Backend**: [Next.js](https://nextjs.org/)  
- **Database Hosting**: [Neon](https://neon.tech/)  
- **ORM**: [Drizzle ORM](https://orm.drizzle.team/)  
- **Authentication**: [Better Auth](https://better-auth.com/)  
- **Text Editor**: [TipTap](https://tiptap.dev/)  
- **HTML Sanitization**: [DOMPurify](https://github.com/cure53/DOMPurify) (with `jsdom` on the server)  
- **Search**: PostgreSQL full-text search (`tsvector` + GIN index)  
- **Image storage**: [Vercel Blob](https://vercel.com/docs/vercel-blob)  

---

## 🔒 Security

Post bodies are stored as HTML produced by the TipTap editor. Every read passes through a single, server-only sanitizer in [`lib/sanitize.ts`](lib/sanitize.ts) before it reaches the browser. It strips scripts, event handlers, `javascript:` URLs, SVG, forms, `data-*` attributes and unsafe CSS, while keeping the formatting the editor produces (headings, lists, quotes, code blocks and text alignment).

Filtering happens on read rather than on write, so posts written before this was added are protected too, and future sanitizer upgrades apply to all existing content automatically.

Mutations resolve the current user from the Better Auth session on the server. Creating, editing and deleting a post, liking a post, and writing or deleting a comment all check permission server-side; editing/deleting is additionally scoped to the owner in the database query itself. A user ID sent by the browser is never accepted as proof of identity.

Form payloads are validated twice: once in the browser for immediate feedback, then again inside every server action using the same Zod schemas from [`lib/validation.ts`](lib/validation.ts). The server schemas are strict, so extra fields cannot be smuggled into a write.

---

## 🔎 Search

Explore uses Postgres full-text search instead of filtering titles in the browser. A generated, GIN-indexed `tsvector` column is built from each post's title (weighted higher) and body (HTML tags stripped). The search term lives in the `?q=` URL parameter, so results are server-rendered, shareable and survive refreshes. Matches are ranked by relevance and shown with highlighted snippets, all sanitized before rendering.

Press **Ctrl+K** (or **Cmd+K**) anywhere to open the command palette. It uses the same search helper, so results and highlighting are identical, plus quick links to Explore, Create and Liked posts. The palette is built on [`cmdk`](https://cmdk.paco.me/) with keyboard navigation and a focus-trapped dialog.

---

## 📅 Drafts & scheduling

A post is either a **draft**, **scheduled**, or **published**. Public pages and search ask the database on every request for published posts *and* scheduled posts whose time has arrived — so a scheduled post goes live at the exact right moment, with no background job and no status rewrite. Nothing leaks early, and nothing can be delayed by a scheduler.

Authors can see all their posts (including drafts) at `/posts`, edit them, or publish immediately with **Publish now**. The UI derives a post's effective status from its scheduled time, so a post that has gone live shows as Published even though its stored status is still `scheduled`.

---

## ⚙️ Installation

Requires **Node.js 20.9+** (Next.js 16). Follow these steps to run Scribly locally:

```bash
# 1. Clone the repository
git clone https://github.com/maaz-n/scribly.git

# 2. Go into the project folder
cd scribly

# 3. Install dependencies
npm install
# or
yarn install

# 4. Set up environment variables
cp .env.example .env
# Fill in DATABASE_URL, BETTER_AUTH_SECRET and (optionally) Google OAuth keys.

# 5. Apply the database migrations
npm run db:migrate

# 6. Run the development server
npm run dev
# or
yarn dev
```

Then open http://localhost:3000 in your browser 🚀

---

## 🖼️ Image uploads

Cover images are uploaded directly from the browser to Vercel Blob — they never pass through a server function, so there is no body-size limit. The `/api/upload` route checks the Better Auth session before issuing an upload token and restricts files to JPG, PNG or WebP up to 5 MB. The resulting public URL is stored in the post's `imageUrl` column. New posts start with the bundled placeholder cover, so you can publish first and upload a real image later from the edit page.

To set it up: in your Vercel project go to **Storage → Create Database → Blob**, name it `scribly-images`, choose **Public** access, and enable the read-write token env var for Production, Preview and Development. Pull the variables locally with `vercel env pull`.

---

## 🧪 Testing

```bash
npm test           # run once
npm run test:watch # watch mode
npm run typecheck  # TypeScript only
npm run lint       # ESLint
```

Tests run with [Vitest](https://vitest.dev/). They cover the shared Zod schemas, the HTML sanitizer's XSS protections, and the server actions' authorization rules (with the database and session mocked). Every push and pull request also runs lint, typecheck, tests and a production build through GitHub Actions — see the badge above.

---

## 🗄️ Database migrations

Schema changes live in [`db/schema.ts`](db/schema.ts) and versioned SQL lives in [`drizzle/`](drizzle). After editing the schema, generate a migration with `npm run db:generate` and apply it with `npm run db:migrate`.

Post slugs are unique at the database level. The first migration gives any pre-existing duplicates a unique suffix before adding the constraint, and the create/update actions turn collisions into a friendly message instead of a hidden, broken URL.
