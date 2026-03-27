# Facebook Messenger - OpenClaw Bridge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Bridge server that receives Facebook Messenger webhooks and forwards messages to OpenClaw, then sends OpenClaw's response back to the customer via Facebook Graph API.

**Architecture:** Express.js server with two main flows: (1) Facebook webhook verification and message ingestion, (2) OpenClaw webhook forwarding and Facebook response delivery. Signature verification ensures only legitimate Facebook requests are processed.

**Tech Stack:** Node.js, TypeScript, Express.js, axios, dotenv, vitest

---

## File Structure

```
Bridge-Facebook-vs-OpenClaw/
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
├── src/
│   ├── index.ts              # Express server bootstrap
│   ├── config.ts             # Env var loading + validation
│   ├── types/
│   │   └── index.ts          # All TypeScript interfaces
│   ├── routes/
│   │   └── webhook.ts        # GET + POST /webhook routes
│   └── services/
│       ├── facebook.ts       # Signature verify + send message via Graph API
│       └── openclaw.ts       # Forward message to OpenClaw webhook
└── src/__tests__/
    ├── config.test.ts
    ├── services/
    │   ├── facebook.test.ts
    │   └── openclaw.test.ts
    └── routes/
        └── webhook.test.ts
```

---

### Task 1: Project Setup

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.env.example`
- Create: `.gitignore`

- [ ] **Step 1: Initialize project and install dependencies**

```bash
npm init -y
npm install express axios dotenv
npm install -D typescript @types/express @types/node vitest
npx tsc --init
```

- [ ] **Step 2: Configure package.json scripts**

Replace the `scripts` section in `package.json`:

```json
{
  "scripts": {
    "dev": "npx tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 3: Configure tsconfig.json**

Replace `tsconfig.json` contents:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "src/__tests__"]
}
```

- [ ] **Step 4: Create .env.example**

```
FB_VERIFY_TOKEN=your_verify_token_here
FB_PAGE_ACCESS_TOKEN=your_page_access_token_here
FB_APP_SECRET=your_app_secret_here
OPENCLAW_WEBHOOK_URL=http://localhost:8000/hooks/your-hook
OPENCLAW_HOOK_TOKEN=your_openclaw_hook_token_here
PORT=3000
```

- [ ] **Step 5: Create .gitignore**

```
node_modules/
dist/
.env
```

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json tsconfig.json .env.example .gitignore
git commit -m "chore: initialize project with typescript, express, vitest"
```

---

### Task 2: Types & Config

**Files:**
- Create: `src/types/index.ts`
- Create: `src/config.ts`
- Create: `src/__tests__/config.test.ts`

- [ ] **Step 1: Write the types file**

Create `src/types/index.ts`:

```typescript
export interface FacebookMessageEvent {
  sender: { id: string };
  recipient: { id: string };
  timestamp: number;
  message?: {
    mid: string;
    text?: string;
  };
}

export interface FacebookWebhookBody {
  object: string;
  entry: Array<{
    id: string;
    time: number;
    messaging: FacebookMessageEvent[];
  }>;
}

export interface FacebookSendRequest {
  recipient: { id: string };
  message: { text: string };
}

export interface OpenClawWebhookPayload {
  text: string;
  senderId: string;
}

export interface AppConfig {
  fbVerifyToken: string;
  fbPageAccessToken: string;
  fbAppSecret: string;
  openclawWebhookUrl: string;
  openclawHookToken: string;
  port: number;
}
```

- [ ] **Step 2: Write the failing test for config**

Create `src/__tests__/config.test.ts`:

```typescript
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
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/__tests__/config.test.ts`
Expected: FAIL — cannot find module `../config`

- [ ] **Step 4: Implement config.ts**

Create `src/config.ts`:

```typescript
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
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/__tests__/config.test.ts`
Expected: 3 tests PASS

- [ ] **Step 6: Commit**

```bash
git add src/types/index.ts src/config.ts src/__tests__/config.test.ts
git commit -m "feat: add types and config with validation"
```

---

### Task 3: Facebook Service — Signature Verification

**Files:**
- Create: `src/services/facebook.ts`
- Create: `src/__tests__/services/facebook.test.ts`

- [ ] **Step 1: Write failing tests for signature verification**

Create `src/__tests__/services/facebook.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/services/facebook.test.ts`
Expected: FAIL — cannot find module `../../services/facebook`

- [ ] **Step 3: Implement verifySignature**

Create `src/services/facebook.ts`:

