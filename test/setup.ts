import { afterEach, vi } from "vitest";

// Tests mock the session and database; reset call history between cases.
afterEach(() => {
  vi.clearAllMocks();
});
