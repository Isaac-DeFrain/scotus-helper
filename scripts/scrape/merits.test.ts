import { BASE_URL } from "@/src/constants";
import { parseMeritsListingPage } from "./merits";
import { parseDate } from "./utils";

const TERM = 24;

function meritsRowHtml(opts: {
  opinionNumber: string;
  date: string;
  docket: string;
  caseName: string;
  href: string;
  justice: string;
  citation: string;
}): string {
  const { opinionNumber, date, docket, caseName, href, justice, citation } =
    opts;
  return `<tr>
  <td>${opinionNumber}</td>
  <td>${date}</td>
  <td>${docket}</td>
  <td><a href="${href}">${caseName}</a></td>
  <td>${justice}</td>
  <td>${citation}</td>
</tr>`;
}

describe("parseMeritsListingPage", () => {
  it("maps valid rows to OpinionMetaData", () => {
    const html = `<table>${meritsRowHtml({
      opinionNumber: "42",
      date: "Jun 15, 2024",
      docket: "22-1234",
      caseName: "Foo v. Bar",
      href: "/opinions/24pdf/22-1234.pdf",
      justice: "Roberts",
      citation: "600 U.S. 1",
    })}</table>`;

    const opinions = parseMeritsListingPage(html, TERM);

    expect(opinions).toHaveLength(1);
    expect(opinions[0]).toEqual({
      opinionNumber: 42,
      opinionType: "merits",
      termYear: 2024,
      date: parseDate("Jun 15, 2024"),
      docket: "22-1234",
      caseName: "Foo v. Bar",
      justice: "Roberts",
      citation: "600 U.S. 1",
      pdfUrl: `${BASE_URL}/opinions/24pdf/22-1234.pdf`,
    });
  });

  it("skips rows with wrong column count", () => {
    const html = `<table><tr><td>1</td><td>Jun 1, 2024</td></tr></table>`;
    expect(parseMeritsListingPage(html, TERM)).toEqual([]);
  });

  it("skips rows with non-numeric opinion number", () => {
    const html = `<table>${meritsRowHtml({
      opinionNumber: "—",
      date: "Jun 15, 2024",
      docket: "22-1234",
      caseName: "Foo v. Bar",
      href: "/opinions/24pdf/22-1234.pdf",
      justice: "Roberts",
      citation: "600 U.S. 1",
    })}</table>`;
    expect(parseMeritsListingPage(html, TERM)).toEqual([]);
  });

  it("skips rows missing link, name, or docket", () => {
    const missingLink = `<table><tr>
  <td>1</td><td>Jun 15, 2024</td><td>22-1234</td>
  <td>No anchor</td><td>Roberts</td><td>600 U.S. 1</td>
</tr></table>`;
    expect(parseMeritsListingPage(missingLink, TERM)).toEqual([]);

    const missingDocket = `<table>${meritsRowHtml({
      opinionNumber: "1",
      date: "Jun 15, 2024",
      docket: "",
      caseName: "Foo v. Bar",
      href: "/x.pdf",
      justice: "Roberts",
      citation: "600 U.S. 1",
    })}</table>`;
    expect(parseMeritsListingPage(missingDocket, TERM)).toEqual([]);
  });

  it("passes absolute href unchanged", () => {
    const absolute = "https://cdn.example.com/opinion.pdf";
    const html = `<table>${meritsRowHtml({
      opinionNumber: "1",
      date: "Jun 15, 2024",
      docket: "22-1234",
      caseName: "Foo v. Bar",
      href: absolute,
      justice: "Roberts",
      citation: "600 U.S. 1",
    })}</table>`;

    const opinions = parseMeritsListingPage(html, TERM);
    expect(opinions[0]?.pdfUrl).toBe(absolute);
  });
});
