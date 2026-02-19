export interface User {
  id: number;
  email: string;
  full_name: string;
  is_active: boolean;
  is_online: boolean;
  last_seen: string;
  created_at: string;
}

export interface Message {
  id: number;
  sender_id: number;
  sender: User;
  message_type: 'text' | 'image' | 'file';
  content: string | null;
  file_url: string | null;
  file_name: string | null;
  file_size: number | null;
  created_at: string;
  is_deleted: boolean;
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
  type: 'new_message' | 'user_status' | 'typing';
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