import React from 'react';
import { useChatContext } from '@/context/ChatContext';
import { useAuthContext } from '@/context/AuthContext';
import { getInitials, getAvatarColor, formatRelativeTime } from '@/utils/helpers';
import { Circle, X, Users, Phone, Video } from 'lucide-react';

interface UsersListProps {
  onClose?: () => void;
  onStartCall?: (userId: number, isVideo: boolean) => void;
}

const UsersList: React.FC<UsersListProps> = ({ onClose, onStartCall }) => {
  const { users, onlineUsers, setCurrentChat, currentChat } = useChatContext();
  const { user: currentUser } = useAuthContext();

  const sortedUsers = [...users]
    .filter((u) => u.id !== currentUser?.id)
    .sort((a, b) => {
      // آنلاین‌ها اول
      if (a.is_online && !b.is_online) return -1;
      if (!a.is_online && b.is_online) return 1;
      // بر اساس نام
      return a.full_name.localeCompare(b.full_name, 'fa');
    });

  const handleUserClick = (user: any) => {
    setCurrentChat({ type: 'private', id: user.id });
    if (onClose) onClose();
  };

  const handleCallClick = (e: React.MouseEvent, userId: number, isVideo: boolean) => {
    e.stopPropagation();
    if (onStartCall) {
      onStartCall(userId, isVideo);
    }
  };

  return (
    <div className="h-full bg-dark-900 border-l border-dark-800 flex flex-col shadow-xl md:shadow-none">
      {/* Header */}
      <div className="p-3 sm:p-4 border-b border-dark-800 flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <h2 className="text-base sm:text-lg font-semibold">اعضای تیم</h2>
          <p className="text-xs sm:text-sm text-dark-400 mt-0.5 sm:mt-1">
            {users.filter((u) => u.is_online).length} آنلاین از {users.length} نفر
          </p>
        </div>
        {/* Close button for mobile */}
        {onClose && (
          <button
            onClick={onClose}
            className="md:hidden p-2 hover:bg-dark-800 rounded-lg transition-colors ml-2"
            aria-label="Close users list"
          >
            <X className="w-5 h-5 text-dark-300" />
          </button>
        )}
      </div>

      {/* Users List */}
      <div className="flex-1 overflow-y-auto">
        {sortedUsers.map((user) => {
          const userStatus = onlineUsers.get(user.id);
          const isOnline = userStatus?.is_online ?? user.is_online;
          const isSelected = currentChat?.type === 'private' && currentChat?.id === user.id;

          return (
            <div
              key={user.id}
              onClick={() => handleUserClick(user)}
              className={`flex items-center gap-2 sm:gap-3 p-3 sm:p-4 transition-colors cursor-pointer border-b border-dark-800/50 ${
                isSelected 
                  ? 'bg-primary-600/20 hover:bg-primary-600/30' 
                  : 'hover:bg-dark-800'
              }`}
            >
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div
                  className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-white font-semibold text-sm ${getAvatarColor(
                    user.id
                  )}`}
                >
                  {getInitials(user.full_name)}
                </div>
                {/* Online Indicator */}
                <Circle
                  className={`absolute bottom-0 left-0 w-3 h-3 sm:w-4 sm:h-4 ${
                    isOnline ? 'fill-green-500 text-green-500' : 'fill-dark-600 text-dark-600'
                  } bg-dark-900 rounded-full`}
                />
              </div>

              {/* User Info */}
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate text-sm">{user.full_name}</p>
                <p className="text-xs sm:text-sm text-dark-400 truncate">{user.email}</p>
                {!isOnline && (
                  <p className="text-xs text-dark-500 mt-0.5">
                    {formatRelativeTime(userStatus?.last_seen || user.last_seen)}
                  </p>
                )}
              </div>

              {/* Call Buttons - فقط برای کاربران آنلاین */}
              {isOnline && (
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={(e) => handleCallClick(e, user.id, false)}
                    className="p-1.5 hover:bg-primary-600 rounded-full transition-colors"
                    title="تماس صوتی"
                  >
                    <Phone className="w-4 h-4 text-primary-400" />
                  </button>
                  <button
                    onClick={(e) => handleCallClick(e, user.id, true)}
                    className="p-1.5 hover:bg-primary-600 rounded-full transition-colors"
                    title="تماس تصویری"
                  >
                    <Video className="w-4 h-4 text-primary-400" />
                  </button>
                </div>
              )}

              {/* Status Badge */}
              {isOnline && (
                <span className="text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 bg-green-500/10 text-green-500 rounded-full flex-shrink-0">
                  <span className="hidden sm:inline">آنلاین</span>
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default UsersList;