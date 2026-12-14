// The public catalogue, for machines: /catalogue.json, /llms.txt, /sitemap.xml and the MCP
// server. Only what's already open to search engines (menu collections and published pages),
// and never the private fields (location, note, rating, price).
import { getCollection } from "astro:content";
import { getImage } from "astro:assets";
import { isMenuCollection, loadSettings } from "@src/lib/settings";
import { byTitle, isShown, thumbnailOf, titleOf } from "@src/lib/works";
import { ARTIST, SITE } from "@src/lib/artist";

const absolute = (path: string) => new URL(path, SITE).href;

export async function loadCatalogue() {
  // Menu titles ("On Canvas", "On Paper") are what visitors know the collections by
  const menuTitle = new Map(
    (loadSettings().menu ?? []).map((m) => [m.href.replace(/^\/|\/+$/g, ""), m.title])
  );
  const collections = await getCollection(
    "collections",
    (c) => c.data.published !== false && isMenuCollection(c.id)
  );
  const open = new Set(collections.map((c) => c.id));
  const shown = (await getCollection("works", isShown))
    .filter((w) => w.data.collections?.some((c) => open.has(c)))
    .sort(byTitle);

  const works = await Promise.all(
    shown.map(async (work) => {
      const src = thumbnailOf(work)!;
      const image = await getImage({ src, width: Math.min(src.width, 1600), format: "jpg" });
      return {
        id: work.id,
        title: titleOf(work),
        year: work.data.year_start ?? null,
        width_cm: work.data.w ?? null,
        height_cm: work.data.h ?? null,
        edition: work.data.edition ?? null,
        collections: work.data.collections!.filter((c) => open.has(c)).map((c) => menuTitle.get(c) ?? c),
        tags: work.data.tags ?? [],
        url: absolute(`/works/${work.id}/`),
        image: absolute(image.src),
      };
    })
  );

  const pages = (await getCollection("pages", (p) => p.data.published)).map((page) => ({
    id: page.id,
    title: page.data.title,
    url: absolute(`/${page.id}/`),
    // markdown without the images
    text: (page.body ?? "").replace(/!\[[^\]]*\]\([^)]*\)\n?/g, "").trim(),
  }));

  return {
    artist: { ...ARTIST, contact: loadSettings().menu?.some((m) => m.href === "/about") ? absolute("/about/") : SITE },
    collections: collections.map((c) => ({
      id: c.id,
      title: menuTitle.get(c.id) ?? c.data.title,
      url: absolute(`/${c.id}/`),
    })),
    pages,
    works,
  };
}

export type Catalogue = Awaited<ReturnType<typeof loadCatalogue>>;
