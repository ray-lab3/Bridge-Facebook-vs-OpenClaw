import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("loadConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("loads config from environment variables", async () => {
    process.env.FB_VERIFY_TOKEN = "test-verify";
    process.env.FB_PAGE_ACCESS_TOKEN = "test-page-token";
    process.env.FB_APP_SECRET = "test-secret";
    process.env.OPENCLAW_WEBHOOK_URL = "http://localhost:8000/hooks/test";
    process.env.OPENCLAW_HOOK_TOKEN = "test-hook-token";
    process.env.PORT = "4000";

    const { loadConfig } = await import("../config");
    const config = loadConfig();

    expect(config.fbVerifyToken).toBe("test-verify");
    expect(config.fbPageAccessToken).toBe("test-page-token");
    expect(config.fbAppSecret).toBe("test-secret");
    expect(config.openclawWebhookUrl).toBe("http://localhost:8000/hooks/test");
    expect(config.openclawHookToken).toBe("test-hook-token");
    expect(config.port).toBe(4000);
  });

  it("throws if required env vars are missing", async () => {
    delete process.env.FB_VERIFY_TOKEN;
    delete process.env.FB_PAGE_ACCESS_TOKEN;
    delete process.env.FB_APP_SECRET;
    delete process.env.OPENCLAW_WEBHOOK_URL;
    delete process.env.OPENCLAW_HOOK_TOKEN;

    const { loadConfig } = await import("../config");
    expect(() => loadConfig()).toThrow("Missing required environment variable");
  });

  it("defaults port to 3000", async () => {
    process.env.FB_VERIFY_TOKEN = "test";
    process.env.FB_PAGE_ACCESS_TOKEN = "test";
    process.env.FB_APP_SECRET = "test";
    process.env.OPENCLAW_WEBHOOK_URL = "http://localhost:8000/hooks/test";
    process.env.OPENCLAW_HOOK_TOKEN = "test";
    delete process.env.PORT;

    const { loadConfig } = await import("../config");
    const config = loadConfig();

    expect(config.port).toBe(3000);
  });
});
