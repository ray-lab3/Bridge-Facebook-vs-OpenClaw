import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";
import { verifySignature, sendMessage } from "../../services/facebook";
import axios from "axios";

vi.mock("axios");
const mockedAxios = vi.mocked(axios);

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

describe("sendMessage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends text message via Graph API", async () => {
    mockedAxios.post = vi.fn().mockResolvedValue({ data: { message_id: "mid.123" } });

    await sendMessage("recipient-id", "Hello!", "page-token");

    expect(mockedAxios.post).toHaveBeenCalledWith(
      "https://graph.facebook.com/v19.0/me/messages",
      {
        recipient: { id: "recipient-id" },
        message: { text: "Hello!" },
      },
      {
        params: { access_token: "page-token" },
      }
    );
  });

  it("retries once on failure then throws", async () => {
    mockedAxios.post = vi.fn().mockRejectedValue(new Error("Graph API error"));

    await expect(sendMessage("recipient-id", "Hello!", "page-token")).rejects.toThrow(
      "Graph API error"
    );
    expect(mockedAxios.post).toHaveBeenCalledTimes(2);
  });
});
