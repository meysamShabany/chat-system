import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useWebSocket } from '@/hooks/useWebSocket';
import { messagesAPI, usersAPI, groupsAPI } from '@/services/api';
import { useAuthContext } from './AuthContext';
import type { 
  Message, User, TypingStatus, UserStatus, Group, 
  GroupMember, Call, GroupCall 
} from '@/types';
import toast from 'react-hot-toast';

interface ChatContextType {
  // States
  messages: Message[];
  groupMessages: Record<number, Message[]>;
  users: User[];
  groups: Group[];
  isConnected: boolean;
  typingUsers: TypingStatus[];
  onlineUsers: Map<number, UserStatus>;
  loading: boolean;
  currentChat: {
    type: 'private' | 'group';
    id: number;
    user?: User;
    group?: Group;
  } | null;

  // Actions
  sendMessage: (content: string, receiver_id?: number, group_id?: number) => void;
  sendTypingStatus: (isTyping: boolean, receiver_id?: number, group_id?: number) => void;
  refreshMessages: (userId?: number, groupId?: number) => Promise<void>;
  refreshGroups: () => Promise<void>;
  refreshUsers: () => Promise<void>;
  setCurrentChat: (chat: { type: 'private' | 'group'; id: number } | null) => void;
  addMessage: (message: Message) => void;
  addGroupMessage: (groupId: number, message: Message) => void;
  loadMoreMessages: (userId?: number, groupId?: number, skip?: number) => Promise<Message[]>;
  