```typescript
import crypto from "crypto";
import axios from "axios";

const GRAPH_API_URL = "https://graph.facebook.com/v19.0";

export function verifySignature(
  body: string,
  signature: string,
  appSecret: string
): boolean {
  if (!signature) return false;

  const expectedHmac = crypto
    .createHmac("sha256", appSecret)
    .update(body)
    .digest("hex");
  const expectedSignature = `sha256=${expectedHmac}`;

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/services/facebook.test.ts`
Expected: 3 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/facebook.ts src/__tests__/services/facebook.test.ts
git commit -m "feat: add facebook signature verification"
```

---

### Task 4: Facebook Service — Send Message

**Files:**
- Modify: `src/services/facebook.ts`
- Modify: `src/__tests__/services/facebook.test.ts`

- [ ] **Step 1: Write failing tests for sendMessage**

Append to `src/__tests__/services/facebook.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";
import { verifySignature, sendMessage } from "../../services/facebook";
import axios from "axios";

vi.mock("axios");
const mockedAxios = vi.mocked(axios);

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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/services/facebook.test.ts`
Expected: FAIL — `sendMessage` is not exported

- [ ] **Step 3: Implement sendMessage**

Append to `src/services/facebook.ts`:

```typescript
export async function sendMessage(
  recipientId: string,
  text: string,
  pageAccessToken: string
): Promise<void> {
  const url = `${GRAPH_API_URL}/me/messages`;
  const body = {
    recipient: { id: recipientId },
    message: { text },
  };
  const params = { access_token: pageAccessToken };

  try {
    await axios.post(url, body, { params });
  } catch (error) {
    console.error("Facebook Graph API error, retrying...", error);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await axios.post(url, body, { params });
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/services/facebook.test.ts`
Expected: 5 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/facebook.ts src/__tests__/services/facebook.test.ts
git commit -m "feat: add facebook sendMessage with retry"
```

---

### Task 5: OpenClaw Service

**Files:**
- Create: `src/services/openclaw.ts`
- Create: `src/__tests__/services/openclaw.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/__tests__/services/openclaw.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";
import { forwardToOpenClaw } from "../../services/openclaw";
import axios from "axios";

vi.mock("axios");
const mockedAxios = vi.mocked(axios);

describe("forwardToOpenClaw", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends message to OpenClaw webhook and returns response text", async () => {
    mockedAxios.post = vi.fn().mockResolvedValue({
      data: { response: "Xin chào! Tôi có thể giúp gì cho bạn?" },
    });

    const result = await forwardToOpenClaw(
      "Hello",
      "sender-123",
      "http://localhost:8000/hooks/test",
      "hook-token"
    );

    expect(result).toBe("Xin chào! Tôi có thể giúp gì cho bạn?");
    expect(mockedAxios.post).toHaveBeenCalledWith(
      "http://localhost:8000/hooks/test",
      { text: "Hello", senderId: "sender-123" },
      {
        headers: { Authorization: "Bearer hook-token" },
        timeout: 10000,
      }
    );
  });

  it("returns fallback message on timeout", async () => {
    mockedAxios.post = vi.fn().mockRejectedValue(new Error("timeout"));

    const result = await forwardToOpenClaw(
      "Hello",
      "sender-123",
      "http://localhost:8000/hooks/test",
      "hook-token"
    );

    expect(result).toBe(
      "Xin lỗi, hệ thống đang bận, vui lòng thử lại sau."
    );
  });

  it("returns fallback message on any error", async () => {
    mockedAxios.post = vi.fn().mockRejectedValue(new Error("connection refused"));

    const result = await forwardToOpenClaw(
      "Hello",
      "sender-123",
      "http://localhost:8000/hooks/test",
      "hook-token"
    );

    expect(result).toBe(
      "Xin lỗi, hệ thống đang bận, vui lòng thử lại sau."
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/services/openclaw.test.ts`
Expected: FAIL — cannot find module `../../services/openclaw`

- [ ] **Step 3: Implement openclaw.ts**

Create `src/services/openclaw.ts`:

```typescript
import axios from "axios";

const FALLBACK_MESSAGE = "Xin lỗi, hệ thống đang bận, vui lòng thử lại sau.";

export async function forwardToOpenClaw(
  text: string,
  senderId: string,
  webhookUrl: string,
  hookToken: string
): Promise<string> {
  try {
    const response = await axios.post(
      webhookUrl,
      { text, senderId },
      {
        headers: { Authorization: `Bearer ${hookToken}` },
        timeout: 10000,
      }
    );
    return response.data?.response || FALLBACK_MESSAGE;
  } catch (error) {
    console.error("OpenClaw webhook error:", error);
    return FALLBACK_MESSAGE;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/services/openclaw.test.ts`
Expected: 3 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/openclaw.ts src/__tests__/services/openclaw.test.ts
git commit -m "feat: add openclaw webhook connector with fallback"
```

---

### Task 6: Webhook Routes

**Files:**
- Create: `src/routes/webhook.ts`
- Create: `src/__tests__/routes/webhook.test.ts`

- [ ] **Step 1: Install supertest for route testing**

```bash
npm install -D supertest @types/supertest
```

- [ ] **Step 2: Write failing tests for webhook routes**

Create `src/__tests__/routes/webhook.test.ts`:

```typescript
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
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/__tests__/routes/webhook.test.ts`
Expected: FAIL — cannot find module `../../routes/webhook`

- [ ] **Step 4: Implement webhook routes**

Create `src/routes/webhook.ts`:

```typescript
import { Router, Request, Response } from "express";
import { AppConfig, FacebookWebhookBody } from "../types";
import { verifySignature, sendMessage } from "../services/facebook";
import { forwardToOpenClaw } from "../services/openclaw";

export function createWebhookRouter(config: AppConfig): Router {
  const router = Router();

  router.get("/", (req: Request, res: Response) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === config.fbVerifyToken) {
      console.log("Webhook verified");
      res.status(200).send(challenge as string);
    } else {
      console.warn("Webhook verification failed");
      res.sendStatus(403);
    }
  });

  router.post("/", async (req: Request, res: Response) => {
    const signature = req.headers["x-hub-signature-256"] as string;
    const rawBody = (req as any).rawBody as string;

    if (!verifySignature(rawBody, signature, config.fbAppSecret)) {
      console.warn("Invalid signature");
      res.sendStatus(403);
      return;
    }

    const body: FacebookWebhookBody = req.body;

    if (body.object !== "page") {
      res.sendStatus(404);
      return;
    }

    res.status(200).send("EVENT_RECEIVED");

    for (const entry of body.entry) {
      for (const event of entry.messaging) {
        const senderId = event.sender.id;

        if (!event.message) continue;

        if (!event.message.text) {
          await sendMessage(
            senderId,
            "Hiện tại tôi chỉ hỗ trợ tin nhắn văn bản.",
            config.fbPageAccessToken
          );
          continue;
        }

        console.log(`Message from ${senderId} at ${new Date().toISOString()}`);

        const response = await forwardToOpenClaw(
          event.message.text,
          senderId,
          config.openclawWebhookUrl,
          config.openclawHookToken
        );

        await sendMessage(senderId, response, config.fbPageAccessToken);
      }
    }
  });

  return router;
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/__tests__/routes/webhook.test.ts`
Expected: 4 tests PASS

- [ ] **Step 6: Commit**

```bash
git add src/routes/webhook.ts src/__tests__/routes/webhook.test.ts
git commit -m "feat: add webhook routes with verification and message handling"
```

---

### Task 7: Server Entry Point

**Files:**
- Create: `src/index.ts`

- [ ] **Step 1: Implement server entry point**

Create `src/index.ts`:

```typescript
import express from "express";
import { loadConfig } from "./config";
import { createWebhookRouter } from "./routes/webhook";

const config = loadConfig();
const app = express();

app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf.toString();
    },
  })
);

app.use("/webhook", createWebhookRouter(config));

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.listen(config.port, () => {
  console.log(`Bridge server running on port ${config.port}`);
});
```

- [ ] **Step 2: Run all tests**

Run: `npx vitest run`
Expected: All tests PASS

- [ ] **Step 3: Build the project**

Run: `npm run build`
Expected: No TypeScript errors, `dist/` folder created

- [ ] **Step 4: Commit**

```bash
git add src/index.ts
git commit -m "feat: add server entry point with health check"
```

---

### Task 8: Final Verification

- [ ] **Step 1: Run full test suite**

Run: `npx vitest run`
Expected: All tests PASS (config: 3, facebook: 5, openclaw: 3, webhook: 4 = 15 tests)

- [ ] **Step 2: Build check**

Run: `npm run build`
Expected: Clean build, no errors

- [ ] **Step 3: Final commit (if any unstaged changes)**

```bash
git status
# If clean, skip. Otherwise:
git add -A
git commit -m "chore: final cleanup"
```
