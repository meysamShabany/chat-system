import React from 'react';
import { LogOut, Users, Wifi, WifiOff, Menu, MessageCircle } from 'lucide-react';
import { useAuthContext } from '@/context/AuthContext';
import { useChatContext } from '@/context/ChatContext';

interface HeaderProps {
  onToggleUsersList?: () => void;
  onToggleGroupsList?: () => void;
}

const Header: React.FC<HeaderProps> = ({ onToggleUsersList, onToggleGroupsList }) => {
  const { user, logout } = useAuthContext();
  const { isConnected, users, groups, currentChat } = useChatContext();

  const onlineCount = users.filter((u) => u.is_online).length;

  return (
    <header className="bg-dark-900 border-b border-dark-800 px-3 sm:px-4 md:px-6 py-2 sm:py-3 md:py-4 relative z-50">
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Menu Buttons & Logo */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
          {/* Mobile Menu Buttons */}
          <div className="flex items-center gap-1 md:hidden">
            <button
              onClick={onToggleUsersList}
              className="p-2 hover:bg-dark-800 rounded-lg transition-colors"
              title="اعضای تیم"
            >
              <Users className="w-5 h-5 text-dark-300" />
            </button>
            <button
              onClick={onToggleGroupsList}
              className="p-2 hover:bg-dark-800 rounded-lg transition-colors"
              title="گروه‌ها"
            >
              <MessageCircle className="w-5 h-5 text-dark-300" />
            </button>
          </div>

          <h1 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent truncate">
            Team Chat
          </h1>
          
          {/* Status Indicators */}
          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              {isConnected ? (
                <div className="flex items-center gap-1 text-green-400 text-xs sm:text-sm">
                  <Wifi className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>متصل</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-red-400 text-xs sm:text-sm">
                  <WifiOff className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>قطع شده</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1 text-dark-400 text-xs sm:text-sm">
              <Users className="w-3 h-3 sm:w-4 sm:h-4" />
              <span>{onlineCount} آنلاین</span>
            </div>

            <div className="flex items-center gap-1 text-dark-400 text-xs sm:text-sm">
              <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4" />
              <span>{groups.length} گروه</span>
            </div>
          </div>

          {/* Current Chat Info */}
          {currentChat && (
            <div className="hidden sm:flex items-center gap-2 ml-4 px-3 py-1 bg-dark-800 rounded-full">
              <span className="text-sm text-dark-300">
                {currentChat.type === 'private' 
                  ? currentChat.user?.full_name 
                  : currentChat.group?.name}
              </span>
            </div>
          )}
        </div>

        {/* Right: User Info & Logout */}
        <div className="flex items-center gap-2 sm:gap-3 md:gap-4 flex-shrink-0">
          {/* User Info */}
          <div className="hidden md:block text-left">
            <p className="text-sm font-medium truncate max-w-[150px]">{user?.full_name}</p>
            <p className="text-xs text-dark-400 truncate max-w-[150px]">{user?.email}</p>
          </div>

          {/* User Avatar/Initials */}
          <div className="md:hidden w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-xs font-semibold">
            {user?.full_name?.charAt(0) || 'U'}
          </div>

          <button
            onClick={logout}
            className="btn-secondary flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-4 py-1.5 sm:py-2"
            aria-label="Logout"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">خروج</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;