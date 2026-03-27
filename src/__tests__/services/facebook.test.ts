import { describe, it, expect } from "vitest";
import crypto from "crypto";
import { verifySignature } from "../../services/facebook";

describe("verifySignature", () => {
  const appSecret = "test-app-secret";

  it("returns true for valid signature", () => {
    const body = JSON.stringify({ test: "data" });
    const hmac = crypto.createHmac("sha256", appSecret).update(body).digest("hex");
    const signature = `sha256=${hmac}`;

    expect(verifySignature(body, signature, appSecret)).toBe(true);
  });

  it("returns false for invalid signature", () => {
    const body = JSON.stringify({ test: "data" });
    const signature = "sha256=invalidsignature";

    expect(verifySignature(body, signature, appSecret)).toBe(false);
  });

  it("returns false for missing signature", () => {
    const body = JSON.stringify({ test: "data" });

    expect(verifySignature(body, "", appSecret)).toBe(false);
  });
});
