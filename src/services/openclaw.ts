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
