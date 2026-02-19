import React, { useEffect, useRef, useState } from 'react';
import { X, PhoneOff, Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { getInitials, getAvatarColor } from '@/utils/helpers';

interface CallModalProps {
  isOpen: boolean;
  onClose: () => void;
  callType: 'audio' | 'video';
  isIncoming?: boolean;
  callerName?: string;
  callerId?: number;
  onAccept?: () => void;
  onReject?: () => void;
  onEnd?: () => void;
  localStream?: MediaStream | null;
  remoteStream?: MediaStream | null;
  isMuted?: boolean;
  isVideoOff?: boolean;
  onToggleMute?: () => void;
  onToggleVideo?: () => void;
}

const CallModal: React.FC<CallModalProps> = ({
  isOpen,
  onClose,
  callType,
  isIncoming = false,
  callerName,
  callerId,
  onAccept,
  onReject,
  onEnd,
  localStream,
  remoteStream,
  isMuted = false,
  isVideoOff = false,
  onToggleMute,
  onToggleVideo,
}) => {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [callDuration, setCallDuration] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    // شروع تایمر وقتی تماس فعال است
    if (!isIncoming && remoteStream) {
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isIncoming, remoteStream]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark-950/90 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-4xl bg-dark-900 border border-dark-800 rounded-lg shadow-2xl overflow-hidden">
        {/* Close button (فقط برای تماس‌های فعال) */}
        {!isIncoming && (
          <button
            onClick={onClose}
            className="absolute top-4 left-4 z-10 p-2 bg-dark-800/80 hover:bg-dark-700 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Video Container */}
        {callType === 'video' ? (
          <div className="relative h-[70vh] bg-dark-950">
            {/* Remote Video (full screen) */}
            {remoteStream ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center">
                  <div
                    className={`w-24 h-24 rounded-full flex items-center justify-center text-white text-3xl font-semibold mx-auto mb-4 ${getAvatarColor(
                      callerId || 0
                    )}`}
                  >
                    {getInitials(callerName || '')}
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{callerName}</h3>
                  <p className="text-dark-400">
                    {isIncoming ? 'در حال تماس...' : 'در انتظار پاسخ...'}
                  </p>
                </div>
              </div>
            )}

            {/* Local Video (picture-in-picture) */}
            {localStream && (
              <div className="absolute bottom-4 right-4 w-40 h-60 rounded-lg overflow-hidden border-2 border-dark-700 bg-dark-950">
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Call Info */}
            <div className="absolute top-4 right-4 bg-dark-800/80 backdrop-blur-sm px-3 py-1.5 rounded-full text-sm">
              {remoteStream ? formatDuration(callDuration) : 'اتصال...'}
            </div>
          </div>
        ) : (
          /* Audio Call UI */
          <div className="h-[60vh] flex flex-col items-center justify-center p-8">
            <div
              className={`w-32 h-32 rounded-full flex items-center justify-center text-white text-4xl font-semibold mb-6 ${getAvatarColor(
                callerId || 0
              )}`}
            >
              {getInitials(callerName || '')}
            </div>
            <h2 className="text-2xl font-semibold mb-2">{callerName}</h2>
            <p className="text-dark-400 mb-8">
              {remoteStream 
                ? formatDuration(callDuration)
                : isIncoming 
                  ? 'در حال تماس...' 
                  : 'در انتظار پاسخ...'}
            </p>
          </div>
        )}

        {/* Call Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-dark-950 via-dark-950/95 to-transparent">
          <div className="flex items-center justify-center gap-4">
            {isIncoming ? (
              /* Incoming call controls */
              <>
                <button
                  onClick={onAccept}
                  className="p-4 rounded-full bg-green-500 hover:bg-green-600 transition-colors shadow-lg"
                >
                  <PhoneOff className="w-6 h-6 rotate-90" />
                </button>
                <button
                  onClick={onReject}
                  className="p-4 rounded-full bg-red-500 hover:bg-red-600 transition-colors shadow-lg"
                >
                  <PhoneOff className="w-6 h-6" />
                </button>
              </>
            ) : (
              /* Active call controls */
              <>
                {/* Mute button */}
                <button
                  onClick={onToggleMute}
                  className={`p-4 rounded-full transition-colors shadow-lg ${
                    isMuted 
                      ? 'bg-red-500 hover:bg-red-600' 
                      : 'bg-dark-700 hover:bg-dark-600'
                  }`}
                >
                  {isMuted ? (
                    <MicOff className="w-6 h-6" />
                  ) : (
                    <Mic className="w-6 h-6" />
                  )}
                </button>

                {/* End call button */}
                <button
                  onClick={onEnd}
                  className="p-4 rounded-full bg-red-500 hover:bg-red-600 transition-colors shadow-lg"
                >
                  <PhoneOff className="w-6 h-6" />
                </button>

                {/* Video toggle button (برای تماس تصویری) */}
                {callType === 'video' && (
                  <button
                    onClick={onToggleVideo}
                    className={`p-4 rounded-full transition-colors shadow-lg ${
                      isVideoOff 
                        ? 'bg-red-500 hover:bg-red-600' 
                        : 'bg-dark-700 hover:bg-dark-600'
                    }`}
                  >
                    {isVideoOff ? (
                      <VideoOff className="w-6 h-6" />
                    ) : (
                      <Video className="w-6 h-6" />
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CallModal;