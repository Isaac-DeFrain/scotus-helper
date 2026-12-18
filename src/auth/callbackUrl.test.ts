/**
 * Tests for callbackUrl sanitizing.
 */

import { safeCallbackUrl, withCallbackUrl } from "./callbackUrl";

describe("safeCallbackUrl", () => {
  it.each(["/", "/history/42", "/history?since=1&until=2"])(
    "keeps relative path %s",
    (url) => {
      expect(safeCallbackUrl(url)).toBe(url);
    },
  );

  it.each([
    undefined,
    null,
    42,
    ["/history"],
    "",
    "history",
    "https://evil.example",
    "javascript:alert(1)",
    "//evil.example",
    "/\\evil.example",
  ])("falls back to / for %p", (url) => {
    expect(safeCallbackUrl(url)).toBe("/");
  });
});

describe("withCallbackUrl", () => {
  it("omits the param for the default target", () => {
    expect(withCallbackUrl("/login", "/")).toBe("/login");
  });

  it("encodes a non-default target", () => {
    expect(withCallbackUrl("/register", "/history?since=1")).toBe(
      "/register?callbackUrl=%2Fhistory%3Fsince%3D1",
    );
  });
});
