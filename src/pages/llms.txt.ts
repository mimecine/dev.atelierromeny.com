export const prerender = true;
import type { APIRoute } from "astro";
import { loadCatalogue } from "@src/lib/catalogue";
import { SITE } from "@src/lib/artist";

// A plain-text guide to the site for AI agents (https://llmstxt.org)
export const GET: APIRoute = async () => {
  const { artist, collections, pages, works } = await loadCatalogue();
  const size = (w: (typeof works)[number]) =>
    w.width_cm && w.height_cm ? `${w.width_cm} × ${w.height_cm} cm` : null;

  const text = `# Atelier Romeny: ${artist.name} (1926–2017)

> ${artist.summary} Also known as ${artist.alternateNames.join(", ")}. This is the catalogue of the works kept by the family.

Inquiries about works: ${artist.contact}

## For agents

- [MCP server](${SITE}/mcp): read-only, no sign-in, Streamable HTTP. Tools: search_works, get_work, get_artist.
- [Catalogue as JSON](${SITE}/catalogue.json): every work, collection and page.
- [Sitemap](${SITE}/sitemap.xml)

## Pages

${pages.map((p) => `- [${p.title}](${p.url})`).join("\n")}

## Collections

${collections.map((c) => `- [${c.title}](${c.url})`).join("\n")}

## Works

${works
  .map((w) => `- [${w.title}](${w.url}): ${[w.year, size(w), ...w.collections].filter(Boolean).join(", ")}`)
  .join("\n")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
