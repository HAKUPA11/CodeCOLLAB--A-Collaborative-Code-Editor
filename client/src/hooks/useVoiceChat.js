import { useState, useEffect, useRef, useCallback } from 'react';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

const SPEAKING_THRESHOLD = 20; // Average frequency volume threshold

export function useVoiceChat({ socket, roomId, user }) {
  const [isInVoice, setIsInVoice] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [voicePeers, setVoicePeers] = useState([]); // Array of { socketId, participant, isMuted, isDeafened }
  const [speakingPeers, setSpeakingPeers] = useState(new Set()); // Set of socketIds currently speaking
  const [voiceError, setVoiceError] = useState(null);

  const localStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);
  const peerConnectionsRef = useRef(new Map()); // socketId -> RTCPeerConnection
  const remoteAudiosRef = useRef(new Map()); // socketId -> HTMLAudioElement
  const wasSpeakingRef = useRef(false);

  // Clean up all WebRTC connections, media streams, and audio context
  const cleanupVoiceSession = useCallback(() => {
    // 1. Stop volume analysis loop
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    // 2. Close Web Audio API context
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    // 3. Stop local microphone tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    // 4. Close all peer connections
    peerConnectionsRef.current.forEach((pc) => {
      try {
        pc.close();
      } catch (_) {}
    });
    peerConnectionsRef.current.clear();

    // 5. Remove remote audio elements
    remoteAudiosRef.current.forEach((audio) => {
      audio.pause();
      audio.srcObject = null;
      audio.remove();
    });
    remoteAudiosRef.current.clear();

    setIsInVoice(false);
    setIsConnecting(false);
    setVoicePeers([]);
    setSpeakingPeers(new Set());
    wasSpeakingRef.current = false;
  }, []);

  // Web Audio API: Analyze local microphone volume to detect speaking state
  const startVolumeAnalysis = useCallback((stream) => {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.4;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const checkVolume = () => {
        if (!analyserRef.current || !socket) return;

        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;

        const isSpeaking = avg > SPEAKING_THRESHOLD && !isMuted;

        if (isSpeaking !== wasSpeakingRef.current) {
          wasSpeakingRef.current = isSpeaking;

          // Update local speaking set
          setSpeakingPeers((prev) => {
            const next = new Set(prev);
            if (isSpeaking) {
              next.add(socket.id);
            } else {
              next.delete(socket.id);
            }
            return next;
          });

          // Broadcast speaking state over Socket.io
          socket.emit('voice-speaking', {
            roomId: roomId?.trim().toUpperCase(),
            isSpeaking
          });
        }

        animationFrameRef.current = requestAnimationFrame(checkVolume);
      };

      checkVolume();
    } catch (err) {
      console.warn('[Web Audio API] Failed to initialize volume analyzer:', err);
    }
  }, [socket, roomId, isMuted]);

  // Create an RTCPeerConnection for a specific remote peer
  const createPeerConnection = useCallback((targetSocketId) => {
    if (peerConnectionsRef.current.has(targetSocketId)) {
      return peerConnectionsRef.current.get(targetSocketId);
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);

    // Add local audio tracks to the peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    // ICE Candidate handler: send candidate to target peer via Socket.io
    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('voice-ice-candidate', {
          targetSocketId,
          candidate: event.candidate
        });
      }
    };

    // Remote Track handler: play incoming audio stream
    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (!remoteStream) return;

      let audio = remoteAudiosRef.current.get(targetSocketId);
      if (!audio) {
        audio = document.createElement('audio');
        audio.autoplay = true;
        audio.volume = isDeafened ? 0 : 1;
        document.body.appendChild(audio);
        remoteAudiosRef.current.set(targetSocketId, audio);
      }
      audio.srcObject = remoteStream;
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        console.warn(`[WebRTC] Peer connection to ${targetSocketId} state: ${pc.connectionState}`);
      }
    };

    peerConnectionsRef.current.set(targetSocketId, pc);
    return pc;
  }, [socket, isDeafened]);

  // Join Voice Chat
  const joinVoice = useCallback(async () => {
    if (isInVoice || isConnecting || !socket || !roomId) return;
    setIsConnecting(true);
    setVoiceError(null);

    try {
      // 1. Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });

      localStreamRef.current = stream;
      setIsInVoice(true);
      setIsConnecting(false);

      // 2. Start volume analysis
      startVolumeAnalysis(stream);

      // 3. Emit voice join signaling event
      socket.emit('voice-join', { roomId: roomId.trim().toUpperCase() });
    } catch (err) {
      console.error('[WebRTC] Microphone access denied or failed:', err);
      setIsConnecting(false);
      setVoiceError(err.message || 'Microphone access denied. Please allow microphone permissions.');
    }
  }, [isInVoice, isConnecting, socket, roomId, startVolumeAnalysis]);

  // Leave Voice Chat
  const leaveVoice = useCallback(() => {
    if (!isInVoice) return;
    if (socket && roomId) {
      socket.emit('voice-leave', { roomId: roomId.trim().toUpperCase() });
    }
    cleanupVoiceSession();
  }, [isInVoice, socket, roomId, cleanupVoiceSession]);

  // Toggle Mute Local Microphone
  const toggleMute = useCallback(() => {
    if (!localStreamRef.current) return;

    const newMutedState = !isMuted;
    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !newMutedState;
    });

    setIsMuted(newMutedState);

    // If muting, remove local user from speaking set immediately
    if (newMutedState && socket) {
      setSpeakingPeers((prev) => {
        const next = new Set(prev);
        next.delete(socket.id);
        return next;
      });
      socket.emit('voice-speaking', { roomId: roomId.trim().toUpperCase(), isSpeaking: false });
    }

    if (socket) {
      socket.emit('voice-state', {
        roomId: roomId.trim().toUpperCase(),
        isMuted: newMutedState,
        isDeafened
      });
    }
  }, [isMuted, isDeafened, socket, roomId]);

  // Toggle Deafen (Mute all incoming remote audio)
  const toggleDeafen = useCallback(() => {
    const newDeafened = !isDeafened;
    setIsDeafened(newDeafened);

    // Mute/unmute all remote audio elements
    remoteAudiosRef.current.forEach((audio) => {
      audio.volume = newDeafened ? 0 : 1;
    });

    // If deafening, also mute local mic automatically
    if (newDeafened && !isMuted) {
      toggleMute();
    }

    if (socket) {
      socket.emit('voice-state', {
        roomId: roomId.trim().toUpperCase(),
        isMuted,
        isDeafened: newDeafened
      });
    }
  }, [isDeafened, isMuted, toggleMute, socket, roomId]);

  // WebRTC Signaling Socket Listeners
  useEffect(() => {
    if (!socket || !isInVoice) return;

    // 1. Received list of existing voice members -> Initiate WebRTC offers to each
    const handleExistingPeers = async (existingPeers) => {
      setVoicePeers(existingPeers);

      for (const peer of existingPeers) {
        try {
          const pc = createPeerConnection(peer.socketId);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);

          socket.emit('voice-offer', {
            targetSocketId: peer.socketId,
            offer
          });
        } catch (err) {
          console.error(`[WebRTC] Failed to create offer for ${peer.socketId}:`, err);
        }
      }
    };

    // 2. New remote peer joined voice
    const handlePeerJoined = ({ socketId, participant }) => {
      setVoicePeers((prev) => {
        if (prev.some((p) => p.socketId === socketId)) return prev;
        return [...prev, { socketId, participant }];
      });
    };

    // 3. Receive SDP Offer from remote peer -> Respond with SDP Answer
    const handleReceiveOffer = async ({ senderSocketId, offer }) => {
      try {
        const pc = createPeerConnection(senderSocketId);
        await pc.setRemoteDescription(new RTCSessionDescription(offer));

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        socket.emit('voice-answer', {
          targetSocketId: senderSocketId,
          answer
        });
      } catch (err) {
        console.error(`[WebRTC] Failed to handle offer from ${senderSocketId}:`, err);
      }
    };

    // 4. Receive SDP Answer from remote peer
    const handleReceiveAnswer = async ({ senderSocketId, answer }) => {
      try {
        const pc = peerConnectionsRef.current.get(senderSocketId);
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        }
      } catch (err) {
        console.error(`[WebRTC] Failed to handle answer from ${senderSocketId}:`, err);
      }
    };

    // 5. Receive ICE Candidate from remote peer
    const handleReceiveIceCandidate = async ({ senderSocketId, candidate }) => {
      try {
        const pc = peerConnectionsRef.current.get(senderSocketId);
        if (pc) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (err) {
        console.error(`[WebRTC] Failed to add ICE candidate:`, err);
      }
    };

    // 6. Remote peer speaking state update (Green ring trigger)
    const handlePeerSpeaking = ({ socketId, isSpeaking }) => {
      setSpeakingPeers((prev) => {
        const next = new Set(prev);
        if (isSpeaking) {
          next.add(socketId);
        } else {
          next.delete(socketId);
        }
        return next;
      });
    };

    // 7. Remote peer mute / deafen state update
    const handlePeerState = ({ socketId, isMuted: peerMuted, isDeafened: peerDeafened }) => {
      setVoicePeers((prev) =>
        prev.map((p) =>
          p.socketId === socketId ? { ...p, isMuted: peerMuted, isDeafened: peerDeafened } : p
        )
      );
    };

    // 8. Remote peer left voice
    const handlePeerLeft = ({ socketId }) => {
      // Close peer connection
      const pc = peerConnectionsRef.current.get(socketId);
      if (pc) {
        pc.close();
        peerConnectionsRef.current.delete(socketId);
      }

      // Remove audio element
      const audio = remoteAudiosRef.current.get(socketId);
      if (audio) {
        audio.pause();
        audio.remove();
        remoteAudiosRef.current.delete(socketId);
      }

      // Remove from lists
      setVoicePeers((prev) => prev.filter((p) => p.socketId !== socketId));
      setSpeakingPeers((prev) => {
        const next = new Set(prev);
        next.delete(socketId);
        return next;
      });
    };

    socket.on('voice-existing-peers', handleExistingPeers);
    socket.on('voice-peer-joined', handlePeerJoined);
    socket.on('voice-receive-offer', handleReceiveOffer);
    socket.on('voice-receive-answer', handleReceiveAnswer);
    socket.on('voice-receive-ice-candidate', handleReceiveIceCandidate);
    socket.on('voice-peer-speaking', handlePeerSpeaking);
    socket.on('voice-peer-state', handlePeerState);
    socket.on('voice-peer-left', handlePeerLeft);

    return () => {
      socket.off('voice-existing-peers', handleExistingPeers);
      socket.off('voice-peer-joined', handlePeerJoined);
      socket.off('voice-receive-offer', handleReceiveOffer);
      socket.off('voice-receive-answer', handleReceiveAnswer);
      socket.off('voice-receive-ice-candidate', handleReceiveIceCandidate);
      socket.off('voice-peer-speaking', handlePeerSpeaking);
      socket.off('voice-peer-state', handlePeerState);
      socket.off('voice-peer-left', handlePeerLeft);
    };
  }, [socket, isInVoice, createPeerConnection]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      cleanupVoiceSession();
    };
  }, [cleanupVoiceSession]);

  return {
    isInVoice,
    isConnecting,
    isMuted,
    isDeafened,
    voicePeers,
    speakingPeers,
    voiceError,
    joinVoice,
    leaveVoice,
    toggleMute,
    toggleDeafen,
    isUserSpeaking: (socketId) => speakingPeers.has(socketId)
  };
}
