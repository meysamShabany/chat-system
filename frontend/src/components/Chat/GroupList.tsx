import React, { useState } from 'react';
import { useChatContext } from '@/context/ChatContext';
import { getInitials, getAvatarColor } from '@/utils/helpers';
import { Users, Plus, X, ChevronRight, Settings, LogOut } from 'lucide-react';
import CreateGroupModal from './CreateGroupModal';

interface GroupListProps {
  onClose?: () => void;
}

const GroupList: React.FC<GroupListProps> = ({ onClose }) => {
  const { groups, currentChat, setCurrentChat, leaveGroup } = useChatContext();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showGroupMenu, setShowGroupMenu] = useState<number | null>(null);

  const sortedGroups = [...groups].sort((a, b) => 
    a.name.localeCompare(b.name, 'fa')
  );

  const handleGroupClick = (groupId: number) => {
    setCurrentChat({ type: 'group', id: groupId });
    if (onClose) onClose();
  };

  const handleLeaveGroup = async (e: React.MouseEvent, groupId: number) => {
    e.stopPropagation();
    if (window.confirm('آیا از خروج از گروه اطمینان دارید؟')) {
      await leaveGroup(groupId);
    }
    setShowGroupMenu(null);
  };

  return (
    <>
      <div className="h-full bg-dark-900 border-l border-dark-800 flex flex-col shadow-xl md:shadow-none">
        {/* Header */}
        <div className="p-3 sm:p-4 border-b border-dark-800 flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <h2 className="text-base sm:text-lg font-semibold">گروه‌ها</h2>
            <p className="text-xs sm:text-sm text-dark-400 mt-0.5 sm:mt-1">
              {groups.length} گروه
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowCreateModal(true)}
              className="p-2 hover:bg-dark-800 rounded-lg transition-colors"
              title="ایجاد گروه جدید"
            >
              <Plus className="w-5 h-5 text-primary-400" />
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="md:hidden p-2 hover:bg-dark-800 rounded-lg transition-colors"
                aria-label="Close groups list"
              >
                <X className="w-5 h-5 text-dark-300" />
              </button>
            )}
          </div>
        </div>

        {/* Groups List */}
        <div className="flex-1 overflow-y-auto">
          {sortedGroups.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center p-4">
              <Users className="w-12 h-12 text-dark-600 mb-2" />
              <p className="text-dark-400 text-sm">هنوز در گروهی عضو نیستید</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-3 text-primary-400 text-sm hover:underline"
              >
                ایجاد گروه جدید
              </button>
            </div>
          ) : (
            sortedGroups.map((group) => {
              const isSelected = currentChat?.type === 'group' && currentChat?.id === group.id;

              return (
                <div
                  key={group.id}
                  onClick={() => handleGroupClick(group.id)}
                  className={`relative flex items-center gap-2 sm:gap-3 p-3 sm:p-4 transition-colors cursor-pointer border-b border-dark-800/50 ${
                    isSelected 
                      ? 'bg-primary-600/20 hover:bg-primary-600/30' 
                      : 'hover:bg-dark-800'
                  }`}
                >
                  {/* Group Avatar */}
                  <div className="relative flex-shrink-0">
                    {group.avatar ? (
                      <img
                        src={group.avatar}
                        alt={group.name}
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-white font-semibold text-sm ${getAvatarColor(
                          group.id
                        )}`}
                      >
                        {getInitials(group.name)}
                      </div>
                    )}
                  </div>

                  {/* Group Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate text-sm">{group.name}</p>
                    <p className="text-xs sm:text-sm text-dark-400 truncate">
                      {group.members_count || 0} عضو
                    </p>
                    {group.description && (
                      <p className="text-xs text-dark-500 truncate mt-0.5">
                        {group.description}
                      </p>
                    )}
                  </div>

                  {/* Menu Button */}
                  <div className="relative">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowGroupMenu(showGroupMenu === group.id ? null : group.id);
                      }}
                      className="p-1.5 hover:bg-dark-700 rounded-lg transition-colors"
                    >
                      <ChevronRight className="w-4 h-4 text-dark-400" />
                    </button>

                    {/* Dropdown Menu */}
                    {showGroupMenu === group.id && (
                      <div className="absolute left-0 bottom-full mb-1 w-40 bg-dark-800 rounded-lg shadow-xl border border-dark-700 z-50">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowGroupMenu(null);
                            // TODO: Open group settings
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-dark-700 rounded-t-lg"
                        >
                          <Settings className="w-4 h-4" />
                          <span>تنظیمات</span>
                        </button>
                        <button
                          onClick={(e) => handleLeaveGroup(e, group.id)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-dark-700 rounded-b-lg"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>خروج از گروه</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </>
  );
};

export default GroupList;