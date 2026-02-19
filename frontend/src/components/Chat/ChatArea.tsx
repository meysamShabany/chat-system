import React, { useEffect, useRef } from 'react';
import { useChatContext } from '@/context/ChatContext';
import MessageItem from './MessageItem';
import { Loader2 } from 'lucide-react';

const ChatArea: React.FC = () => {
  const { messages, loading, typingUsers } = useChatContext();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, typingUsers]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-dark-950">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-primary-500 animate-spin mx-auto mb-4" />
          <p className="text-dark-400">در حال بارگذاری پیام‌ها...</p>
        </div>
      </div>
    );
  }

  return (
    <div dir='ltr' className="flex-1 overflow-y-auto bg-dark-950 p-3 sm:p-4 md:p-6">
      {messages.length === 0 ? (
        <div className="flex items-center justify-center h-full">
          <div className="text-center px-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-dark-800 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <span className="text-3xl sm:text-4xl">💬</span>
            </div>
            <h3 className="text-lg sm:text-xl font-semibold mb-1 sm:mb-2">هنوز پیامی ارسال نشده</h3>
            <p className="text-sm text-dark-400">اولین پیام را شما ارسال کنید!</p>
          </div>
        </div>
      ) : (
        <>
          {messages.map((message) => (
            <MessageItem key={message.id} message={message} />
          ))}

          {/* Typing Indicator */}
          {typingUsers.length > 0 && (
            <div className="flex items-center gap-2 text-dark-400 text-xs sm:text-sm mb-3 sm:mb-4 px-1">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-dark-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-dark-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-dark-400 rounded-full animate-bounce" />
              </div>
              <span className="truncate">
                {typingUsers.map((u) => u.full_name).join('، ')} در حال نوشتن...
              </span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </>
      )}
    </div>
  );
};

export default ChatArea;