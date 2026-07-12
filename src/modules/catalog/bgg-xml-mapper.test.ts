import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  BggMalformedXmlError,
  BggResponseTooLargeError,
  BggUnsafeXmlError,
} from "./errors";
import { BggXmlMapper } from "./bgg-xml-mapper";

const fixture = (name: string) =>
  readFile(
    fileURLToPath(
      new URL(`../../../tests/fixtures/bgg/${name}`, import.meta.url),
    ),
    "utf8",
  );

describe("BggXmlMapper", () => {
  const mapper = new BggXmlMapper();

  it("maps sanitized search XML into the internal DTO", async () => {
    const result = mapper.parseSearch(await fixture("search-azul.xml"));
    expect(result.games).toHaveLength(2);
    expect(result.games[0]).toMatchObject({
      bggId: 230802,
      primaryName: "Azul",
      yearPublished: 2017,
      type: "boardgame",
    });
  });

  it("maps thing details, taxonomies, ratings, and source URL", async () => {
    const result = mapper.parseThing(await fixture("thing-230802.xml"));
    expect(result).toMatchObject({
      bggId: 230802,
      primaryName: "Azul",
      minPlayers: 2,
      maxPlayers: 4,
      complexityWeight: 1.76,
      bggUrl: "https://boardgamegeek.com/boardgame/230802",
    });
    expect(result.mechanics.map((item) => item.name)).toEqual([
      "Open Drafting",
      "Tile Placement",
    ]);
  });

  it("maps the hot list with stable ranks", async () => {
    const result = mapper.parseHot(await fixture("hot-boardgame.xml"));
    expect(result.games.map((game) => game.rank)).toEqual([1, 2]);
  });

  it("rejects DTD/entity declarations before parsing", async () => {
    expect(() =>
      mapper.parseSearch(await fixture("unsafe-doctype.xml")),
    ).rejects.toBeInstanceOf(BggUnsafeXmlError);
  });

  it("rejects malformed and oversized XML", async () => {
    expect(() =>
      mapper.parseSearch(await fixture("malformed.xml")),
    ).rejects.toBeInstanceOf(BggMalformedXmlError);
    expect(() =>
      new BggXmlMapper({ maxResponseBytes: 5 }).parseSearch("<items />"),
    ).toThrow(BggResponseTooLargeError);
  });
});
