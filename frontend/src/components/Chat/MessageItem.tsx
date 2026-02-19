import React from 'react';
import { useAuthContext } from '@/context/AuthContext';
import type { Message } from '@/types';
import { 
  formatMessageTime, 
  formatFileSize, 
  getFileIcon, 
  getInitials, 
  getAvatarColor 
} from '@/utils/helpers';
import { Download, Image as ImageIcon } from 'lucide-react';

interface MessageItemProps {
  message: Message;
}

const MessageItem: React.FC<MessageItemProps> = ({ message }) => {
  const { user: currentUser } = useAuthContext();
  const isSent = message.sender_id === currentUser?.id;
  const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || '';

  const renderTextMessage = () => {
    if (message.message_type !== 'text') return null;
    return <p className="whitespace-pre-wrap">{message.content}</p>;
  };

  const renderImageMessage = () => {
    if (message.message_type !== 'image') return null;
    
    const imageUrl = baseUrl + message.file_url;
    
    return (
      <div className="space-y-1.5 sm:space-y-2">
        {message.content && <p className="text-xs sm:text-sm mb-1 sm:mb-2">{message.content}</p>}
        <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="block">
          <img
            src={imageUrl}
            alt={message.file_name || 'Image'}
            className="rounded-lg max-w-[200px] sm:max-w-xs max-h-60 sm:max-h-80 object-cover cursor-pointer hover:opacity-90 transition w-full"
          />
        </a>
        {message.file_name && (
          <p className="text-xs text-dark-300 flex items-center gap-1">
            <ImageIcon className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{message.file_name}</span>
          </p>
        )}
      </div>
    );
  };

  const renderFileMessage = () => {
    if (message.message_type !== 'file') return null;
    
    const fileUrl = baseUrl + message.file_url;
    const bgClass = isSent 
      ? 'bg-primary-700 hover:bg-primary-800' 
      : 'bg-dark-700 hover:bg-dark-600';

    return (
      <div className="space-y-1.5 sm:space-y-2">
        {message.content && <p className="text-xs sm:text-sm mb-1 sm:mb-2">{message.content}</p>}
        <a
          href={fileUrl}
          download={message.file_name}
          className={`flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg transition ${bgClass} touch-manipulation`}
        >
          <span className="text-xl sm:text-2xl flex-shrink-0">{getFileIcon(message.file_name || '')}</span>
          <div className="flex-1 min-w-0">
            <p className="text-xs sm:text-sm font-medium truncate">{message.file_name}</p>
            <p className="text-xs text-dark-300">{formatFileSize(message.file_size || 0)}</p>
          </div>
          <Download className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
        </a>
      </div>
    );
  };

  const avatarBgColor = getAvatarColor(message.sender.id);
  // User's messages on right, others on left
  const containerClass = `flex gap-2 sm:gap-3 mb-3 sm:mb-4 animate-fade-in w-full ${isSent ? 'flex-row-reverse' : 'flex-row'}`;
  const bubbleClass = `message-bubble ${isSent ? 'message-sent' : 'message-received'}`;
  const columnClass = `flex flex-col max-w-[85%] sm:max-w-md ${isSent ? 'items-end' : 'items-start'}`;

  return (
    <div className={containerClass}>
      {!isSent && (
        <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0 text-xs sm:text-sm ${avatarBgColor}`}>
          {getInitials(message.sender.full_name)}
        </div>
      )}

      <div className={columnClass}>
        {!isSent && (
          <span className="text-xs text-dark-400 mb-0.5 sm:mb-1 px-1">
            {message.sender.full_name}
          </span>
        )}

        <div className={bubbleClass}>
          {renderTextMessage()}
          {renderImageMessage()}
          {renderFileMessage()}
        </div>

        <span className="text-xs text-dark-500 mt-0.5 sm:mt-1 px-1">
          {formatMessageTime(message.created_at)}
        </span>
      </div>
    </div>
  );
};

export default MessageItem;