import { getAttributeValue, getElementsByTagName, textContent } from "domutils";
import { parseDocument } from "htmlparser2";

import { BASE_URL } from "@/src/constants";

export interface TableCell {
  text: string;
  linkText: string;
  href: string;
}

export function buildPdfUrl(relativeUrl: string): string {
  return relativeUrl.startsWith("http")
    ? relativeUrl
    : `${BASE_URL}${relativeUrl.startsWith("/") ? "" : "/"}${relativeUrl}`;
}

/** Parse a date string (e.g. "Jun 15, 2024") as Unix seconds. */
export function parseDate(date: string | Date): number {
  return new Date(date).getTime() / 1000;
}

/**
 * Parse every `tr` in the document into its `td` cells, exposing each cell's
 * trimmed text and its first link's trimmed text and href.
 */
export function parseTableRows(html: string): TableCell[][] {
  const document = parseDocument(html);

  return getElementsByTagName("tr", document).map((row) =>
    getElementsByTagName("td", row).map((cell) => {
      const link = getElementsByTagName("a", cell, true, 1)[0];
      return {
        text: textContent(cell).trim(),
        linkText: link ? textContent(link).trim() : "",
        href: link ? (getAttributeValue(link, "href") ?? "") : "",
      };
    }),
  );
}
