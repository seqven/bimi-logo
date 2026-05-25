import { createContext, useContext, useEffect, useRef, useCallback } from 'react';
import { useLutronStore } from '../store/useLutronStore';

const WsContext = createContext(null);

const WS_URL = `ws://${window.location.host}/ws`;
const RECONNECT_MS = 3_000;

export function WsProvider({ children }) {
  const wsRef    = useRef(null);
  const timerRef = useRef(null);
  const { setWsStatus, setLutronStatus, setConfig, applyUpdate, applyState } = useLutronStore();

  const send = useCallback((msg) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const connectWs = useCallback(() => {
    setWsStatus('connecting');
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsStatus('connected');
      send({ type: 'GET_CONFIG' });
    };

    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      switch (msg.type) {
        case 'STATUS':
          setLutronStatus(msg.status, msg.detail ?? null);
          break;
        case 'CONFIG':
          setConfig({ rooms: msg.rooms, devices: msg.devices, connection: msg.connection });
          break;
        case 'STATE':
          applyState(msg.state);
          break;
        case 'UPDATE':
          applyUpdate(msg);
          break;
      }
    };

    ws.onclose = () => {
      setWsStatus('disconnected');
      wsRef.current = null;
      timerRef.current = setTimeout(connectWs, RECONNECT_MS);
    };

    ws.onerror = () => ws.close();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    connectWs();
    return () => {
      clearTimeout(timerRef.current);
      wsRef.current?.close();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <WsContext.Provider value={send}>{children}</WsContext.Provider>;
}

export function useWS() {
  return useContext(WsContext);
}
