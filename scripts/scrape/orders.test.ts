import { BASE_URL } from "@/src/constants";
import { parseOrdersListingPage } from "./orders";
import { parseDate } from "./utils";

const TERM = 24;

function ordersRowHtml(opts: {
  date: string;
  docket: string;
  caseName: string;
  href: string;
  justice: string;
  citation: string;
}): string {
  const { date, docket, caseName, href, justice, citation } = opts;
  return `<tr>
  <td>${date}</td>
  <td>${docket}</td>
  <td><a href="${href}">${caseName}</a></td>
  <td>${justice}</td>
  <td>${citation}</td>
</tr>`;
}

describe("parseOrdersListingPage", () => {
  it("maps valid rows to OpinionMetaData", () => {
    const html = `<table>${ordersRowHtml({
      date: "Jun 15, 2024",
      docket: "22-1234",
      caseName: "Foo v. Bar",
      href: "/opinions/24pdf/22-1234.pdf",
      justice: "Roberts",
      citation: "600 U.S. 1",
    })}</table>`;

    const opinions = parseOrdersListingPage(html, TERM);

    expect(opinions).toHaveLength(1);
    expect(opinions[0]).toEqual({
      opinionType: "orders",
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
    const html = `<table><tr><td>Jun 1, 2024</td><td>22-1234</td></tr></table>`;
    expect(parseOrdersListingPage(html, TERM)).toEqual([]);
  });

  it("skips rows missing link, name, or docket", () => {
    const missingLink = `<table><tr>
  <td>Jun 15, 2024</td><td>22-1234</td>
  <td>No anchor</td><td>Roberts</td><td>600 U.S. 1</td>
</tr></table>`;
    expect(parseOrdersListingPage(missingLink, TERM)).toEqual([]);

    const missingDocket = `<table>${ordersRowHtml({
      date: "Jun 15, 2024",
      docket: "",
      caseName: "Foo v. Bar",
      href: "/x.pdf",
      justice: "Roberts",
      citation: "600 U.S. 1",
    })}</table>`;
    expect(parseOrdersListingPage(missingDocket, TERM)).toEqual([]);
  });

  it("passes absolute href unchanged", () => {
    const absolute = "https://cdn.example.com/opinion.pdf";
    const html = `<table>${ordersRowHtml({
      date: "Jun 15, 2024",
      docket: "22-1234",
      caseName: "Foo v. Bar",
      href: absolute,
      justice: "Roberts",
      citation: "600 U.S. 1",
    })}</table>`;

    const opinions = parseOrdersListingPage(html, TERM);
    expect(opinions[0]?.pdfUrl).toBe(absolute);
  });
});
