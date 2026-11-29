import { io, type Socket } from "socket.io-client";
import { getAccessToken, subscribeToSessionChanges } from "../auth/session";

const WS_BASE_URL = (
  process.env.NEXT_PUBLIC_WS_URL || "http://localhost:5000"
).replace(/\/$/, "");

let notificationsSocket: Socket | null = null;
let currentSocketToken: string | null = null;
let sessionSubscriptionBound = false;

function bindSocketSessionSync(): void {
  if (sessionSubscriptionBound || typeof window === "undefined") return;
  sessionSubscriptionBound = true;

  subscribeToSessionChanges((nextToken) => {
    if (!nextToken) {
      disconnectNotificationsSocket();
      return;
    }

    currentSocketToken = nextToken;
    if (notificationsSocket) {
      notificationsSocket.auth = { token: nextToken };
    }
  });
}

export function connectNotificationsSocket(token?: string | null): Socket | null {
  if (typeof window === "undefined") return null;
  bindSocketSessionSync();

  const resolvedToken = token ?? getAccessToken();
  if (!resolvedToken) {
    disconnectNotificationsSocket();
    return null;
  }

  if (notificationsSocket && currentSocketToken === resolvedToken) {
    return notificationsSocket;
  }

  if (notificationsSocket && notificationsSocket.connected) {
    currentSocketToken = resolvedToken;
    notificationsSocket.auth = { token: resolvedToken };
    return notificationsSocket;
  }

  disconnectNotificationsSocket();

  currentSocketToken = resolvedToken;
  notificationsSocket = io(`${WS_BASE_URL}/notifications`, {
    auth: (cb) => {
      cb({ token: getAccessToken() ?? resolvedToken });
    },
    transports: ["websocket", "polling"],
    reconnectionAttempts: 5,
  });

  return notificationsSocket;
}

export function getNotificationsSocket(): Socket | null {
  return notificationsSocket;
}

export function disconnectNotificationsSocket(): void {
  if (notificationsSocket) {
    notificationsSocket.disconnect();
    notificationsSocket = null;
  }
  currentSocketToken = null;
}
