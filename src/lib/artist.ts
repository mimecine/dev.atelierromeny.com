// Who the painter is, for search engines and AI agents: page descriptions, structured data
// (schema.org JSON-LD), /llms.txt and the MCP server all draw on this.
export const SITE = "https://atelierromeny.com";

export const ARTIST = {
  /** the name he signed and exhibited under */
  name: "Edlef Romeny",
  fullName: "Edlef Wybo Rudolph Arthur ter Haar Romeny",
  alternateNames: [
    "Romeny",
    "E. Romeny",
    "Edlef ter Haar Romeny",
    "Edlef Wybo Rudolph Arthur ter Haar Romeny",
  ],
  born: "1926-02-14",
  died: "2017-12-25",
  birthPlace: "Sint-Michielsgestel, Netherlands",
  deathPlace: "Saint-Saturnin-lès-Apt, Provence, France",
  summary:
    "Edlef Romeny (1926–2017) was a Dutch painter, printmaker and glass artist who worked in Sweden and in Provence, where he settled in the Luberon in 1986.",
  sameAs: ["http://edlef-romeny.blogspot.com/"],
};

/** "Edlef Romeny (1926–2017), Dutch painter in Provence" */
export const BYLINE = "Edlef Romeny (1926–2017), Dutch painter in Provence";

const PERSON_ID = `${SITE}/#edlef-romeny`;

export const person = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: ARTIST.name,
  alternateName: ARTIST.alternateNames,
  description: ARTIST.summary,
  birthDate: ARTIST.born,
  deathDate: ARTIST.died,
  birthPlace: { "@type": "Place", name: ARTIST.birthPlace },
  deathPlace: { "@type": "Place", name: ARTIST.deathPlace },
  nationality: { "@type": "Country", name: "Netherlands" },
  jobTitle: ["Painter", "Printmaker", "Glass artist"],
  url: `${SITE}/bio/`,
  sameAs: ARTIST.sameAs,
};

export const website = {
  "@type": "WebSite",
  "@id": `${SITE}/#website`,
  name: "Atelier Romeny",
  url: `${SITE}/`,
  inLanguage: "en",
  about: { "@id": PERSON_ID },
};

export const creator = { "@id": PERSON_ID, "@type": "Person", name: ARTIST.name, url: `${SITE}/bio/` };

/** A JSON-LD document, safe to put inside a <script> tag */
export const jsonLdString = (...nodes: object[]) =>
  JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
