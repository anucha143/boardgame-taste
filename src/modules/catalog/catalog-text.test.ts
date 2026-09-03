import { expect, it } from "vitest";
import { catalogText } from "./catalog-text";
import { BggXmlMapper } from "./bgg-xml-mapper";

it("decodes apostrophes and double-encoded XML text without rendering HTML", () => {
  expect(catalogText("Aeon&#039;s End")).toBe("Aeon's End");
  expect(catalogText("Aeon&amp;#x27;s End &amp; Friends")).toBe(
    "Aeon's End & Friends",
  );
  expect(catalogText("&lt;img src=x&gt;")).toBe("<img src=x>");
  expect(catalogText("&#xD800; &#9999999;")).toBe("&#xD800; &#9999999;");
});
it("normalizes new BGG titles on ingestion while continuing to reject entity declarations", () => {
  expect(
    new BggXmlMapper().parseSearch(
      '<items><item type="boardgame" id="191189"><name type="primary" value="Aeon&amp;#039;s End"/><yearpublished value="2016"/></item></items>',
    ).games[0].primaryName,
  ).toBe("Aeon's End");
  expect(() =>
    new BggXmlMapper().parseSearch(
      '<!DOCTYPE items [<!ENTITY x "secret">]><items/>',
    ),
  ).toThrow();
});
