import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { accessToken } = useAuth();
  const wsRef = useRef(null);
  const [connected, setConnected] = useState(false);
  // listeners[messageType] = [callback, ...]
  const listenersRef = useRef({});

  useEffect(() => {
    if (!accessToken) return;

    const ws = new WebSocket(`ws://localhost:5000`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      // Authenticate as soon as connection is open
      ws.send(JSON.stringify({ type: 'authenticate', token: accessToken }));
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      const handlers = listenersRef.current[msg.type] || [];
      handlers.forEach((fn) => fn(msg));
    };

    ws.onclose = () => setConnected(false);
    ws.onerror = (err) => console.error('WS error:', err);

    return () => ws.close();
  }, [accessToken]);

  // Send a message through the WebSocket
  const send = (data) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  };

  // Subscribe to a message type. Returns an unsubscribe function.
  const on = (type, callback) => {
    if (!listenersRef.current[type]) listenersRef.current[type] = [];
    listenersRef.current[type].push(callback);
    return () => {
      listenersRef.current[type] = listenersRef.current[type].filter((fn) => fn !== callback);
    };
  };

  return (
    <SocketContext.Provider value={{ send, on, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
