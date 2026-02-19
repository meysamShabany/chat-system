import { useEffect, useRef, useState, useCallback } from 'react';
import type { Message, WSMessage, TypingStatus, UserStatus } from '@/types';

const WS_URL = import.meta.env.VITE_WS_URL || 'wss://chat.plnd.ir/ws';

export const useWebSocket = (token: string | null) => {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout | undefined>(undefined);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<TypingStatus[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<Map<number, UserStatus>>(new Map());

  const connect = useCallback(() => {
    if (!token) return;

    try {
      const wsUrl = `${WS_URL}?token=${token}`;
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log('✅ WebSocket Connected');
        setIsConnected(true);
      };

      ws.current.onmessage = (event) => {
        try {
          const data: WSMessage = JSON.parse(event.data);

          switch (data.type) {
            case 'new_message':
              setMessages((prev) => [...prev, data.data as Message]);
              break;

            case 'user_status':
              const statusData = data.data as UserStatus;
              setOnlineUsers((prev) => {
                const newMap = new Map(prev);
                newMap.set(statusData.user_id, statusData);
                return newMap;
              });
              break;

            case 'typing':
              const typingData = data.data as TypingStatus;
              setTypingUsers((prev) => {
                if (typingData.is_typing) {
                  return [...prev.filter((u) => u.user_id !== typingData.user_id), typingData];
                } else {
                  return prev.filter((u) => u.user_id !== typingData.user_id);
                }
              });
              break;
          }
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      ws.current.onerror = (error) => {
        console.error('❌ WebSocket Error:', error);
      };

      ws.current.onclose = () => {
        console.log('🔌 WebSocket Disconnected');
        setIsConnected(false);
        
        // Auto reconnect after 3 seconds
        reconnectTimeout.current = setTimeout(() => {
          console.log('🔄 Reconnecting...');
          connect();
        }, 3000);
      };
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
    }
  }, [token]);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [connect]);

  const sendMessage = useCallback((content: string) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          type: 'message',
          content,
        })
      );
    }
  }, []);

  const sendTypingStatus = useCallback((isTyping: boolean) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          type: 'typing',
          is_typing: isTyping,
        })
      );
    }
  }, []);

  return {
    isConnected,
    messages,
    typingUsers,
    onlineUsers,
    sendMessage,
    sendTypingStatus,
    setMessages,
  };
};