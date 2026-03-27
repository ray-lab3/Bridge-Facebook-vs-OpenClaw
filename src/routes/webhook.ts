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
