import axios from 'axios';
import type { 
  LoginRequest, LoginResponse, User, Message, MessageCreate,
  Group, GroupCreate, GroupUpdate, AddGroupMember, GroupMember,
  Call, GroupCall, GroupCallCreate, CallCreate, PaginatedResponse
} from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', data);
    return response.data;
  },

  register: async (data: any): Promise<User> => {
    const response = await api.post<User>('/auth/register', data);
    return response.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get<User>('/users/me');
    return response.data;
  },
};

// Users API
export const usersAPI = {
  getAllUsers: async (skip = 0, limit = 100): Promise<User[]> => {
    const response = await api.get<User[]>('/users/', {
      params: { skip, limit },
    });
    return response.data;
  },

  searchUsers: async (q: string, skip = 0, limit = 20): Promise<User[]> => {
    const response = await api.get<User[]>('/users/search', {
      params: { q, skip, limit },
    });
    return response.data;
  },

  getUserById: async (userId: number): Promise<User> => {
    const response = await api.get<User>(`/users/${userId}`);
    return response.data;
  },

  getUserStatus: async (userId: number): Promise<{ user_id: number; is_online: boolean; last_seen: string }> => {
    const response = await api.get(`/users/${userId}/status`);
    return response.data;
  },
};

// Messages API
export const messagesAPI = {
  getPrivateMessages: async (userId: number, skip = 0, limit = 50): Promise<Message[]> => {
    const response = await api.get<Message[]>(`/messages/private/${userId}`, {
      params: { skip, limit },
    });
    return response.data;
  },

  getGroupMessages: async (groupId: number, skip = 0, limit = 50): Promise<Message[]> => {
    const response = await api.get<Message[]>(`/messages/group/${groupId}`, {
      params: { skip, limit },
    });
    return response.data;
  },

  sendMessage: async (data: MessageCreate): Promise<Message> => {
    const response = await api.post<Message>('/messages/', data);
    return response.data;
  },

  uploadImage: async (file: File, caption?: string, receiver_id?: number, group_id?: number, reply_to_id?: number): Promise<Message> => {
    const formData = new FormData();
    formData.append('file', file);
    if (caption) formData.append('caption', caption);
    if (receiver_id) formData.append('receiver_id', receiver_id.toString());
    if (group_id) formData.append('group_id', group_id.toString());
    if (reply_to_id) formData.append('reply_to_id', reply_to_id.toString());

    const response = await api.post<Message>('/messages/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  uploadFile: async (file: File, caption?: string, receiver_id?: number, group_id?: number, reply_to_id?: number): Promise<Message> => {
    const formData = new FormData();
    formData.append('file', file);
    if (caption) formData.append('caption', caption);
    if (receiver_id) formData.append('receiver_id', receiver_id.toString());
    if (group_id) formData.append('group_id', group_id.toString());
    if (reply_to_id) formData.append('reply_to_id', reply_to_id.toString());

    const response = await api.post<Message>('/messages/upload-file', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  editMessage: async (messageId: number, newContent: string): Promise<{ message: string }> => {
    const response = await api.put(`/messages/${messageId}`, { new_content: newContent });
    return response.data;
  },

  deleteMessage: async (messageId: number): Promise<{ message: string }> => {
    const response = await api.delete(`/messages/${messageId}`);
    return response.data;
  },

  searchMessages: async (q: string, group_id?: number, user_id?: number, skip = 0, limit = 50): Promise<Message[]> => {
    const response = await api.get('/messages/search/', {
      params: { q, group_id, user_id, skip, limit },
    });
    return response.data;
  },
};

// Groups API
export const groupsAPI = {
  createGroup: async (data: GroupCreate): Promise<Group> => {
    const response = await api.post<Group>('/groups/', data);
    return response.data;
  },

  getMyGroups: async (skip = 0, limit = 20): Promise<Group[]> => {
    const response = await api.get<Group[]>('/groups/', {
      params: { skip, limit },
    });
    return response.data;
  },

  getGroupById: async (groupId: number): Promise<Group> => {
    const response = await api.get<Group>(`/groups/${groupId}`);
    return response.data;
  },

  updateGroup: async (groupId: number, data: GroupUpdate): Promise<Group> => {
    const response = await api.put<Group>(`/groups/${groupId}`, data);
    return response.data;
  },

  deleteGroup: async (groupId: number): Promise<{ message: string }> => {
    const response = await api.delete(`/groups/${groupId}`);
    return response.data;
  },

  addMember: async (groupId: number, data: AddGroupMember): Promise<{ message: string }> => {
    const response = await api.post(`/groups/${groupId}/members`, data);
    return response.data;
  },

  removeMember: async (groupId: number, userId: number): Promise<{ message: string }> => {
    const response = await api.delete(`/groups/${groupId}/members/${userId}`);
    return response.data;
  },

  getMembers: async (groupId: number, skip = 0, limit = 50): Promise<GroupMember[]> => {
    const response = await api.get(`/groups/${groupId}/members`, {
      params: { skip, limit },
    });
    return response.data;
  },

  updateMemberRole: async (groupId: number, userId: number, role: string): Promise<{ message: string }> => {
    const response = await api.put(`/groups/${groupId}/members/${userId}/role`, { new_role: role });
    return response.data;
  },
};

// Calls API
export const callsAPI = {
  startCall: async (data: CallCreate): Promise<Call> => {
    const response = await api.post<Call>('/calls/', data);
    return response.data;
  },

  getCallInfo: async (callId: number): Promise<Call> => {
    const response = await api.get<Call>(`/calls/${callId}`);
    return response.data;
  },

  callAction: async (callId: number, action: string): Promise<{ message: string }> => {
    const response = await api.post(`/calls/${callId}/action`, { action });
    return response.data;
  },

  getPrivateCallHistory: async (skip = 0, limit = 50): Promise<Call[]> => {
    const response = await api.get('/calls/history/private', {
      params: { skip, limit },
    });
    return response.data;
  },

  startGroupCall: async (data: GroupCallCreate): Promise<GroupCall> => {
    const response = await api.post<GroupCall>('/calls/group', data);
    return response.data;
  },

  getGroupCallInfo: async (groupCallId: number): Promise<GroupCall> => {
    const response = await api.get<GroupCall>(`/calls/group/${groupCallId}`);
    return response.data;
  },

  joinGroupCall: async (groupCallId: number): Promise<{ message: string }> => {
    const response = await api.post(`/calls/group/${groupCallId}/join`);
    return response.data;
  },

  leaveGroupCall: async (groupCallId: number): Promise<{ message: string }> => {
    const response = await api.post(`/calls/group/${groupCallId}/leave`);
    return response.data;
  },

  endGroupCall: async (groupCallId: number): Promise<{ message: string }> => {
    const response = await api.post(`/calls/group/${groupCallId}/end`);
    return response.data;
  },

  getGroupCallParticipants: async (groupCallId: number): Promise<any[]> => {
    const response = await api.get(`/calls/group/${groupCallId}/participants`);
    return response.data;
  },

  muteParticipant: async (participantId: number, isMuted: boolean): Promise<{ message: string }> => {
    const response = await api.put(`/calls/group/participant/${participantId}/mute`, { is_muted: isMuted });
    return response.data;
  },
};

export default api;