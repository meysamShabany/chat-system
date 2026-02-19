import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns';
import { faIR } from 'date-fns/locale';

export const formatMessageTime = (timestamp: string): string => {
  // Add 3 hours and 30 minutes (3:30) to server time (UTC+3:30 = Iran Standard Time)
  const serverDate = new Date(timestamp);
  const adjustedDate = new Date(serverDate.getTime() + (3 * 60 + 30) * 60 * 1000);
  
  if (isToday(adjustedDate)) {
    return format(adjustedDate, 'HH:mm');
  } else if (isYesterday(adjustedDate)) {
    return `دیروز ${format(adjustedDate, 'HH:mm')}`;
  } else {
    return format(adjustedDate, 'yyyy/MM/dd HH:mm');
  }
};

export const formatRelativeTime = (timestamp: string): string => {
  try {
    // Add 3 hours and 30 minutes (3:30) to server time (UTC+3:30 = Iran Standard Time)
    const serverDate = new Date(timestamp);
    const adjustedDate = new Date(serverDate.getTime() + (3 * 60 + 30) * 60 * 1000);
    
    return formatDistanceToNow(adjustedDate, {
      addSuffix: true,
      locale: faIR,
    });
  } catch {
    return 'نامشخص';
  }
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

export const getFileIcon = (fileName: string): string => {
  const extension = fileName.split('.').pop()?.toLowerCase();
  
  const iconMap: Record<string, string> = {
    pdf: '📄',
    doc: '📝',
    docx: '📝',
    xls: '📊',
    xlsx: '📊',
    txt: '📃',
    zip: '🗜️',
    rar: '🗜️',
    jpg: '🖼️',
    jpeg: '🖼️',
    png: '🖼️',
    gif: '🖼️',
  };

  return iconMap[extension || ''] || '📎';
};

export const isImageFile = (fileName: string): boolean => {
  const extension = fileName.split('.').pop()?.toLowerCase();
  return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '');
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const getInitials = (name: string): string => {
  const words = name.trim().split(' ');
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

export const getAvatarColor = (userId: number): string => {
  const colors = [
    'bg-red-500',
    'bg-blue-500',
    'bg-green-500',
    'bg-yellow-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-teal-500',
  ];
  return colors[userId % colors.length];
};