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

  if (signature.length !== expectedSignature.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}
