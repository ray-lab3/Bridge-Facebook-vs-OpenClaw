# Facebook Messenger - OpenClaw Bridge

## Tổng quan

Bridge server nhận tin nhắn từ Facebook Messenger qua webhook, chuyển tiếp đến OpenClaw qua HTTP webhook, rồi gửi response từ OpenClaw về cho khách hàng trên Messenger.

## Bối cảnh

- OpenClaw không hỗ trợ Facebook Messenger channel trực tiếp
- OpenClaw hỗ trợ HTTP webhook để nhận trigger từ bên ngoài
- Cần một server trung gian (Bridge) để kết nối hai hệ thống

## Kiến trúc

```
┌─────────────┐     Webhook POST      ┌──────────────────┐     HTTP POST      ┌───────────┐
│  Facebook    │ ──────────────────►   │  Bridge Server   │ ─────────────────► │ OpenClaw  │
│  Messenger   │                       │  (Express + TS)  │                    │ Webhook   │
│              │ ◄──────────────────   │  Port 3000       │ ◄───────────────── │           │
└─────────────┘   Graph API response   └──────────────────┘   Webhook response └───────────┘
```

### Luồng xử lý

1. Khách hàng gửi tin nhắn vào Facebook Page
2. Facebook gửi webhook event đến Bridge Server
3. Bridge chuyển nội dung tin nhắn vào OpenClaw qua webhook HTTP
4. OpenClaw xử lý (AI trả lời) và trả response về Bridge
5. Bridge dùng Facebook Graph API gửi response về cho khách hàng

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **Framework:** Express.js
- **HTTP Client:** axios
- **Config:** dotenv
- **Testing:** vitest

## Thành phần chi tiết

### Facebook Webhook Handler

- **`GET /webhook`** — Facebook verification (hub.verify_token, hub.challenge)
- **`POST /webhook`** — Nhận tin nhắn từ Facebook
- Xác thực chữ ký `X-Hub-Signature-256` bằng App Secret
- Parse `messaging` events, chỉ xử lý loại `message` (bỏ qua delivery, read receipt...)

### OpenClaw Connector

- Gửi tin nhắn đến OpenClaw webhook endpoint với Bearer token
- Nhận response từ OpenClaw (đồng bộ trong cùng HTTP response)
- Nếu OpenClaw timeout hoặc lỗi, gửi tin nhắn fallback cho khách

### Facebook Sender

- Dùng Graph API `POST /me/messages` với Page Access Token
- Gửi response từ OpenClaw về đúng sender (theo `sender.id`)
- Giai đoạn đầu hỗ trợ text message

## Cấu trúc thư mục

```
src/
├── index.ts              # Entry point, khởi tạo Express server
├── config.ts             # Load env vars, validate config
├── routes/
│   └── webhook.ts        # Facebook webhook routes (GET + POST)
├── services/
│   ├── facebook.ts       # Verify signature + gửi message qua Graph API
│   └── openclaw.ts       # Gọi OpenClaw webhook
└── types/
    └── index.ts          # TypeScript interfaces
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

## Xử lý lỗi

- **Facebook signature không hợp lệ** — trả 403, log warning
- **OpenClaw không phản hồi** (timeout 10s) — gửi tin nhắn fallback: "Xin lỗi, hệ thống đang bận, vui lòng thử lại sau."
- **Facebook Graph API lỗi** — log error, retry 1 lần sau 2s
- **Tin nhắn không phải text** (sticker, image, audio...) — trả lời "Hiện tại tôi chỉ hỗ trợ tin nhắn văn bản."

## Logging

- Dùng `console.log` (giai đoạn đầu)
- Log sender ID + timestamp cho mỗi tin nhắn (không log nội dung nhạy cảm)

## Testing

- **Unit tests** (vitest): Test verify signature, parse message, format response
- **Integration test**: Mock Facebook webhook → Bridge → OpenClaw → Facebook response
- File test trong `src/__tests__/`

## Phạm vi MVP

### Có trong MVP:
- Nhận và trả lời tin nhắn text
- Xác thực webhook signature
- Xử lý lỗi cơ bản

### Mở rộng sau:
- Hỗ trợ hình ảnh, button, template message
- Queue/retry nâng cao
- Dashboard monitoring
- Multi-page support
