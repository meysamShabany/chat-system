import React, { useState } from 'react';
import Header from '@/components/Layout/Header';
import UsersList from '@/components/Chat/UsersList';
import ChatArea from '@/components/Chat/ChatArea';
import MessageInput from '@/components/Chat/MessageInput';
import { ChatProvider } from '@/context/ChatContext';

const Chat: React.FC = () => {
  const [isUsersListOpen, setIsUsersListOpen] = useState(false);

  return (
    <ChatProvider>
      <div className="h-screen flex flex-col bg-dark-950 overflow-hidden">
        <Header onToggleUsersList={() => setIsUsersListOpen(!isUsersListOpen)} />
        <div className="flex-1 flex overflow-hidden relative">
          {/* Overlay for mobile when UsersList is open - Below header but above content */}
          {isUsersListOpen && (
            <div
              className="absolute inset-0 bg-dark-950/80 backdrop-blur-sm z-30 md:hidden"
              onClick={() => setIsUsersListOpen(false)}
            />
          )}

          {/* UsersList - Hidden on mobile, visible on desktop */}
          <div className={`
            absolute md:relative
            inset-y-0 right-0 z-40
            transform transition-transform duration-300 ease-in-out
            ${isUsersListOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
            w-full md:w-80 lg:w-80
          `}>
            <UsersList onClose={() => setIsUsersListOpen(false)} />
          </div>

          {/* Main Chat Area */}
          <div className="flex-1 flex flex-col min-w-0">
            <ChatArea />
            <MessageInput />
          </div>
        </div>
      </div>
    </ChatProvider>
  );
};

export default Chat;