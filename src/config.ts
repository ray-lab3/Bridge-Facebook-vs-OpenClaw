import dotenv from "dotenv";
import { AppConfig } from "./types";

dotenv.config();

export function loadConfig(): AppConfig {
  const required = [
    "FB_VERIFY_TOKEN",
    "FB_PAGE_ACCESS_TOKEN",
    "FB_APP_SECRET",
    "OPENCLAW_WEBHOOK_URL",
    "OPENCLAW_HOOK_TOKEN",
  ];

  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  return {
    fbVerifyToken: process.env.FB_VERIFY_TOKEN!,
    fbPageAccessToken: process.env.FB_PAGE_ACCESS_TOKEN!,
    fbAppSecret: process.env.FB_APP_SECRET!,
    openclawWebhookUrl: process.env.OPENCLAW_WEBHOOK_URL!,
    openclawHookToken: process.env.OPENCLAW_HOOK_TOKEN!,
    port: parseInt(process.env.PORT || "3000", 10),
  };
}
