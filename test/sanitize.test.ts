import { describe, expect, it } from "vitest";

import { sanitizePostHtml } from "@/lib/sanitize";

describe("sanitizePostHtml", () => {
  it("keeps TipTap formatting", () => {
    const html =
      "<h2>Title</h2><p style=\"text-align: center\">Hello <strong>bold</strong> and <em>italic</em></p>" +
      "<ul><li>one</li><li>two</li></ul><blockquote>quote</blockquote><pre><code>const x = 1;</code></pre>";
    const clean = sanitizePostHtml(html);

    expect(clean).toContain("<h2>Title</h2>");
    expect(clean).toContain("<strong>bold</strong>");
    expect(clean).toContain("<em>italic</em>");
    expect(clean).toContain("<ul>");
    expect(clean).toContain("<blockquote>quote</blockquote>");
    expect(clean).toContain("<code>const x = 1;</code>");
    expect(clean).toContain('style="text-align: center"');
  });

  it("removes scripts and event handlers", () => {
    const clean = sanitizePostHtml(
      '<p onclick="alert(1)">Hi<script>alert(2)</script><img src="x" onerror="alert(3)"></p>'
    );

    expect(clean).not.toContain("script");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("onerror");
  });

  it("removes javascript: URLs", () => {
    const clean = sanitizePostHtml('<a href="javascript:alert(1)">link</a>');
    expect(clean).not.toContain("javascript:");
  });

  it("strips unsafe namespaces, forms, data attributes and style tags", () => {
    const clean = sanitizePostHtml(
      '<svg onload="alert(1)"></svg><form action="/x"></form><h2 data-x="1">ok</h2><style>body{}</style>'
    );

    expect(clean).not.toContain("<svg");
    expect(clean).not.toContain("<form");
    expect(clean).not.toContain("data-x");
    expect(clean).not.toContain("<style");
  });

  it("prefixes ids and names to prevent DOM clobbering", () => {
    const clean = sanitizePostHtml('<div id="foo" name="bar">x</div>');
    expect(clean).toContain("user-content-foo");
    expect(clean).toContain("user-content-bar");
  });

  it("allows only safe CSS declarations", () => {
    const clean = sanitizePostHtml(
      '<p style="text-align: right; background: url(https://evil.example)">x</p>'
    );

    expect(clean).toContain("text-align: right");
    expect(clean).not.toContain("background");
  });
});
