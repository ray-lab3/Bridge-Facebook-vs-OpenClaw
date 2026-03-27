import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import crypto from "crypto";
import { createWebhookRouter } from "../../routes/webhook";
import { AppConfig } from "../../types";

vi.mock("../../services/openclaw", () => ({
  forwardToOpenClaw: vi.fn().mockResolvedValue("AI response"),
}));

vi.mock("../../services/facebook", async () => {
  const actual = await vi.importActual("../../services/facebook");
  return {
    ...actual,
    sendMessage: vi.fn().mockResolvedValue(undefined),
  };
});

import { forwardToOpenClaw } from "../../services/openclaw";
import { sendMessage } from "../../services/facebook";

const config: AppConfig = {
  fbVerifyToken: "test-verify-token",
  fbPageAccessToken: "test-page-token",
  fbAppSecret: "test-app-secret",
  openclawWebhookUrl: "http://localhost:8000/hooks/test",
  openclawHookToken: "test-hook-token",
  port: 3000,
};

function createApp() {
  const app = express();
  app.use(
    express.json({
      verify: (req: any, _res, buf) => {
        req.rawBody = buf.toString();
      },
    })
  );
  app.use("/webhook", createWebhookRouter(config));
  return app;
}

function signBody(body: string, secret: string): string {
  const hmac = crypto.createHmac("sha256", secret).update(body).digest("hex");
  return `sha256=${hmac}`;
}

describe("GET /webhook", () => {
  it("returns challenge when verify token matches", async () => {
    const app = createApp();
    const res = await request(app).get("/webhook").query({
      "hub.mode": "subscribe",
      "hub.verify_token": "test-verify-token",
      "hub.challenge": "challenge-123",
    });

    expect(res.status).toBe(200);
    expect(res.text).toBe("challenge-123");
  });

  it("returns 403 when verify token does not match", async () => {
    const app = createApp();
    const res = await request(app).get("/webhook").query({
      "hub.mode": "subscribe",
      "hub.verify_token": "wrong-token",
      "hub.challenge": "challenge-123",
    });

    expect(res.status).toBe(403);
  });
});

describe("POST /webhook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("processes text message and sends response", async () => {
    const app = createApp();
    const body = {
      object: "page",
      entry: [
        {
          id: "page-id",
          time: 1234567890,
          messaging: [
            {
              sender: { id: "user-123" },
              recipient: { id: "page-id" },
              timestamp: 1234567890,
              message: { mid: "mid.123", text: "Hello" },
            },
          ],
        },
      ],
    };
    const bodyStr = JSON.stringify(body);
    const signature = signBody(bodyStr, "test-app-secret");

    const res = await request(app)
      .post("/webhook")
      .set("X-Hub-Signature-256", signature)
      .set("Content-Type", "application/json")
      .send(bodyStr);

    expect(res.status).toBe(200);
    expect(res.text).toBe("EVENT_RECEIVED");
    expect(forwardToOpenClaw).toHaveBeenCalledWith(
      "Hello",
      "user-123",
      "http://localhost:8000/hooks/test",
      "test-hook-token"
    );
    expect(sendMessage).toHaveBeenCalledWith("user-123", "AI response", "test-page-token");
  });

  it("returns 403 for invalid signature", async () => {
    const app = createApp();
    const body = { object: "page", entry: [] };

    const res = await request(app)
      .post("/webhook")
      .set("X-Hub-Signature-256", "sha256=invalid")
      .set("Content-Type", "application/json")
      .send(JSON.stringify(body));

    expect(res.status).toBe(403);
  });

  it("replies with unsupported message for non-text messages", async () => {
    const app = createApp();
    const body = {
      object: "page",
      entry: [
        {
          id: "page-id",
          time: 1234567890,
          messaging: [
            {
              sender: { id: "user-123" },
              recipient: { id: "page-id" },
              timestamp: 1234567890,
              message: { mid: "mid.123" },
            },
          ],
        },
      ],
    };
    const bodyStr = JSON.stringify(body);
    const signature = signBody(bodyStr, "test-app-secret");

    const res = await request(app)
      .post("/webhook")
      .set("X-Hub-Signature-256", signature)
      .set("Content-Type", "application/json")
      .send(bodyStr);

    expect(res.status).toBe(200);
    expect(forwardToOpenClaw).not.toHaveBeenCalled();
    expect(sendMessage).toHaveBeenCalledWith(
      "user-123",
      "Hiện tại tôi chỉ hỗ trợ tin nhắn văn bản.",
      "test-page-token"
    );
  });
});
