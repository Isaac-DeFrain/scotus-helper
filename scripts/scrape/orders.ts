import { type OpinionMetaData } from "@/src/opinion";
import { buildPdfUrl, parseDate, parseTableRows } from "./utils";

const ORDERS_NUM_COLS = 5;

/**
 * Parse the orders opinion listing page (5-column table).
 * Columns: Date, Docket, Case Name (PDF link), Justice, Citation
 */
export function parseOrdersListingPage(
  html: string,
  term: number,
): OpinionMetaData[] {
  const opinions: OpinionMetaData[] = [];

  for (const cells of parseTableRows(html)) {
    if (cells.length !== ORDERS_NUM_COLS) continue;
    const [dateCell, docketCell, nameCell, justiceCell, citeCell] = cells;

    const docket = docketCell.text;
    const caseName = nameCell.linkText;
    const relativeUrl = nameCell.href;

    if (!caseName || !relativeUrl || !docket) continue;

    opinions.push({
      opinionType: "orders",
      termYear: 2000 + term,
      date: parseDate(dateCell.text),
      docket,
      caseName,
      justice: justiceCell.text,
      citation: citeCell.text,
      pdfUrl: buildPdfUrl(relativeUrl),
    });
  }

  return opinions;
}
