import { XMLParser, XMLValidator } from "fast-xml-parser";
import { z } from "zod";

import {
  CatalogGameDetailSchema,
  CatalogGameSummarySchema,
  CatalogHotResultSchema,
  CatalogSearchResultSchema,
  type CatalogGameDetail,
  type CatalogGameSummary,
  type CatalogHotResult,
  type CatalogSearchResult,
  type CatalogTaxonomy,
} from "./dto";
import {
  BggGameNotFoundError,
  BggInvalidResponseError,
  BggMalformedXmlError,
  BggResponseTooLargeError,
  BggUnsafeXmlError,
  CatalogError,
} from "./errors";

const FORBIDDEN_XML_DECLARATION = /<!\s*(?:DOCTYPE|ENTITY)\b/i;
const BGG_GAME_URL = "https://boardgamegeek.com/boardgame";

type XmlObject = Record<string, unknown>;

export interface BggXmlMapperOptions {
  maxResponseBytes?: number;
}

export class BggXmlMapper {
  readonly maxResponseBytes: number;
  private readonly parser: XMLParser;

  constructor(options: BggXmlMapperOptions = {}) {
    const maxResponseBytes = options.maxResponseBytes ?? 1_000_000;
    if (!Number.isSafeInteger(maxResponseBytes) || maxResponseBytes < 1) {
      throw new RangeError("maxResponseBytes must be a positive safe integer.");
    }

    this.maxResponseBytes = maxResponseBytes;
    this.parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
      allowBooleanAttributes: false,
      parseAttributeValue: false,
      parseTagValue: false,
      processEntities: false,
      trimValues: true,
    });
  }

  parseSearch(xml: string): CatalogSearchResult {
    return this.mapSafely(() => {
      const document = this.parseDocument(xml);
      const root = requireObject(document.items);
      const games = asArray(root.item).map((item) =>
        this.mapSummary(requireObject(item)),
      );
      return CatalogSearchResultSchema.parse({ games });
    });
  }

  parseThing(xml: string): CatalogGameDetail {
    const game = this.parseThings(xml)[0];
    if (!game) {
      throw new BggGameNotFoundError();
    }
    return game;
  }

  parseThings(xml: string): CatalogGameDetail[] {
    return this.mapSafely(() => {
      const document = this.parseDocument(xml);
      const root = requireObject(document.items);
      return asArray(root.item).map((item) =>
        this.mapThing(requireObject(item)),
      );
    });
  }

  parseHot(xml: string): CatalogHotResult {
    return this.mapSafely(() => {
      const document = this.parseDocument(xml);
      const root = requireObject(document.items);
      const games = asArray(root.item).map((rawItem) => {
        const item = requireObject(rawItem);
        const bggId = requiredPositiveInteger(attribute(item, "id"));
        const rank = requiredPositiveInteger(attribute(item, "rank"));

        return CatalogGameSummarySchema.extend({
          rank: z.number().int().positive(),
        }).parse({
          bggId,
          rank,
          type: "boardgame",
          primaryName: valueAttribute(item.name),
          yearPublished: integerValue(item.yearpublished),
          thumbnailUrl: valueAttribute(item.thumbnail),
          bggUrl: `${BGG_GAME_URL}/${bggId}`,
        });
      });

      return CatalogHotResultSchema.parse({ games });
    });
  }

  private parseDocument(xml: string): XmlObject {
    if (typeof xml !== "string") {
      throw new BggMalformedXmlError();
    }

    const byteLength = new TextEncoder().encode(xml).byteLength;
    if (byteLength > this.maxResponseBytes) {
      throw new BggResponseTooLargeError(this.maxResponseBytes);
    }

    if (FORBIDDEN_XML_DECLARATION.test(xml)) {
      throw new BggUnsafeXmlError();
    }

    const validation = XMLValidator.validate(xml, {
      allowBooleanAttributes: false,
    });
    if (validation !== true) {
      throw new BggMalformedXmlError(validation);
    }

    try {
      return requireObject(this.parser.parse(xml));
    } catch (error) {
      if (error instanceof CatalogError) {
        throw error;
      }
      throw new BggMalformedXmlError(error);
    }
  }

  private mapSummary(item: XmlObject): CatalogGameSummary {
    const bggId = requiredPositiveInteger(attribute(item, "id"));
    const names = asArray(item.name).map(requireObject);
    const primaryName =
      names.find((name) => attribute(name, "type") === "primary") ?? names[0];

    return CatalogGameSummarySchema.parse({
      bggId,
      type: attribute(item, "type"),
      primaryName: primaryName ? attribute(primaryName, "value") : null,
      yearPublished: integerValue(item.yearpublished),
      thumbnailUrl: null,
      bggUrl: `${BGG_GAME_URL}/${bggId}`,
    });
  }

  private mapThing(source: XmlObject): CatalogGameDetail {
    const summary = this.mapSummary(source);
    const names = asArray(source.name).map(requireObject);
    const alternateNames = names
      .filter((name) => attribute(name, "type") === "alternate")
      .map((name) => attribute(name, "value"))
      .filter((name): name is string => Boolean(name));
    const ratings = optionalObject(optionalObject(source.statistics)?.ratings);

    return CatalogGameDetailSchema.parse({
      ...summary,
      thumbnailUrl: textContent(source.thumbnail),
      imageUrl: textContent(source.image),
      alternateNames: uniqueStrings(alternateNames),
      description: textContent(source.description),
      minPlayers: integerValue(source.minplayers),
      maxPlayers: integerValue(source.maxplayers),
      minPlaytimeMinutes: integerValue(source.minplaytime),
      maxPlaytimeMinutes: integerValue(source.maxplaytime),
      minAge: integerValue(source.minage),
      bggRating: numberValue(ratings?.average),
      bayesRating: numberValue(ratings?.bayesaverage),
      complexityWeight: numberValue(ratings?.averageweight),
      categories: this.mapTaxonomies(source, "boardgamecategory"),
      mechanics: this.mapTaxonomies(source, "boardgamemechanic"),
    });
  }

  private mapTaxonomies(
    item: XmlObject,
    linkType: "boardgamecategory" | "boardgamemechanic",
  ): CatalogTaxonomy[] {
    const seen = new Set<number>();
    const result: CatalogTaxonomy[] = [];

    for (const rawLink of asArray(item.link)) {
      const link = requireObject(rawLink);
      if (attribute(link, "type") !== linkType) {
        continue;
      }

      const bggId = requiredPositiveInteger(attribute(link, "id"));
      const name = attribute(link, "value");
      if (!name || seen.has(bggId)) {
        continue;
      }

      seen.add(bggId);
      result.push({ bggId, name });
    }

    return result;
  }

  private mapSafely<T>(map: () => T): T {
    try {
      return map();
    } catch (error) {
      if (error instanceof CatalogError) {
        throw error;
      }
      throw new BggInvalidResponseError(error);
    }
  }
}

