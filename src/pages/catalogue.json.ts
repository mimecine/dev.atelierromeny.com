export const prerender = true;
import type { APIRoute } from "astro";
import { loadCatalogue } from "@src/lib/catalogue";

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await loadCatalogue()), {
    headers: { "Content-Type": "application/json" },
  });
