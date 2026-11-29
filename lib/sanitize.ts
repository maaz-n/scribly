import "server-only";

import createDOMPurify, { type WindowLike } from "dompurify";
import { JSDOM } from "jsdom";

// DOMPurify needs a real DOM to parse with on the server. jsdom provides one
// (linkedom lacks `createHTMLDocument` and DOMPurify then silently no-ops).
// The module is `server-only`, so neither dependency reaches the client bundle.
// Do not name this `window`: a lexical binding with that name makes
// DOMPurify's `typeof window` check at module load throw a TDZ ReferenceError.
const domWindow = new JSDOM("").window;
const purify = createDOMPurify(domWindow as unknown as WindowLike);

// TipTap's text-align extension emits inline `style="text-align: …"`.
// DOMPurify validates URLs but not CSS, so narrow inline styles to that one
// declaration rather than trusting arbitrary author CSS.
const SAFE_TEXT_ALIGN = /^text-align\s*:\s*(?:left|center|right|justify)$/i;

purify.addHook("afterSanitizeAttributes", (node) => {
  if (node.nodeType !== 1) return;

  const style = node.getAttribute("style");
  if (!style) return;

  const safeDeclarations = style
    .split(";")
    .map((declaration) => declaration.trim())
    .filter((declaration) => SAFE_TEXT_ALIGN.test(declaration));

  if (safeDeclarations.length === 0) {
    node.removeAttribute("style");
    return;
  }

  node.setAttribute("style", safeDeclarations.join("; "));
});

/**
 * Sanitizes stored TipTap HTML immediately before it leaves the server.
 * Secure DOMPurify defaults are kept and only narrowed:
 * - HTML profile only (no SVG/MathML namespace confusion)
 * - `<style>` and `<form>` elements plus `data-*` attributes are dropped
 * - `id`/`name` are prefixed to prevent DOM clobbering
 * - URL protocols are validated by DOMPurify's default allowlist
 */
export function sanitizePostHtml(html: string): string {
  return purify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "form"],
    ALLOW_DATA_ATTR: false,
    SANITIZE_NAMED_PROPS: true,
  });
}
