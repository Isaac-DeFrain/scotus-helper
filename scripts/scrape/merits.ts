import { type OpinionMetaData } from "@/src/opinion";
import { buildPdfUrl, parseDate, parseTableRows } from "./utils";

const MERITS_NUM_COLS = 6;

/**
 * Parse the merits opinion listing page (6-column table).
 * Columns: #, Date, Docket, Case Name (PDF link), Justice, Citation
 */
export function parseMeritsListingPage(
  html: string,
  term: number,
): OpinionMetaData[] {
  const opinions: OpinionMetaData[] = [];

  for (const cells of parseTableRows(html)) {
    if (cells.length !== MERITS_NUM_COLS) continue;
    const [numberCell, dateCell, docketCell, nameCell, justiceCell, citeCell] =
      cells;

    const opinionNumber = parseInt(numberCell.text, 10);
    if (isNaN(opinionNumber)) continue;

    const docket = docketCell.text;
    const caseName = nameCell.linkText;
    const relativeUrl = nameCell.href;

    if (!caseName || !relativeUrl || !docket) continue;

    opinions.push({
      opinionNumber,
      opinionType: "merits",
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
