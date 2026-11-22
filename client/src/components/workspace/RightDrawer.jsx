import React, { useState, useRef, useEffect } from 'react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import {
  Users,
  MessageSquare,
  Shield,
  Edit3,
  Eye,
  Send,
  X,
  Sparkles
} from 'lucide-react';

export default function RightDrawer({
  isOpen,
  onClose,
  participants = [],
  chatMessages = [],
  onSendMessage,
  onChangeRole,
  isHost = false,
  currentSocketId,
  currentUserId,
  speakingPeers = new Set(),
  voicePeers = [],
  isInVoice = false
}) {
  const [activeTab, setActiveTab] = useState('participants'); // 'participants' | 'chat'
  const [chatInput, setChatInput] = useState('');
  const chatScrollRef = useRef(null);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (activeTab === 'chat' && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, activeTab]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendMessage(chatInput.trim());
    setChatInput('');
  };

  if (!isOpen) return null;

  return (
    <aside className="w-80 h-full border-l border-zinc-800 bg-zinc-950 flex flex-col shrink-0 z-30 select-none">
      {/* Drawer Header Tabs */}
      <div className="h-12 border-b border-zinc-800 px-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('participants')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'participants'
                ? 'bg-zinc-800 text-zinc-50'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Peers ({participants.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'chat'
                ? 'bg-zinc-800 text-zinc-50'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat</span>
            {chatMessages.length > 0 && (
              <span className="text-[10px] font-mono px-1 rounded-full bg-zinc-800 text-zinc-300">
                {chatMessages.length}
              </span>
            )}
          </button>
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded text-zinc-400 hover:text-zinc-50 hover:bg-zinc-900 transition-colors"
          title="Close drawer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tab 1: Participants Panel */}
      {activeTab === 'participants' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
            <span>ACTIVE COLLABORATORS</span>
            <span>{participants.length} ONLINE</span>
          </div>

          <div className="space-y-2">
            {participants.map((p) => {
              const isMe = p.socketId === currentSocketId;
              const isTargetHost = p.role === 'host';
              const isSpeaking = speakingPeers.has(p.socketId);
              const inVoice = voicePeers.some((vp) => vp.socketId === p.socketId) || (isMe && isInVoice);

              return (
                <div
                  key={p.socketId}
                  className="p-2.5 rounded-lg border border-zinc-800/80 bg-zinc-900/40 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      {/* Avatar Dot with Active-Speaker Glow Ring */}
                      <div
                        className={`w-3.5 h-3.5 rounded-full shrink-0 transition-all ${
                          isSpeaking
                            ? 'ring-2 ring-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.7)] scale-110'
                            : inVoice
                            ? 'ring-1 ring-emerald-500/40'
                            : ''
                        }`}
                        style={{ backgroundColor: p.avatarColor || '#3b82f6' }}
                      />
                      <span className="text-xs font-medium text-zinc-200 truncate flex items-center gap-1.5">
                        <span>{p.name}</span>
                        {isMe && <span className="text-zinc-500 font-mono text-[10px]">(You)</span>}
                        {isSpeaking && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                        )}
                      </span>
                    </div>

                    {/* Role Badge */}
                    <div className="shrink-0">
                      {isTargetHost ? (
                        <Badge variant="accent" className="text-[10px] py-0 px-1.5 flex items-center gap-1">
                          <Shield className="w-2.5 h-2.5" />
                          Host
                        </Badge>
                      ) : p.role === 'viewer' ? (
                        <Badge variant="warning" className="text-[10px] py-0 px-1.5 flex items-center gap-1">
                          <Eye className="w-2.5 h-2.5" />
                          Viewer
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] py-0 px-1.5 flex items-center gap-1 text-blue-400 border-blue-900/40">
                          <Edit3 className="w-2.5 h-2.5" />
                          Editor
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Host RBAC Controls: Toggle Editor / Viewer */}
                  {isHost && !isTargetHost && (
                    <div className="pt-2 border-t border-zinc-800/60 flex items-center justify-between text-[11px]">
                      <span className="text-zinc-500 font-mono">Permission:</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onChangeRole(p.socketId, 'editor')}
                          className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                            p.role === 'editor'
                              ? 'bg-zinc-800 text-zinc-50 font-semibold'
                              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                          }`}
                        >
                          Editor
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeRole(p.socketId, 'viewer')}
                          className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                            p.role === 'viewer'
                              ? 'bg-amber-950/80 text-amber-300 font-semibold'
                              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                          }`}
                        >
                          Viewer
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-3 rounded-lg border border-zinc-800/60 bg-zinc-900/20 text-[11px] text-zinc-500 leading-relaxed font-mono">
            Host has full permissions to toggle participant write access and save snapshots to MongoDB.
          </div>
        </div>
      )}

      {/* Tab 2: Room Chat Panel */}
      {activeTab === 'chat' && (
        <div className="flex-1 flex flex-col h-[calc(100%-48px)] overflow-hidden">
          {/* Messages list */}
          <div
            ref={chatScrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 font-sans select-text"
          >
            {chatMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 space-y-2 py-10">
                <MessageSquare className="w-8 h-8 opacity-40" />
                <p className="text-xs">No messages yet.</p>
                <p className="text-[11px] font-mono text-zinc-600">Messages are saved to room history.</p>
              </div>
            ) : (
              chatMessages.map((msg, idx) => {
                const isMe = msg.senderId === currentUserId || msg.senderId === currentSocketId;

                return (
                  <div
                    key={idx}
                    className={`flex flex-col space-y-1 ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: msg.avatarColor || '#3b82f6' }}
                      />
                      <span className="font-medium text-zinc-300">{msg.senderName}</span>
                      <span className="text-zinc-600">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <div
                      className={`px-3 py-2 rounded-lg text-xs max-w-[85%] leading-relaxed break-words ${
                        isMe
                          ? 'bg-zinc-800 text-zinc-100 border border-zinc-700/60'
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-200'
                      }`}
                    >
                      {msg.message}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Chat Input form */}
          <form
            onSubmit={handleSend}
            className="p-3 border-t border-zinc-800 bg-zinc-950 flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Type message..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 h-9 px-3 rounded-md border border-zinc-800 bg-zinc-900/60 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-400"
            />
            <Button
              type="submit"
              size="sm"
              disabled={!chatInput.trim()}
              className="h-9 w-9 p-0 bg-zinc-50 text-zinc-950 hover:bg-zinc-200 shrink-0"
              title="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>
        </div>
      )}
    </aside>
  );
}
