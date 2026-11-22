import React from 'react';
import { Button } from '../ui/Button';
import {
  Mic,
  MicOff,
  Headphones,
  PhoneCall,
  PhoneOff,
  Radio,
  Loader2,
  AlertCircle
} from 'lucide-react';

export default function VoiceControlBar({
  isInVoice,
  isConnecting,
  isMuted,
  isDeafened,
  voicePeers = [],
  voiceError,
  onJoinVoice,
  onLeaveVoice,
  onToggleMute,
  onToggleDeafen
}) {
  return (
    <div className="flex items-center gap-1.5">
      {voiceError && (
        <div
          className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded border border-red-900/60 bg-red-950/80 text-red-300 text-[10px] font-mono animate-fade-in"
          title={voiceError}
        >
          <AlertCircle className="w-3 h-3 text-red-400 shrink-0" />
          <span className="truncate max-w-[140px]">Mic Access Error</span>
        </div>
      )}

      {!isInVoice ? (
        <button
          type="button"
          onClick={onJoinVoice}
          disabled={isConnecting}
          className="h-7 px-2.5 rounded-md border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800 text-zinc-300 hover:text-zinc-50 flex items-center gap-1.5 text-xs font-mono transition-colors group"
          title="Connect to Peer-to-Peer Voice Mesh"
        >
          {isConnecting ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin text-zinc-400" />
              <span>Connecting</span>
            </>
          ) : (
            <>
              <PhoneCall className="w-3 h-3 text-emerald-400 group-hover:scale-105 transition-transform" />
              <span>Join Voice</span>
              {voicePeers.length > 0 && (
                <span className="text-[10px] px-1 rounded-full bg-emerald-950 border border-emerald-900 text-emerald-400">
                  {voicePeers.length}
                </span>
              )}
            </>
          )}
        </button>
      ) : (
        <div className="flex items-center gap-1 p-0.5 rounded-md border border-zinc-800 bg-zinc-950 font-mono text-xs">
          {/* Active Voice Status Pill */}
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded text-emerald-400 bg-emerald-950/40 text-[11px]">
            <Radio className="w-3 h-3 animate-pulse" />
            <span className="hidden sm:inline">Voice</span>
            <span>({voicePeers.length + 1})</span>
          </div>

          {/* Mute Microphone Toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            className={`p-1.5 rounded transition-colors ${
              isMuted
                ? 'bg-red-950/80 text-red-400 border border-red-900/60'
                : 'text-zinc-300 hover:text-zinc-50 hover:bg-zinc-900'
            }`}
            title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
          >
            {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          </button>

          {/* Deafen Audio Toggle */}
          <button
            type="button"
            onClick={onToggleDeafen}
            className={`p-1.5 rounded transition-colors ${
              isDeafened
                ? 'bg-amber-950/80 text-amber-400 border border-amber-900/60'
                : 'text-zinc-300 hover:text-zinc-50 hover:bg-zinc-900'
            }`}
            title={isDeafened ? 'Undeafen Audio' : 'Deafen Incoming Audio'}
          >
            <Headphones className={`w-3.5 h-3.5 ${isDeafened ? 'line-through opacity-75' : ''}`} />
          </button>

          {/* Leave Voice Button */}
          <button
            type="button"
            onClick={onLeaveVoice}
            className="p-1.5 rounded text-zinc-400 hover:text-red-400 hover:bg-red-950/40 transition-colors"
            title="Disconnect Voice"
          >
            <PhoneOff className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