function isObject(value: unknown): value is XmlObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireObject(value: unknown): XmlObject {
  if (!isObject(value)) {
    throw new TypeError("Expected an XML object node.");
  }
  return value;
}

function optionalObject(value: unknown): XmlObject | null {
  return isObject(value) ? value : null;
}

function asArray(value: unknown): unknown[] {
  if (value === undefined || value === null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

function attribute(node: XmlObject, name: string): string | null {
  const value = node[`@_${name}`];
  if (typeof value === "string") {
    return value.trim() || null;
  }
  if (typeof value === "number") {
    return String(value);
  }
  return null;
}

function valueAttribute(node: unknown): string | null {
  const object = optionalObject(node);
  return object ? attribute(object, "value") : null;
}

function textContent(node: unknown): string | null {
  if (typeof node === "string") {
    return normalizeBggText(node);
  }

  const object = optionalObject(node);
  if (!object) {
    return null;
  }

  const text = object["#text"];
  return typeof text === "string" ? normalizeBggText(text) : null;
}

const HTML_ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  apos: "'",
  bull: "•",
  copy: "©",
  gt: ">",
  hellip: "…",
  laquo: "«",
  ldquo: "“",
  lsquo: "‘",
  lt: "<",
  mdash: "—",
  middot: "·",
  nbsp: " ",
  ndash: "–",
  quot: '"',
  raquo: "»",
  rdquo: "”",
  reg: "®",
  rsquo: "’",
  trade: "™",
};

export function normalizeBggText(value: string): string | null {
  let decoded = value;
  // BGG descriptions can contain a second HTML-encoding layer, for example
  // "&amp;mdash;". Decode a bounded number of passes, then remove source HTML.
  for (let pass = 0; pass < 3; pass += 1) {
    const next = decoded.replace(
      /&(?:#(\d+)|#x([\da-f]+)|([a-z][\da-z]+));/gi,
      (entity, decimal: string, hexadecimal: string, named: string) => {
        if (decimal) return safeCodePoint(Number(decimal), entity);
        if (hexadecimal)
          return safeCodePoint(Number.parseInt(hexadecimal, 16), entity);
        return HTML_ENTITIES[named.toLocaleLowerCase("en-US")] ?? entity;
      },
    );
    if (next === decoded) break;
    decoded = next;
  }

  decoded = decoded
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return decoded || null;
}

function safeCodePoint(value: number, fallback: string): string {
  return Number.isInteger(value) &&
    value > 0 &&
    value <= 0x10ffff &&
    !(value >= 0xd800 && value <= 0xdfff)
    ? String.fromCodePoint(value)
    : fallback;
}

function numberValue(node: unknown): number | null {
  const raw = valueAttribute(node);
  if (raw === null || raw === "") {
    return null;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function integerValue(node: unknown): number | null {
  const value = numberValue(node);
  return value !== null && Number.isInteger(value) ? value : null;
}

function requiredPositiveInteger(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) {
    throw new TypeError("Expected a positive integer XML attribute.");
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new TypeError("Expected a positive safe integer XML attribute.");
  }
  return parsed;
}

function uniqueStrings(values: string[]): string[] {
  return [...new Set(values)];
}
