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
