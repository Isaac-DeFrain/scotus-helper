/**
 * Tests for requireSessionUserId without spinning up Next.js.
 */

import { NextResponse } from "next/server";

const authMock = jest.fn();

jest.mock("@/auth", () => ({
  auth: (...args: unknown[]) => authMock(...args),
}));

import { requireSessionUserId } from "./requireSession";

describe("requireSessionUserId", () => {
  beforeEach(() => {
    authMock.mockReset();
  });

  it("returns 401 when there is no session", async () => {
    authMock.mockResolvedValue(null);

    const result = await requireSessionUserId();
    expect(result.error).toBeInstanceOf(NextResponse);
    expect(result.error?.status).toBe(401);
    expect(result.userId).toBeUndefined();
  });

  it("returns the session user id when authenticated", async () => {
    authMock.mockResolvedValue({ user: { id: "user-123", email: "a@b.c" } });

    const result = await requireSessionUserId();
    expect(result.error).toBeUndefined();
    expect(result.userId).toBe("user-123");
  });
});
