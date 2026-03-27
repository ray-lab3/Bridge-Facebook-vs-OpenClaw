# Bridge-Facebook-vs-OpenClaw

Bridge server kết nối Facebook Messenger với OpenClaw, cho phép tự động trả lời tin nhắn khách hàng trên Facebook Page thông qua OpenClaw AI.

## Cách hoạt động

1. Khách hàng gửi tin nhắn vào Facebook Page
2. Facebook gửi webhook event đến Bridge Server
3. Bridge chuyển tin nhắn đến OpenClaw qua HTTP webhook
4. OpenClaw xử lý và trả response
5. Bridge gửi response về cho khách hàng qua Facebook Graph API

## Tech Stack

- Node.js + TypeScript
- Express.js
- axios
- vitest

## Cài đặt

```bash
npm install
cp .env.example .env
# Điền các biến môi trường trong .env
```

## Environment Variables

| Variable | Mô tả |
|---|---|
| `FB_VERIFY_TOKEN` | Token tự đặt để Facebook verify webhook |
| `FB_PAGE_ACCESS_TOKEN` | Page Access Token từ Facebook App |
| `FB_APP_SECRET` | App Secret để verify signature |
| `OPENCLAW_WEBHOOK_URL` | URL webhook của OpenClaw |
| `OPENCLAW_HOOK_TOKEN` | Bearer token của OpenClaw webhook |
| `PORT` | Port server (mặc định 3000) |

## Chạy

```bash
npm run dev    # Development
npm run build  # Build
npm start      # Production
```

## Test

```bash
npm test
```
