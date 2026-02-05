import type { Response } from 'express';

type SseClient = Response;

class SseHub {
  private clients = new Set<SseClient>();
  private heartbeatTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.startHeartbeat();
  }

  addClient(res: Response) {
    this.clients.add(res);
    this.send(res, 'hello', { at: new Date().toISOString() });
  }

  removeClient(res: Response) {
    this.clients.delete(res);
  }

  publish(eventName: string, payload: unknown) {
    const message = this.formatMessage(eventName, payload);
    for (const client of this.clients) {
      if (client.writableEnded) {
        this.clients.delete(client);
        continue;
      }
      try {
        client.write(message);
      } catch {
        this.clients.delete(client);
      }
    }
  }

  private startHeartbeat() {
    if (this.heartbeatTimer) return;
    this.heartbeatTimer = setInterval(() => {
      const comment = `: heartbeat ${Date.now()}\n\n`;
      for (const client of this.clients) {
        if (client.writableEnded) {
          this.clients.delete(client);
          continue;
        }
        try {
          client.write(comment);
        } catch {
          this.clients.delete(client);
        }
      }
    }, 20_000);
  }

  private formatMessage(eventName: string, payload: unknown) {
    return `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  }

  private send(res: Response, eventName: string, payload: unknown) {
    if (res.writableEnded) return;
    res.write(this.formatMessage(eventName, payload));
  }
}

const sseHub = new SseHub();

export default sseHub;
