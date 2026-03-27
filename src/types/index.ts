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
