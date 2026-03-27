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
