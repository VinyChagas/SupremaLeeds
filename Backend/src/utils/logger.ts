type LogLevel = 'info' | 'warn' | 'error';

function log(level: LogLevel, message: string, data?: Record<string, unknown>) {
  const payload = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...data
  };
  const line = JSON.stringify(payload);
  if (level === 'error') {
    console.error(line);
    return;
  }
  console.log(line);
}

export function logInfo(message: string, data?: Record<string, unknown>) {
  log('info', message, data);
}

export function logWarn(message: string, data?: Record<string, unknown>) {
  log('warn', message, data);
}

export function logError(message: string, data?: Record<string, unknown>) {
  log('error', message, data);
}
