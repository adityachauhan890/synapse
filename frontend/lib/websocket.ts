import { WSMessage } from "@/lib/types";

const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function createResearchSession(query: string): Promise<string> {
  const res = await fetch(`${API_BASE}/api/research`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error("Failed to create research session");
  const { sessionId } = await res.json();
  return sessionId;
}

export async function fetchSessions(): Promise<unknown[]> {
  try {
    const res = await fetch(`${API_BASE}/api/sessions`);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function fetchSession(id: string): Promise<unknown | null> {
  try {
    const res = await fetch(`${API_BASE}/api/sessions/${id}`);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export function connectWebSocket(
  sessionId: string,
  onMessage: (msg: WSMessage) => void,
  onClose?: () => void
): WebSocket {
  const ws = new WebSocket(`${WS_BASE}/ws/${sessionId}`);
  ws.onmessage = (e) => {
    try {
      const msg = JSON.parse(e.data) as WSMessage;
      onMessage(msg);
    } catch {
      // Ignore parse errors
    }
  };
  ws.onclose = () => onClose?.();
  return ws;
}
