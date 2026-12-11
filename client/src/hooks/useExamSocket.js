import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { TOKEN_STORAGE_KEY } from '../api/axios';
import { useAuth } from '../context/AuthContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

/**
 * Manage an authenticated Socket.io client instance bound to the component lifecycle.
 */
export function useExamSocket(enabled = true) {
  const { token: authToken } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [socketError, setSocketError] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;

    const token = authToken || sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) return undefined;

    const client = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
    });

    socketRef.current = client;
    setSocket(client);

    const onConnect = () => {
      setIsConnected(true);
      setSocketError(null);
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    const onConnectError = (err) => {
      setIsConnected(false);
      setSocketError(err.message || 'Mất kết nối máy chủ giám sát');
    };

    const onExamError = (payload) => {
      setSocketError(payload?.message || 'Lỗi kết nối phòng thi');
    };

    client.on('connect', onConnect);
    client.on('disconnect', onDisconnect);
    client.on('connect_error', onConnectError);
    client.on('exam:error', onExamError);

    return () => {
      client.off('connect', onConnect);
      client.off('disconnect', onDisconnect);
      client.off('connect_error', onConnectError);
      client.off('exam:error', onExamError);
      client.disconnect();
      socketRef.current = null;
      setSocket(null);
      setIsConnected(false);
    };
  }, [enabled, authToken]);

  return { socket, isConnected, socketError, setSocketError };
}
