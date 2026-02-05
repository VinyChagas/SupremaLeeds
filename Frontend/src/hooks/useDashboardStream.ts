import { useCallback, useEffect, useRef, useState } from 'react';
import { apiUrl } from '../api';
import type { DashboardStreamEventMap } from '../types/dashboard';

type StreamStatus = 'online' | 'offline';

type StreamHandlers = {
  onRunStarted?: (payload: DashboardStreamEventMap['run_started']) => void;
  onRunProgress?: (payload: DashboardStreamEventMap['run_progress']) => void;
  onRunFinished?: (payload: DashboardStreamEventMap['run_finished']) => void;
  onDashboardUpdated?: (payload: DashboardStreamEventMap['dashboard_updated']) => void;
};

const OFFLINE_THRESHOLD_MS = 10_000;
const RECONNECT_DELAY_MS = 2_000;

function safeParse<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function useDashboardStream(handlers: StreamHandlers) {
  const [status, setStatus] = useState<StreamStatus>('offline');
  const lastEventAtRef = useRef<number>(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const offlineTimerRef = useRef<number | null>(null);
  const sourceRef = useRef<EventSource | null>(null);

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (offlineTimerRef.current) {
      window.clearTimeout(offlineTimerRef.current);
      offlineTimerRef.current = null;
    }
  }, []);

  const scheduleOffline = useCallback(() => {
    if (offlineTimerRef.current) return;
    offlineTimerRef.current = window.setTimeout(() => {
      setStatus('offline');
    }, OFFLINE_THRESHOLD_MS);
  }, []);

  const connect = useCallback(() => {
    clearTimers();
    sourceRef.current?.close();

    const source = new EventSource(apiUrl('/api/dashboard/stream'));
    sourceRef.current = source;

    source.onopen = () => {
      lastEventAtRef.current = Date.now();
      setStatus('online');
    };

    const register = <T,>(
      eventName: keyof DashboardStreamEventMap,
      handler?: (payload: T) => void
    ) => {
      source.addEventListener(eventName, (event) => {
        lastEventAtRef.current = Date.now();
        const parsed = safeParse<T>((event as MessageEvent).data);
        if (parsed) handler?.(parsed);
      });
    };

    register<DashboardStreamEventMap['hello']>('hello');
    register<DashboardStreamEventMap['run_started']>('run_started', handlers.onRunStarted);
    register<DashboardStreamEventMap['run_progress']>('run_progress', handlers.onRunProgress);
    register<DashboardStreamEventMap['run_finished']>('run_finished', handlers.onRunFinished);
    register<DashboardStreamEventMap['dashboard_updated']>('dashboard_updated', handlers.onDashboardUpdated);

    source.onerror = () => {
      source.close();
      scheduleOffline();
      if (!reconnectTimerRef.current) {
        reconnectTimerRef.current = window.setTimeout(() => {
          connect();
        }, RECONNECT_DELAY_MS);
      }
    };
  }, [clearTimers, handlers.onDashboardUpdated, handlers.onRunFinished, handlers.onRunProgress, handlers.onRunStarted, scheduleOffline]);

  useEffect(() => {
    connect();
    return () => {
      clearTimers();
      sourceRef.current?.close();
    };
  }, [clearTimers, connect]);

  return {
    status,
    lastEventAt: lastEventAtRef.current
  };
}
