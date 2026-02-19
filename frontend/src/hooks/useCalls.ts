import { useState, useRef, useCallback, useEffect } from 'react';
import { callsAPI } from '@/services/api';
import toast from 'react-hot-toast';

interface UseCallsProps {
  userId: number;
  onSignal?: (data: any) => void;
}

export const useCalls = ({ userId, onSignal }: UseCallsProps) => {
  const [isInCall, setIsInCall] = useState(false);
  const [callType, setCallType] = useState<'audio' | 'video'>('audio');
  const [isIncoming, setIsIncoming] = useState(false);
  const [callerInfo, setCallerInfo] = useState<{ id: number; name: string } | null>(null);
  const [currentCallId, setCurrentCallId] = useState<number | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);

  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const pendingCandidates = useRef<RTCIceCandidate[]>([]);

  // تنظیم WebRTC
  const setupPeerConnection = useCallback(async () => {
    const configuration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    };

    const pc = new RTCPeerConnection(configuration);
    peerConnection.current = pc;

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && onSignal) {
        onSignal({
          type: 'ice-candidate',
          candidate: event.candidate,
        });
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log('Connection state:', pc.connectionState);
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        endCall();
      }
    };

    // Handle remote stream
    pc.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
    };

    return pc;
  }, [onSignal]);

  // دریافت استریم محلی
  const getLocalStream = useCallback(async (type: 'audio' | 'video') => {
    try {
      const constraints = {
        audio: true,
        video: type === 'video',
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error('Failed to get local stream:', error);
      toast.error('دسترسی به میکروفون/دوربین امکان‌پذیر نیست');
      return null;
    }
  }, []);

  // شروع تماس
  const startCall = useCallback(async (targetId: number, type: 'audio' | 'video') => {
    try {
      setIsInCall(true);
      setCallType(type);
      setIsCallModalOpen(true);
      
      // ایجاد تماس در سرور
      const call = await callsAPI.startCall({
        receiver_id: targetId,
        call_type: type,
      });
      setCurrentCallId(call.id);

      // دریافت استریم محلی
      const stream = await getLocalStream(type);
      if (!stream) {
        throw new Error('Failed to get local stream');
      }

      // تنظیم peer connection
      const pc = await setupPeerConnection();

      // افزودن tracks به peer connection
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      // ایجاد offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // ارسال offer از طریق WebSocket
      if (onSignal) {
        onSignal({
          type: 'offer',
          target_id: targetId,
          call_id: call.id,
          sdp: pc.localDescription,
        });
      }

      toast.success('تماس در حال برقراری...');
    } catch (error) {
      console.error('Failed to start call:', error);
      toast.error('خطا در شروع تماس');
      endCall();
    }
  }, [getLocalStream, setupPeerConnection, onSignal]);

  // دریافت تماس
  const acceptCall = useCallback(async (callId: number, callerId: number, callerName: string, type: 'audio' | 'video') => {
    try {
      setIsInCall(true);
      setCallType(type);
      setIsIncoming(false);
      setCurrentCallId(callId);
      setIsCallModalOpen(true);

      // دریافت استریم محلی
      const stream = await getLocalStream(type);
      if (!stream) {
        throw new Error('Failed to get local stream');
      }

      // تنظیم peer connection
      const pc = await setupPeerConnection();

      // افزودن tracks به peer connection
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      // اعلام پذیرش تماس به سرور
      await callsAPI.callAction(callId, 'accept');

      toast.success('تماس وصل شد');
    } catch (error) {
      console.error('Failed to accept call:', error);
      toast.error('خطا در پذیرش تماس');
      rejectCall(callId);
    }
  }, [getLocalStream, setupPeerConnection]);

  // رد تماس
  const rejectCall = useCallback(async (callId: number) => {
    try {
      await callsAPI.callAction(callId, 'reject');
    } catch (error) {
      console.error('Failed to reject call:', error);
    } finally {
      setIsCallModalOpen(false);
      setIsInCall(false);
      setCurrentCallId(null);
      setCallerInfo(null);
    }
  }, []);

  // پایان تماس
  const endCall = useCallback(async () => {
    try {
      if (currentCallId) {
        await callsAPI.callAction(currentCallId, 'end');
      }
    } catch (error) {
      console.error('Failed to end call:', error);
    } finally {
      // بستن peer connection
      if (peerConnection.current) {
        peerConnection.current.close();
        peerConnection.current = null;
      }

      // توقف tracks
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }

      setLocalStream(null);
      setRemoteStream(null);
      setIsMuted(false);
      setIsVideoOff(false);
      setIsCallModalOpen(false);
      setIsInCall(false);
      setCurrentCallId(null);
      setCallerInfo(null);
    }
  }, [currentCallId, localStream]);

  // قطع/وصل صدا
  const toggleMute = useCallback(() => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMuted;
        setIsMuted(!isMuted);
      }
    }
  }, [localStream, isMuted]);

  // قطع/وصل دوربین
  const toggleVideo = useCallback(() => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = isVideoOff;
        setIsVideoOff(!isVideoOff);
      }
    }
  }, [localStream, isVideoOff]);

  // پردازش سیگنال WebRTC
  const handleSignal = useCallback(async (data: any) => {
    const { type, call_id, sdp, candidate, from_user_id, from_user_name } = data;

    if (type === 'offer') {
      // تماس ورودی
      setCallerInfo({ id: from_user_id, name: from_user_name });
      setCurrentCallId(call_id);
      setIsIncoming(true);
      setIsCallModalOpen(true);
    } else if (type === 'answer' && peerConnection.current) {
      // پاسخ به offer
      await peerConnection.current.setRemoteDescription(new RTCSessionDescription(sdp));
      
      // ارسال candidates ذخیره شده
      pendingCandidates.current.forEach((candidate) => {
        peerConnection.current?.addIceCandidate(candidate);
      });
      pendingCandidates.current = [];
    } else if (type === 'ice-candidate' && peerConnection.current) {
      // دریافت candidate
      const candidate = new RTCIceCandidate(candidate);
      if (peerConnection.current.remoteDescription) {
        await peerConnection.current.addIceCandidate(candidate);
      } else {
        pendingCandidates.current.push(candidate);
      }
    }
  }, []);

  // پاکسازی
  useEffect(() => {
    return () => {
      if (peerConnection.current) {
        peerConnection.current.close();
      }
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [localStream]);

  return {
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
  };
};