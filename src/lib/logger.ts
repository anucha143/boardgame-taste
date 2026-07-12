type LogLevel = "info" | "warn" | "error";

interface LogContext {
  requestId?: string;
  route?: string;
  code?: string;
  durationMs?: number;
  [key: string]: string | number | boolean | undefined;
}

function write(level: LogLevel, message: string, context: LogContext = {}) {
  const payload = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    message,
    ...context,
  });
  if (level === "error") console.error(payload);
  else if (level === "warn") console.warn(payload);
  else console.info(payload);
}

export const logger = {
  info: (message: string, context?: LogContext) => write("info", message, context),
  warn: (message: string, context?: LogContext) => write("warn", message, context),
  error: (message: string, context?: LogContext) => write("error", message, context),
};
