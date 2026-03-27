import { useState } from "react";
import { useAuth } from "./use-auth";
import type { InterviewMessage } from "@/lib/types";

export function useChatStream(interviewId: number) {
  const { token } = useAuth();
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState("");

  const sendMessage = async (content: string, onComplete: (msg: InterviewMessage) => void) => {
    setIsStreaming(true);
    setStreamedText("");

    try {
      const res = await fetch(`/api/interviews/${interviewId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ content })
      });

      if (!res.ok) throw new Error("Failed to send message");
      
      const reader = res.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let partial = "";
      let fullResponse = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        partial += decoder.decode(value, { stream: true });
        const lines = partial.split("\n\n");
        partial = lines.pop() || ""; 

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6);
            if (dataStr.trim() === "[DONE]") continue;

            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.done) {
                // Done event
                break;
              }
              if (parsed.content) {
                fullResponse += parsed.content;
                setStreamedText(fullResponse);
              }
            } catch (e) {
              console.error("Failed to parse SSE chunk", e);
            }
          }
        }
      }

      // Add delay to let UI settle
      setTimeout(() => {
        onComplete({
          id: Date.now(), 
          interviewId,
          role: "assistant",
          content: fullResponse,
          createdAt: new Date().toISOString()
        });
        setIsStreaming(false);
        setStreamedText("");
      }, 100);

    } catch (err) {
      console.error(err);
      setIsStreaming(false);
    }
  };

  return { sendMessage, isStreaming, streamedText };
}