  // Group actions
  createGroup: (name: string, description?: string) => Promise<Group | null>;
  updateGroup: (groupId: number, data: any) => Promise<Group | null>;
  deleteGroup: (groupId: number) => Promise<boolean>;
  addMember: (groupId: number, userId: number, role?: string) => Promise<boolean>;
  removeMember: (groupId: number, userId: number) => Promise<boolean>;
  getGroupMembers: (groupId: number) => Promise<GroupMember[]>;
  leaveGroup: (groupId: number) => Promise<boolean>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user: currentUser } = useAuthContext();
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentChat, setCurrentChat] = useState<ChatContextType['currentChat']>(null);

  const {
    isConnected,
    messages,
    groupMessages,
    typingUsers,
    onlineUsers,
    sendMessage: wsSendMessage,
    sendTypingStatus: wsSendTypingStatus,
    setMessages,
    setGroupMessages,
  } = useWebSocket(token);

  useEffect(() => {
    if (token) {
      fetchInitialData();
    }
  }, [token]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [usersData, groupsData] = await Promise.all([
        usersAPI.getAllUsers(),
        groupsAPI.getMyGroups(),
      ]);
      setUsers(usersData);
      setGroups(groupsData);
    } catch (error) {
      console.error('Failed to fetch initial data:', error);
      toast.error('خطا در بارگذاری اطلاعات');
    } finally {
      setLoading(false);
    }
  };

  const refreshMessages = async (userId?: number, groupId?: number) => {
    try {
      if (userId) {
        const messagesData = await messagesAPI.getPrivateMessages(userId);
        setMessages(messagesData);
      } else if (groupId) {
        const messagesData = await messagesAPI.getGroupMessages(groupId);
        setGroupMessages(groupId, messagesData);
      }
    } catch (error) {
      console.error('Failed to refresh messages:', error);
      toast.error('خطا در بارگذاری پیام‌ها');
    }
  };

  const refreshGroups = async () => {
    try {
      const groupsData = await groupsAPI.getMyGroups();
      setGroups(groupsData);
    } catch (error) {
      console.error('Failed to refresh groups:', error);
    }
  };

  const refreshUsers = async () => {
    try {
      const usersData = await usersAPI.getAllUsers();
      setUsers(usersData);
    } catch (error) {
      console.error('Failed to refresh users:', error);
    }
  };

  const loadMoreMessages = async (userId?: number, groupId?: number, skip = 0): Promise<Message[]> => {
    try {
      if (userId) {
        return await messagesAPI.getPrivateMessages(userId, skip, 50);
      } else if (groupId) {
        return await messagesAPI.getGroupMessages(groupId, skip, 50);
      }
      return [];
    } catch (error) {
      console.error('Failed to load more messages:', error);
      return [];
    }
  };

  const sendMessage = (content: string, receiver_id?: number, group_id?: number) => {
    if (!receiver_id && !group_id) {
      if (currentChat?.type === 'private' && currentChat.id) {
        receiver_id = currentChat.id;
      } else if (currentChat?.type === 'group' && currentChat.id) {
        group_id = currentChat.id;
      } else {
        toast.error('لطفاً یک مخاطب یا گروه انتخاب کنید');
        return;
      }
    }
    wsSendMessage(content, receiver_id, group_id);
  };

  const sendTypingStatus = (isTyping: boolean, receiver_id?: number, group_id?: number) => {
    if (!receiver_id && !group_id) {
      if (currentChat?.type === 'private' && currentChat.id) {
        receiver_id = currentChat.id;
      } else if (currentChat?.type === 'group' && currentChat.id) {
        group_id = currentChat.id;
      } else {
        return;
      }
    }
    wsSendTypingStatus(isTyping, receiver_id, group_id);
  };

  const addMessage = (message: Message) => {
    setMessages((prev) => [...prev, message]);
  };

  const addGroupMessage = (groupId: number, message: Message) => {
    setGroupMessages(groupId, [...(groupMessages[groupId] || []), message]);
  };

  // Group actions
  const createGroup = async (name: string, description?: string): Promise<Group | null> => {
    try {
      const newGroup = await groupsAPI.createGroup({ name, description });
      setGroups((prev) => [...prev, newGroup]);
      toast.success('گروه با موفقیت ایجاد شد');
      return newGroup;
    } catch (error: any) {
      console.error('Failed to create group:', error);
      toast.error(error.response?.data?.detail || 'خطا در ایجاد گروه');
      return null;
    }
  };

  const updateGroup = async (groupId: number, data: any): Promise<Group | null> => {
    try {
      const updatedGroup = await groupsAPI.updateGroup(groupId, data);
      setGroups((prev) => prev.map((g) => g.id === groupId ? updatedGroup : g));
      toast.success('اطلاعات گروه به‌روزرسانی شد');
      return updatedGroup;
    } catch (error: any) {
      console.error('Failed to update group:', error);
      toast.error(error.response?.data?.detail || 'خطا در به‌روزرسانی گروه');
      return null;
    }
  };

  const deleteGroup = async (groupId: number): Promise<boolean> => {
    try {
      await groupsAPI.deleteGroup(groupId);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      if (currentChat?.type === 'group' && currentChat.id === groupId) {
        setCurrentChat(null);
      }
      toast.success('گروه با موفقیت حذف شد');
      return true;
    } catch (error: any) {
      console.error('Failed to delete group:', error);
      toast.error(error.response?.data?.detail || 'خطا در حذف گروه');
      return false;
    }
  };

  const addMember = async (groupId: number, userId: number, role: string = 'member'): Promise<boolean> => {
    try {
      await groupsAPI.addMember(groupId, { user_id: userId, role: role as any });
      toast.success('عضو با موفقیت اضافه شد');
      return true;
    } catch (error: any) {
      console.error('Failed to add member:', error);
      toast.error(error.response?.data?.detail || 'خطا در افزودن عضو');
      return false;
    }
  };

  const removeMember = async (groupId: number, userId: number): Promise<boolean> => {
    try {
      await groupsAPI.removeMember(groupId, userId);
      if (userId === currentUser?.id) {
        // خود کاربر از گروه خارج شده
        setGroups((prev) => prev.filter((g) => g.id !== groupId));
        if (currentChat?.type === 'group' && currentChat.id === groupId) {
          setCurrentChat(null);
        }
        toast.success('از گروه خارج شدید');
      } else {
        toast.success('عضو با موفقیت حذف شد');
      }
      return true;
    } catch (error: any) {
      console.error('Failed to remove member:', error);
      toast.error(error.response?.data?.detail || 'خطا در حذف عضو');
      return false;
    }
  };

  const getGroupMembers = async (groupId: number): Promise<GroupMember[]> => {
    try {
      return await groupsAPI.getMembers(groupId);
    } catch (error) {
      console.error('Failed to get group members:', error);
      return [];
    }
  };

  const leaveGroup = async (groupId: number): Promise<boolean> => {
    if (!currentUser) return false;
    return removeMember(groupId, currentUser.id);
  };

  const handleSetCurrentChat = (chat: { type: 'private' | 'group'; id: number } | null) => {
    if (!chat) {
      setCurrentChat(null);
      return;
    }

    if (chat.type === 'private') {
      const user = users.find((u) => u.id === chat.id);
      setCurrentChat({ ...chat, user });
      refreshMessages(chat.id);
    } else {
      const group = groups.find((g) => g.id === chat.id);
      setCurrentChat({ ...chat, group });
      refreshMessages(undefined, chat.id);
    }
  };

  return (
    <ChatContext.Provider
      value={{
        messages,
        groupMessages,
        users,
        groups,
        isConnected,
        typingUsers,
        onlineUsers,
        loading,
        currentChat,
        sendMessage,
        sendTypingStatus,
        refreshMessages,
        refreshGroups,
        refreshUsers,
        setCurrentChat: handleSetCurrentChat,
        addMessage,
        addGroupMessage,
        loadMoreMessages,
        createGroup,
        updateGroup,
        deleteGroup,
        addMember,
        removeMember,
        getGroupMembers,
        leaveGroup,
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