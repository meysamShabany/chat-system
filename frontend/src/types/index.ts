export interface User {
  id: number;
  email: string;
  full_name: string;
  bio?: string | null;
  profile_picture?: string | null;
  is_active: boolean;
  is_online: boolean;
  last_seen: string;
  created_at: string;
}

export interface Message {
  id: number;
  sender_id: number;
  sender: User;
  receiver_id?: number | null;
  group_id?: number | null;
  message_type: 'text' | 'image' | 'file' | 'voice' | 'video';
  content: string | null;
  file_url: string | null;
  file_name: string | null;
  file_size: number | null;
  created_at: string;
  is_deleted: boolean;
  is_edited: boolean;
  reply_to_id?: number | null;
}

export interface Group {
  id: number;
  name: string;
  description?: string | null;
  avatar?: string | null;
  owner_id: number;
  created_at: string;
  is_active: boolean;
  members_count?: number;
  members?: GroupMember[];
}

export interface GroupMember {
  user: User;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
}

export interface GroupCreate {
  name: string;
  description?: string | null;
  avatar?: string | null;
}

export interface GroupUpdate {
  name?: string;
  description?: string | null;
  avatar?: string | null;
}

export interface AddGroupMember {
  user_id: number;
  role?: 'owner' | 'admin' | 'member';
}

export interface Call {
  id: number;
  initiator_id: number;
  receiver_id: number;
  call_type: 'audio' | 'video';
  status: 'initiated' | 'ringing' | 'ongoing' | 'ended' | 'missed';
  started_at?: string | null;
  ended_at?: string | null;
  duration?: number | null;
  initiator: User;
  receiver: User;
}

export interface GroupCall {
  id: number;
  group_id: number;
  initiator_id: number;
  call_type: 'audio' | 'video';
  status: 'initiated' | 'ringing' | 'ongoing' | 'ended' | 'missed';
  started_at?: string | null;
  ended_at?: string | null;
  call_id: string;
  group: Group;
  initiator: User;
  participants_count?: number;
  participants?: GroupCallParticipant[];
}

export interface GroupCallParticipant {
  id: number;
  user_id: number;
  user: User;
  joined_at?: string | null;
  left_at?: string | null;
  is_muted: boolean;
  is_video_on: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface WSMessage {
  type: 'new_message' | 'new_group_message' | 'user_status' | 'typing' | 'call_signal' | 'read_receipt' | 'groups_joined';
  data: any;
}

export interface TypingStatus {
  user_id: number;
  full_name: string;
  is_typing: boolean;
}

export interface UserStatus {
  user_id: number;
  email: string;
  full_name: string;
  is_online: boolean;
  last_seen: string;
}

export interface CallSignalData {
  from_user_id: number;
  from_user_name: string;
  call_id: number;
  signal: any;
}

export interface MessageCreate {
  content?: string | null;
  message_type?: 'text' | 'image' | 'file' | 'voice' | 'video';
  receiver_id?: number | null;
  group_id?: number | null;
  reply_to_id?: number | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}