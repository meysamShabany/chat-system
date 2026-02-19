import React from 'react';
import { Phone, Video, PhoneOff, Mic, MicOff, VideoOff } from 'lucide-react';

interface CallButtonProps {
  type: 'audio' | 'video';
  isInCall?: boolean;
  isMuted?: boolean;
  isVideoOff?: boolean;
  onStartCall?: () => void;
  onEndCall?: () => void;
  onToggleMute?: () => void;
  onToggleVideo?: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const CallButton: React.FC<CallButtonProps> = ({
  type,
  isInCall = false,
  isMuted = false,
  isVideoOff = false,
  onStartCall,
  onEndCall,
  onToggleMute,
  onToggleVideo,
  disabled = false,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'p-2',
    md: 'p-3',
    lg: 'p-4',
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  if (isInCall) {
    return (
      <div className="flex items-center gap-2">
        {/* Mute button */}
        <button
          onClick={onToggleMute}
          disabled={disabled}
          className={`${sizeClasses[size]} rounded-full transition-colors ${
            isMuted 
              ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30' 
              : 'bg-dark-800 text-dark-300 hover:bg-dark-700'
          }`}
          title={isMuted ? 'صدا را وصل کن' : 'صدا را قطع کن'}
        >
          {isMuted ? (
            <MicOff className={iconSizes[size]} />
          ) : (
            <Mic className={iconSizes[size]} />
          )}
        </button>

        {/* Video toggle button (برای تماس تصویری) */}
        {type === 'video' && (
          <button
            onClick={onToggleVideo}
            disabled={disabled}
            className={`${sizeClasses[size]} rounded-full transition-colors ${
              isVideoOff 
                ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30' 
                : 'bg-dark-800 text-dark-300 hover:bg-dark-700'
            }`}
            title={isVideoOff ? 'دوربین را روشن کن' : 'دوربین را خاموش کن'}
          >
            {isVideoOff ? (
              <VideoOff className={iconSizes[size]} />
            ) : (
              <Video className={iconSizes[size]} />
            )}
          </button>
        )}

        {/* End call button */}
        <button
          onClick={onEndCall}
          disabled={disabled}
          className={`${sizeClasses[size]} rounded-full bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors`}
          title="پایان تماس"
        >
          <PhoneOff className={iconSizes[size]} />
        </button>
      </div>
    );
  }

  // Start call button
  return (
    <button
      onClick={onStartCall}
      disabled={disabled}
      className={`${sizeClasses[size]} rounded-full transition-colors ${
        type === 'audio'
          ? 'bg-primary-500/20 text-primary-500 hover:bg-primary-500/30'
          : 'bg-primary-600/20 text-primary-600 hover:bg-primary-600/30'
      }`}
      title={type === 'audio' ? 'تماس صوتی' : 'تماس تصویری'}
    >
      {type === 'audio' ? (
        <Phone className={iconSizes[size]} />
      ) : (
        <Video className={iconSizes[size]} />
      )}
    </button>
  );
};

export default CallButton;