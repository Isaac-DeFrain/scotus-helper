/**
 * Unit tests for credentials login rate limiting and session helper shapes.
 */

import {
  clearLoginFailures,
  isLoginRateLimited,
  recordLoginFailure,
} from "./loginAttempts";

describe("loginAttempts", () => {
  const email = `rate-limit-${Date.now()}@example.com`;

  afterEach(() => {
    clearLoginFailures(email);
  });

  it("is not limited before any failures", () => {
    expect(isLoginRateLimited(email)).toBe(false);
  });

  it("locks out after repeated failures", () => {
    for (let i = 0; i < 10; i++) {
      recordLoginFailure(email);
    }
    expect(isLoginRateLimited(email)).toBe(true);
  });

  it("clears the lock after a successful login", () => {
    for (let i = 0; i < 10; i++) {
      recordLoginFailure(email);
    }
    clearLoginFailures(email);
    expect(isLoginRateLimited(email)).toBe(false);
  });
});
