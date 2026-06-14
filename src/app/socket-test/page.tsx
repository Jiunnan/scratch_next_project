"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

const SOCKET_SERVER = "https://socket.hivebee.com.tw/widget";
const DEFAULT_WIDGET_URL =
  "https://www.hivebee.com.tw/widget/card/06B4C5A2-F127-4BCB-8207-5E7EC34360A6";

type ConnectionStatus = "idle" | "connecting" | "connected" | "failed";

interface SocketEventLog {
  id: string;
  event: string;
  data: unknown;
  receivedAt: string;
}

function parseTokenFromUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const segments = parsed.pathname.split("/").filter(Boolean);
    const token = segments[segments.length - 1];
    return token || null;
  } catch {
    const segments = trimmed.split("/").filter(Boolean);
    const token = segments[segments.length - 1];
    return token || null;
  }
}

function formatLogEntry(log: SocketEventLog): string {
  return JSON.stringify(
    { event: log.event, data: log.data },
    null,
    2
  );
}

const STATUS_LABEL: Record<ConnectionStatus, string> = {
  idle: "未連線",
  connecting: "連線中",
  connected: "已連線",
  failed: "連線失敗",
};

const STATUS_COLOR: Record<ConnectionStatus, string> = {
  idle: "text-[#9a2f67]",
  connecting: "text-amber-600",
  connected: "text-emerald-600",
  failed: "text-red-600",
};

export default function SocketTestPage() {
  const [widgetUrl, setWidgetUrl] = useState(DEFAULT_WIDGET_URL);
  const [parsedToken, setParsedToken] = useState<string | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [eventLogs, setEventLogs] = useState<SocketEventLog[]>([]);
  const socketRef = useRef<Socket | null>(null);

  const addEventLog = useCallback((event: string, data: unknown) => {
    const entry: SocketEventLog = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      event,
      data,
      receivedAt: new Date().toLocaleTimeString("zh-TW", { hour12: false }),
    };
    setEventLogs((prev) => [entry, ...prev]);
  }, []);

  const disconnectSocket = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      disconnectSocket();
    };
  }, [disconnectSocket]);

  const handleParseToken = () => {
    const token = parseTokenFromUrl(widgetUrl);
    if (!token) {
      setParsedToken(null);
      setStatusMessage("無法從 URL 解析 Token，請確認格式是否正確。");
      return;
    }
    setParsedToken(token);
    setStatusMessage(`已解析 Token：${token}`);
  };

  const handleConnect = () => {
    const token = parsedToken ?? parseTokenFromUrl(widgetUrl);
    if (!token) {
      setStatus("failed");
      setStatusMessage("請先輸入 Widget URL 並解析 Token。");
      return;
    }

    if (!parsedToken) {
      setParsedToken(token);
    }

    disconnectSocket();
    setStatus("connecting");
    setStatusMessage("正在連線至 Socket Server…");

    const socket = io(SOCKET_SERVER, {
      auth: { token },
      transports: ["websocket"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setStatus("connected");
      setStatusMessage(`連線成功（Socket ID: ${socket.id ?? "—"}）`);
      addEventLog("connect", { socketId: socket.id });
    });

    socket.on("disconnect", (reason) => {
      setStatus("idle");
      setStatusMessage(`連線已中斷：${reason}`);
      addEventLog("disconnect", { reason });
    });

    socket.on("connect_error", (error) => {
      setStatus("failed");
      setStatusMessage(`連線失敗：${error.message}`);
      addEventLog("connect_error", { message: error.message });
    });

    socket.onAny((event, ...args) => {
      if (event === "connect" || event === "disconnect" || event === "connect_error") {
        return;
      }
      const data = args.length === 1 ? args[0] : args;
      addEventLog(event, data);
    });
  };

  const handleDisconnect = () => {
    disconnectSocket();
    setStatus("idle");
    setStatusMessage("已手動中斷連線。");
  };

  const handleClearLogs = () => {
    setEventLogs([]);
  };

  const isConnecting = status === "connecting";
  const isConnected = status === "connected";

  return (
    <div className="flex min-h-[100dvh] flex-col gap-4 px-4 pb-24 pt-6">
      <h1 className="sakura-title text-center text-xl font-bold">Socket 連線測試</h1>

      <section className="sakura-card mx-auto w-full max-w-2xl space-y-4 p-4">
        <div>
          <label htmlFor="widget-url" className="sakura-text mb-1 block text-xs font-semibold">
            Widget URL
          </label>
          <input
            id="widget-url"
            type="url"
            value={widgetUrl}
            onChange={(e) => setWidgetUrl(e.target.value)}
            placeholder="https://www.hivebee.com.tw/widget/card/{token}"
            className="sakura-input w-full px-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleParseToken}
            className="sakura-soft px-4 py-2 text-sm font-medium text-[#9a2f67]"
          >
            解析 Token
          </button>
          <button
            type="button"
            onClick={handleConnect}
            disabled={isConnecting || isConnected}
            className="sakura-btn px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            連線
          </button>
          <button
            type="button"
            onClick={handleDisconnect}
            disabled={!isConnected && !isConnecting}
            className="sakura-soft px-4 py-2 text-sm font-medium text-[#9a2f67] disabled:cursor-not-allowed disabled:opacity-50"
          >
            中斷連線
          </button>
        </div>

        {parsedToken && (
          <p className="sakura-text text-xs">
            目前 Token：
            <code className="ml-1 rounded bg-[#ffe9f4] px-1.5 py-0.5 font-mono text-[0.85em]">
              {parsedToken}
            </code>
          </p>
        )}

        <div className="sakura-soft px-3 py-2">
          <p className="sakura-text text-xs font-semibold">連線狀態</p>
          <p className={`text-sm font-bold ${STATUS_COLOR[status]}`}>
            {STATUS_LABEL[status]}
          </p>
          {statusMessage && (
            <p className="mt-1 text-xs text-[#7a4a62]">{statusMessage}</p>
          )}
          <p className="mt-1 font-mono text-[0.7rem] text-[#9a2f67]/70">
            Server: {SOCKET_SERVER}
          </p>
        </div>
      </section>

      <section className="sakura-card mx-auto w-full max-w-2xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="sakura-text text-sm font-semibold">Socket 事件紀錄</h2>
          <button
            type="button"
            onClick={handleClearLogs}
            disabled={eventLogs.length === 0}
            className="sakura-soft px-3 py-1 text-xs font-medium text-[#9a2f67] disabled:cursor-not-allowed disabled:opacity-50"
          >
            清除紀錄
          </button>
        </div>

        {eventLogs.length === 0 ? (
          <p className="sakura-text text-center text-sm">尚無事件，連線後收到的封包會顯示於此。</p>
        ) : (
          <ul className="scrollbar-transparent max-h-[50dvh] space-y-3 overflow-y-auto pr-1">
            {eventLogs.map((log) => (
              <li
                key={log.id}
                className="sakura-soft overflow-hidden"
              >
                <div className="flex items-center justify-between border-b border-[#ffd2e8] px-3 py-1.5">
                  <span className="font-mono text-xs font-semibold text-[#9a2f67]">
                    {log.event}
                  </span>
                  <span className="text-[0.7rem] text-[#b34f82]/80">{log.receivedAt}</span>
                </div>
                <pre className="overflow-x-auto px-3 py-2 font-mono text-[0.75rem] leading-relaxed text-[#5d4312]">
                  {formatLogEntry(log)}
                </pre>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
