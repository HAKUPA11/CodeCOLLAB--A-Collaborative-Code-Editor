import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCollaborativeEditor } from '../hooks/useCollaborativeEditor';
import CollaborativeEditor from '../components/workspace/CollaborativeEditor';
import RightDrawer from '../components/workspace/RightDrawer';
import SharedTerminal from '../components/workspace/SharedTerminal';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import {
  ArrowLeft,
  Terminal,
  Globe,
  Copy,
  Check,
  Save,
  MessageSquare,
  Users,
  Mic,
  MicOff,
  Headphones,
  Radio,
  Play,
  RotateCcw
} from 'lucide-react';

export default function WorkspacePage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user, loginAsGuest, isAuthenticated } = useAuth();

  const [drawerOpen, setDrawerOpen] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [guestAlias, setGuestAlias] = useState('');
  const [isJoiningGuest, setIsJoiningGuest] = useState(false);

  // If visitor is not authenticated, prompt for guest alias
  if (!isAuthenticated || !user) {
    const handleQuickGuest = async (e) => {
      e?.preventDefault();
      setIsJoiningGuest(true);
      await loginAsGuest(guestAlias);
      setIsJoiningGuest(false);
    };

    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-4 backdrop-blur-md shadow-2xl">
          <div className="text-center space-y-1">
            <div className="w-9 h-9 rounded bg-zinc-50 text-zinc-950 font-mono font-bold text-sm flex items-center justify-center mx-auto mb-3">
              S
            </div>
            <h2 className="text-lg font-bold tracking-tight text-zinc-100">
              Join Workspace #{roomId?.toUpperCase()}
            </h2>
            <p className="text-xs text-zinc-400">
              Enter your display name to start coding with your peers in real-time.
            </p>
          </div>

          <form onSubmit={handleQuickGuest} className="space-y-3">
            <input
              type="text"
              placeholder="Your name (e.g. Maya)"
              value={guestAlias}
              onChange={(e) => setGuestAlias(e.target.value)}
              className="w-full h-9 px-3 rounded-md border border-zinc-800 bg-zinc-950 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-400"
              autoFocus
            />
            <Button
              type="submit"
              isLoading={isJoiningGuest}
              className="w-full bg-zinc-50 text-zinc-950 hover:bg-zinc-200 text-xs font-medium"
            >
              Enter Workspace
            </Button>
          </form>

          <p className="text-center text-[11px] text-zinc-500 font-mono">
            Or{' '}
            <Link to="/login" className="text-zinc-300 underline underline-offset-2">
              sign in to an existing account
            </Link>
          </p>
        </div>
      </div>
    );
  }

  // Collaborative editor hook
  const {
    socket,
    isConnected,
    participants,
    myRole,
    isHost,
    isViewer,
    chatMessages,
    roomMetadata,
    isSaving,
    lastSaved,
    isExecuting,
    executingRunner,
    terminalOutput,
    handleEditorMount,
    sendMessage,
    changeRole,
    saveSnapshot,
    switchMode,
    runCode,
    clearTerminal
  } = useCollaborativeEditor({ roomId, user });

  // Copy room code to clipboard
  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomId.toUpperCase());
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const currentLanguage = roomMetadata?.language || 'python';
  const currentMode = roomMetadata?.mode || 'compiler';

  return (
    <div className="h-screen w-screen bg-zinc-950 text-zinc-50 flex flex-col overflow-hidden font-sans select-none">
      {/* Top IDE Chrome Navbar (h-12 border-b border-zinc-800) */}
      <header className="h-12 border-b border-zinc-800 bg-zinc-950 px-3 sm:px-4 flex items-center justify-between shrink-0 z-40">
        {/* Left Section: Back link, Room Title & 6-char Code Pill */}
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors"
            title="Return to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-xs sm:text-sm tracking-tight text-zinc-100 truncate max-w-[140px] sm:max-w-[220px]">
              {roomMetadata?.name || 'Workspace'}
            </span>

            {/* Click to copy 6-char code */}
            <button
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 text-zinc-300 hover:text-zinc-50 font-mono text-[11px] transition-colors"
              title="Copy Room Code"
            >
              <span className="text-zinc-500">#</span>
              <span>{roomId?.toUpperCase()}</span>
              {copiedCode ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3 text-zinc-500" />
              )}
            </button>
          </div>
        </div>

        {/* Center Section: Mode & Language Info */}
        <div className="hidden md:flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-900/60 text-xs font-mono">
            {currentMode === 'compiler' ? (
              <>
                <Terminal className="w-3 h-3 text-emerald-400" />
                <span className="text-zinc-300 uppercase">{currentLanguage}</span>
                <span className="text-zinc-600">|</span>
                <span className="text-zinc-500 text-[11px]">Local Runner</span>
              </>
            ) : (
              <>
                <Globe className="w-3 h-3 text-cyan-400" />
                <span className="text-zinc-300 uppercase">{roomMetadata?.webTemplate || 'VANILLA'}</span>
                <span className="text-zinc-600">|</span>
                <span className="text-zinc-500 text-[11px]">Playground</span>
              </>
            )}
          </div>

          {/* Connection pulse badge */}
          <span
            className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400' : 'bg-amber-400 animate-ping'}`}
            title={isConnected ? 'Real-time WebSocket connected' : 'Connecting to room...'}
          />
        </div>

        {/* Right Section: Avatars, Voice controls, Save Snapshot, Drawer Toggle */}
        <div className="flex items-center gap-2.5">
          {/* Active Voice / Participant Avatars row with active-speaker rings */}
          <div className="hidden lg:flex items-center -space-x-1.5 overflow-hidden">
            {participants.slice(0, 4).map((p) => (
              <div
                key={p.socketId}
                className="inline-block h-6 w-6 rounded-full ring-2 ring-emerald-500/80 bg-zinc-900 text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0 border border-zinc-950"
                style={{ backgroundColor: p.avatarColor || '#3b82f6' }}
                title={`${p.name} (${p.role})`}
              >
                {p.name.slice(0, 2).toUpperCase()}
              </div>
            ))}
            {participants.length > 4 && (
              <div className="inline-block h-6 w-6 rounded-full bg-zinc-800 text-[10px] font-mono text-zinc-400 flex items-center justify-center border border-zinc-950">
                +{participants.length - 4}
              </div>
            )}
          </div>

          {/* Manual Save Snapshot CTA */}
          <Button
            variant="outline"
            size="sm"
            onClick={saveSnapshot}
            disabled={isSaving}
            className="h-7 px-2.5 text-xs border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800 text-zinc-300 flex items-center gap-1.5"
            title="Save Snapshot to MongoDB"
          >
            <Save className={`w-3 h-3 ${isSaving ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline-block">
              {isSaving ? 'Saving...' : lastSaved ? 'Saved' : 'Snapshot'}
            </span>
          </Button>

          {/* Drawer Toggle */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDrawerOpen((prev) => !prev)}
            className={`h-7 px-2.5 text-xs border-zinc-800 ${
              drawerOpen ? 'bg-zinc-800 text-zinc-100' : 'bg-zinc-900/40 text-zinc-400'
            } flex items-center gap-1.5`}
            title="Toggle Right Drawer"
          >
            <Users className="w-3.5 h-3.5" />
            <span className="font-mono text-xs">{participants.length}</span>
          </Button>
        </div>
      </header>

      {/* Main Workspace Body: Editor Canvas + Collapsible Right Drawer */}
      <div className="flex-1 flex overflow-hidden">
        {/* Monaco Collaborative Editor Viewport */}
        <main className="flex-1 h-full flex flex-col overflow-hidden relative">
          {/* Sub-toolbar */}
          <div className="h-9 border-b border-zinc-800/80 bg-zinc-950/90 px-4 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-3">
              <span className="text-zinc-400 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                {currentMode === 'compiler' ? (
                  isHost ? (
                    <select
                      value={currentLanguage}
                      onChange={(e) => switchMode('compiler', e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 rounded px-1.5 py-0.5 text-xs text-zinc-200 focus:outline-none cursor-pointer"
                      title="Switch language (Host)"
                    >
                      <option value="python">main.py (Python 3)</option>
                      <option value="java">Main.java (Java)</option>
                      <option value="cpp">main.cpp (C++)</option>
                      <option value="c">main.c (C)</option>
                    </select>
                  ) : (
                    <span>
                      main.{currentLanguage === 'python' ? 'py' : currentLanguage === 'cpp' ? 'cpp' : currentLanguage === 'java' ? 'java' : 'c'}
                    </span>
                  )
                ) : (
                  <span>index.html</span>
                )}
              </span>
              <span className="text-zinc-600">|</span>
              <span className="text-zinc-500 text-[11px]">
                Yjs CRDT Active ({participants.length} peer{participants.length === 1 ? '' : 's'})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={myRole === 'host' ? 'accent' : myRole === 'viewer' ? 'warning' : 'default'} className="text-[10px] py-0 px-1.5">
                {myRole.toUpperCase()}
              </Badge>
            </div>
          </div>

          {/* Editor Container */}
          <div className="flex-1 w-full h-full relative overflow-hidden">
            <CollaborativeEditor
              language={currentLanguage}
              isViewer={isViewer}
              onMount={handleEditorMount}
              socket={socket}
            />
          </div>

          {/* Shared Room Terminal (Compiler Mode) */}
          {currentMode === 'compiler' && (
            <SharedTerminal
              language={currentLanguage}
              isExecuting={isExecuting}
              executingRunner={executingRunner}
              terminalOutput={terminalOutput}
              onRunCode={runCode}
              onClearTerminal={clearTerminal}
              isViewer={isViewer}
            />
          )}
        </main>

        {/* Collapsible Right Drawer: Peers & Chat */}
        <RightDrawer
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          participants={participants}
          chatMessages={chatMessages}
          onSendMessage={sendMessage}
          onChangeRole={changeRole}
          isHost={isHost}
          currentSocketId={socket?.id}
          currentUserId={user?._id}
        />
      </div>
    </div>
  );
}
