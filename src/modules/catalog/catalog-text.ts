/** Decode bounded character references as plain text, never as HTML/markup. */
export function catalogText(value: string): string {
  const named: Record<string, string> = {
    amp: "&",
    apos: "'",
    quot: '"',
    lt: "<",
    gt: ">",
    nbsp: " ",
  };
  let text = value;
  for (let pass = 0; pass < 2; pass++) {
    text = text.replace(
      /&(#x[\da-f]{1,6}|#\d{1,7}|amp|apos|quot|lt|gt|nbsp);/gi,
      (match, code: string) => {
        if (!code.startsWith("#")) return named[code.toLowerCase()] ?? match;
        const point =
          code[1].toLowerCase() === "x"
            ? parseInt(code.slice(2), 16)
            : Number(code.slice(1));
        return point > 0 &&
          point <= 0x10ffff &&
          !(point >= 0xd800 && point <= 0xdfff)
          ? String.fromCodePoint(point)
          : match;
      },
    );
  }
  return text;
}
