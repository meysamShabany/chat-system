import React, { useState, useEffect } from 'react';
import Header from '@/components/Layout/Header';
import UsersList from '@/components/Chat/UsersList';
import GroupList from '@/components/Chat/GroupList';
import ChatArea from '@/components/Chat/ChatArea';
import MessageInput from '@/components/Chat/MessageInput';
import CallModal from '@/components/Chat/CallModal';
import { ChatProvider, useChatContext } from '@/context/ChatContext';
import { useCalls } from '@/hooks/useCalls';
import { useAuthContext } from '@/context/AuthContext';
import { Users, MessageCircle } from 'lucide-react';

const ChatContent: React.FC = () => {
  const [isUsersListOpen, setIsUsersListOpen] = useState(false);
  const [isGroupsListOpen, setIsGroupsListOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'users' | 'groups'>('users');
  const { user } = useAuthContext();
  const { currentChat, setCurrentChat } = useChatContext();

  const {
    isInCall,
    isIncoming,
    callType,
    callerInfo,
    currentCallId,
    isMuted,
    isVideoOff,
    localStream,
    remoteStream,
    isCallModalOpen,
    setIsCallModalOpen,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
    handleSignal,
  } = useCalls({
    userId: user?.id || 0,
    onSignal: (data) => {
      // ارسال سیگنال از طریق WebSocket
      if (wsSendSignal) {
        wsSendSignal(data);
      }
    },
  });

  // این تابع باید از WebSocket بیاید
  const wsSendSignal = (data: any) => {
    // در useWebSocket پیاده‌سازی شده
    window.dispatchEvent(new CustomEvent('send_call_signal', { detail: data }));
  };

  // گوش دادن به سیگنال‌های WebSocket
  useEffect(() => {
    const handleCallSignal = (event: CustomEvent) => {
      handleSignal(event.detail);
    };

    window.addEventListener('call_signal', handleCallSignal as EventListener);
    
    return () => {
      window.removeEventListener('call_signal', handleCallSignal as EventListener);
    };
  }, [handleSignal]);

  const handleStartCall = (targetId: number, isVideo: boolean) => {
    startCall(targetId, isVideo ? 'video' : 'audio');
  };

  return (
    <div className="h-screen flex flex-col bg-dark-950 overflow-hidden">
      <Header 
        onToggleUsersList={() => {
          setActiveTab('users');
          setIsUsersListOpen(!isUsersListOpen);
          setIsGroupsListOpen(false);
        }}
        onToggleGroupsList={() => {
          setActiveTab('groups');
          setIsGroupsListOpen(!isGroupsListOpen);
          setIsUsersListOpen(false);
        }}
      />
      
      <div className="flex-1 flex overflow-hidden relative">
        {/* Overlay for mobile when sidebar is open */}
        {(isUsersListOpen || isGroupsListOpen) && (
          <div
            className="absolute inset-0 bg-dark-950/80 backdrop-blur-sm z-30 md:hidden"
            onClick={() => {
              setIsUsersListOpen(false);
              setIsGroupsListOpen(false);
            }}
          />
        )}

        {/* Sidebar Tabs - Mobile */}
        <div className="absolute bottom-4 right-4 z-40 md:hidden flex flex-col gap-2">
          <button
            onClick={() => {
              setActiveTab('users');
              setIsUsersListOpen(true);
              setIsGroupsListOpen(false);
            }}
            className="p-3 bg-primary-600 rounded-full shadow-lg"
            title="اعضای تیم"
          >
            <Users className="w-5 h-5" />
          </button>
          <button
            onClick={() => {
              setActiveTab('groups');
              setIsGroupsListOpen(true);
              setIsUsersListOpen(false);
            }}
            className="p-3 bg-primary-600 rounded-full shadow-lg"
            title="گروه‌ها"
          >
            <MessageCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Users List Sidebar */}
        <div className={`
          absolute md:relative
          inset-y-0 right-0 z-40
          transform transition-transform duration-300 ease-in-out
          ${isUsersListOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
          w-full md:w-80 lg:w-96
          ${activeTab !== 'users' && 'md:hidden'}
        `}>
          <UsersList 
            onClose={() => setIsUsersListOpen(false)} 
            onStartCall={handleStartCall}
          />
        </div>

        {/* Groups List Sidebar */}
        <div className={`
          absolute md:relative
          inset-y-0 right-0 z-40
          transform transition-transform duration-300 ease-in-out
          ${isGroupsListOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
          w-full md:w-80 lg:w-96
          ${activeTab !== 'groups' && 'md:hidden'}
        `}>
          <GroupList onClose={() => setIsGroupsListOpen(false)} />
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {currentChat ? (
            <>
              <ChatArea />
              <MessageInput />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-dark-950">
              <div className="text-center px-4">
                <div className="w-20 h-20 bg-dark-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageCircle className="w-10 h-10 text-primary-500" />
                </div>
                <h3 className="text-xl font-semibold mb-2">به Team Chat خوش آمدید</h3>
                <p className="text-dark-400">
                  برای شروع گفتگو، یک کاربر یا گروه را انتخاب کنید
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Call Modal */}
      <CallModal
        isOpen={isCallModalOpen}
        onClose={() => setIsCallModalOpen(false)}
        callType={callType}
        isIncoming={isIncoming}
        callerName={callerInfo?.name}
        callerId={callerInfo?.id}
        onAccept={() => currentCallId && acceptCall(currentCallId, callerInfo?.id || 0, callerInfo?.name || '', callType)}
        onReject={() => currentCallId && rejectCall(currentCallId)}
        onEnd={endCall}
        localStream={localStream}
        remoteStream={remoteStream}
        isMuted={isMuted}
        isVideoOff={isVideoOff}
        onToggleMute={toggleMute}
        onToggleVideo={toggleVideo}
      />
    </div>
  );
};

const Chat: React.FC = () => {
  return (
    <ChatProvider>
      <ChatContent />
    </ChatProvider>
  );
};

export default Chat;