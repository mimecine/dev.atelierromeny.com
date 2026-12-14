// A public, read-only MCP server (Model Context Protocol, Streamable HTTP without sessions),
// so AI agents can search the catalogue. It only reads /catalogue.json, built with the site.
export const prerender = false;
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import type { Catalogue } from "@src/lib/catalogue";

const VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const readOnly = { readOnlyHint: true, openWorldHint: false };
const TOOLS = [
  {
    name: "search_works",
    title: "Search works",
    description:
      "Search paintings and works on paper by Edlef Romeny (1926–2017), Dutch painter in Provence. All filters are optional; with none, lists the whole catalogue. Titles are mostly French.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to find in the title, tags or collection, e.g. 'still life' or 'cerises'" },
        year_from: { type: "integer" },
        year_to: { type: "integer" },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        offset: { type: "integer", minimum: 0, default: 0 },
      },
    },
    annotations: readOnly,
  },
  {
    name: "get_work",
    title: "Get a work",
    description: "One work by its id (from search_works), with its page and image addresses.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    annotations: readOnly,
  },
  {
    name: "get_artist",
    title: "About the artist",
    description: "Edlef Romeny's biography, the site's other pages (stories, contact) and how to inquire about a work.",
    inputSchema: { type: "object", properties: {} },
    annotations: readOnly,
  },
];

async function catalogue(request: Request): Promise<Catalogue> {
  const url = new URL("/catalogue.json", request.url);
  const assets = (env as any).ASSETS;
  let response: Response = assets ? await assets.fetch(url) : await fetch(url);
  if (!response.ok) response = await fetch(url); // `astro dev` has no built assets
  return response.json();
}

// Lowercase without accents, so "peche" finds "Pêche"
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

async function callTool(name: string, args: Record<string, any>, request: Request) {
  const data = await catalogue(request);
  if (name === "search_works") {
    const words = fold(String(args.query ?? "")).split(/\s+/).filter(Boolean);
    const from = Number(args.year_from) || null;
    const to = Number(args.year_to) || null;
    const found = data.works.filter((w) => {
      const text = fold([w.title, w.year, ...w.tags, ...w.collections].join(" "));
      return (
        words.every((word) => text.includes(word)) &&
        (!from || (w.year !== null && w.year >= from)) &&
        (!to || (w.year !== null && w.year <= to))
      );
    });
    const limit = Math.min(Math.max(Number(args.limit) || 20, 1), 100);
    const offset = Math.max(Number(args.offset) || 0, 0);
    return { total: found.length, offset, works: found.slice(offset, offset + limit) };
  }
  if (name === "get_work") {
    const work = data.works.find((w) => w.id === String(args.id));
    if (!work) throw new Error(`No work with id "${args.id}"`);
    return { ...work, artist: data.artist.name, inquiries: data.artist.contact };
  }
  if (name === "get_artist") return { artist: data.artist, pages: data.pages, collections: data.collections };
  return null;
}

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const rpcError = (id: unknown, code: number, message: string, status = 200) =>
  reply({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, status);

export const POST: APIRoute = async ({ request }) => {
  const body = await request.text();
  if (body.length > 10_000) return rpcError(null, -32600, "Request too large", 413);
  let message: any;
  try {
    message = JSON.parse(body);
  } catch {
    return rpcError(null, -32700, "Parse error", 400);
  }
  if (!message || Array.isArray(message) || typeof message.method !== "string") {
    return rpcError(null, -32600, "Invalid request", 400);
  }
  const { id, method, params = {} } = message;
  // Notifications (no id) need no answer
  if (id === undefined) return new Response(null, { status: 202, headers });
  const result = (value: unknown) => reply({ jsonrpc: "2.0", id, result: value });

  if (method === "initialize") {
    return result({
      protocolVersion: VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : VERSIONS[0],
      capabilities: { tools: {} },
      serverInfo: { name: "atelier-romeny", title: "Atelier Romeny", version: "1.0.0" },
      instructions: "The catalogue of the painter Edlef Romeny (1926–2017), kept by the family. Read-only.",
    });
  }
  if (method === "ping") return result({});
  if (method === "tools/list") return result({ tools: TOOLS });
  if (method === "tools/call") {
    if (!TOOLS.some((t) => t.name === params.name)) return rpcError(id, -32602, `Unknown tool: ${params.name}`);
    try {
      const value = await callTool(params.name, params.arguments ?? {}, request);
      return result({ content: [{ type: "text", text: JSON.stringify(value) }] });
    } catch (error) {
      return result({ content: [{ type: "text", text: (error as Error).message }], isError: true });
    }
  }
  return rpcError(id, -32601, `Method not found: ${method}`);
};

export const OPTIONS: APIRoute = () => new Response(null, { status: 204, headers });

// No server-sent event stream or sessions to close. A browser gets pointed to the guide.
export const ALL: APIRoute = ({ request }) =>
  request.method === "GET" && request.headers.get("accept")?.includes("text/html")
    ? Response.redirect(new URL("/llms.txt", request.url), 302)
    : new Response(null, { status: 405, headers: { ...headers, Allow: "POST, OPTIONS" } });
