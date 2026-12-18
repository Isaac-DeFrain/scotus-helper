import { registerPageSubtitle } from "./registerSubtitle";

describe("registerPageSubtitle", () => {
  it("mentions email only when OAuth is disabled", () => {
    expect(registerPageSubtitle([])).toBe("Register with email and password.");
  });

  it("names a single OAuth provider", () => {
    expect(registerPageSubtitle(["github"])).toBe(
      "Register with email, or continue with GitHub.",
    );
  });

  it("lists multiple OAuth providers", () => {
    expect(registerPageSubtitle(["github", "google"])).toBe(
      "Register with email, or continue with GitHub or Google.",
    );
  });
});
