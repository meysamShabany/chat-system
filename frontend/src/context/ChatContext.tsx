import React, { createContext, useContext, useEffect, useState } from 'react';
import { useWebSocket } from '@/hooks/useWebSocket';
import { messagesAPI, usersAPI } from '@/services/api';
import { useAuthContext } from './AuthContext';
import type { Message, User, TypingStatus, UserStatus } from '@/types';
import toast from 'react-hot-toast';

interface ChatContextType {
  messages: Message[];
  users: User[];
  isConnected: boolean;
  typingUsers: TypingStatus[];
  onlineUsers: Map<number, UserStatus>;
  loading: boolean;
  sendMessage: (content: string) => void;
  sendTypingStatus: (isTyping: boolean) => void;
  refreshMessages: () => Promise<void>;
  addMessage: (message: Message) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuthContext();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const {
    isConnected,
    messages,
    typingUsers,
    onlineUsers,
    sendMessage,
    sendTypingStatus,
    setMessages,
  } = useWebSocket(token);

  useEffect(() => {
    if (token) {
      fetchInitialData();
    }
  }, [token]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [messagesData, usersData] = await Promise.all([
        messagesAPI.getMessages(),
        usersAPI.getAllUsers(),
      ]);
      setMessages(messagesData);
      setUsers(usersData);
    } catch (error) {
      console.error('Failed to fetch initial data:', error);
      toast.error('خطا در بارگذاری اطلاعات');
    } finally {
      setLoading(false);
    }
  };

  const refreshMessages = async () => {
    try {
      const messagesData = await messagesAPI.getMessages();
      setMessages(messagesData);
    } catch (error) {
      console.error('Failed to refresh messages:', error);
    }
  };

  const addMessage = (message: Message) => {
    setMessages((prev) => [...prev, message]);
  };

  return (
    <ChatContext.Provider
      value={{
        messages,
        users,
        isConnected,
        typingUsers,
        onlineUsers,
        loading,
        sendMessage,
        sendTypingStatus,
        refreshMessages,
        addMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChatContext = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChatContext must be used within ChatProvider');
  }
  return context;
};