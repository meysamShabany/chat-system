import { useEffect, useRef, useState, useCallback } from 'react';
import type { Message, WSMessage, TypingStatus, UserStatus, CallSignalData, Group } from '@/types';

const WS_URL = import.meta.env.VITE_WS_URL || 'wss://chat.plnd.ir/ws';

export const useWebSocket = (token: string | null) => {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout | undefined>(undefined);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [groupMessages, setGroupMessages] = useState<Record<number, Message[]>>({});
  const [typingUsers, setTypingUsers] = useState<TypingStatus[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<Map<number, UserStatus>>(new Map());
  const [myGroups, setMyGroups] = useState<Group[]>([]);

  const connect = useCallback(() => {
    if (!token) return;

    try {
      const wsUrl = `${WS_URL}?token=${token}`;
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log('✅ WebSocket Connected');
        setIsConnected(true);
        
        // بعد از اتصال، درخواست join_groups بده
        setTimeout(() => {
          if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({ type: 'join_groups' }));
          }
        }, 500);
      };

      ws.current.onmessage = (event) => {
        try {
          const data: WSMessage = JSON.parse(event.data);

          switch (data.type) {
            case 'new_message':
              // پیام خصوصی جدید
              setMessages((prev) => [...prev, data.data as Message]);
              break;

            case 'new_group_message':
              // پیام گروهی جدید
              const groupMsg = data.data as Message;
              if (groupMsg.group_id) {
                setGroupMessages((prev) => ({
                  ...prev,
                  [groupMsg.group_id!]: [...(prev[groupMsg.group_id!] || []), groupMsg]
                }));
              }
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

            case 'call_signal':
              // سیگنال WebRTC برای تماس
              const signalData = data.data as CallSignalData;
              // اینجا می‌توانید یک event منتشر کنید یا callback صدا بزنید
              window.dispatchEvent(new CustomEvent('call_signal', { detail: signalData }));
              break;

            case 'read_receipt':
              // تأیید خوانده شدن پیام
              console.log('Read receipt:', data.data);
              break;

            case 'groups_joined':
              // لیست گروه‌هایی که به آنها متصل شده‌ایم
              console.log('Joined groups:', data.data);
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

  const sendMessage = useCallback((content: string, receiver_id?: number, group_id?: number) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          type: 'message',
          content,
          receiver_id,
          group_id,
          message_type: 'text',
        })
      );
    }
  }, []);

  const sendTypingStatus = useCallback((isTyping: boolean, receiver_id?: number, group_id?: number) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          type: 'typing',
          is_typing: isTyping,
          receiver_id,
          group_id,
        })
      );
    }
  }, []);

  const sendCallSignal = useCallback((target_id: number, group_id: number | undefined, call_id: number, signal: any) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          type: 'call_signal',
          target_id,
          group_id,
          call_id,
          signal,
        })
      );
    }
  }, []);

  const sendReadReceipt = useCallback((message_id: number, receiver_id?: number, group_id?: number) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          type: 'read_receipt',
          message_id,
          receiver_id,
          group_id,
        })
      );
    }
  }, []);

  const setGroupMessagesForGroup = useCallback((groupId: number, msgs: Message[]) => {
    setGroupMessages((prev) => ({
      ...prev,
      [groupId]: msgs,
    }));
  }, []);

  return {
    isConnected,
    messages,
    groupMessages,
    typingUsers,
    onlineUsers,
    myGroups,
    setMyGroups,
    sendMessage,
    sendTypingStatus,
    sendCallSignal,
    sendReadReceipt,
    setMessages,
    setGroupMessages: setGroupMessagesForGroup,
  };
};