import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCollaborativeEditor } from '../hooks/useCollaborativeEditor';
import { useVoiceChat } from '../hooks/useVoiceChat';
import CollaborativeEditor from '../components/workspace/CollaborativeEditor';
import RightDrawer from '../components/workspace/RightDrawer';
import SharedTerminal from '../components/workspace/SharedTerminal';
import FileTabBar from '../components/workspace/FileTabBar';
import WebPlayground from '../components/workspace/WebPlayground';
import VoiceControlBar from '../components/workspace/VoiceControlBar';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import {
  ArrowLeft,
  Terminal,
  Globe,
  Copy,
  Check,
  Save,
  Users
} from 'lucide-react';

export default function WorkspacePage() {
  const { roomId } = useParams();
  const { user, loginAsGuest, isAuthenticated, isLoading } = useAuth();

  const [guestAlias, setGuestAlias] = useState('');
  const [isJoiningGuest, setIsJoiningGuest] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-zinc-700 border-t-zinc-200 rounded-full animate-spin"></div>
      </div>
    );
  }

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

  return <WorkspaceIDE roomId={roomId} user={user} />;
}

function WorkspaceIDE({ roomId, user }) {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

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
    activeFile,
    webFilesContent,
    handleEditorMount,
    switchActiveFile,
    sendMessage,
    changeRole,
    saveSnapshot,
    switchMode,
    runCode,
    clearTerminal
  } = useCollaborativeEditor({ roomId, user });

  // P2P Voice Chat hook (WebRTC + Web Audio API)
  const {
    isInVoice,
    isConnecting: isVoiceConnecting,
    isMuted,
    isDeafened,
    voicePeers,
    speakingPeers,
    voiceError,
    joinVoice,
    leaveVoice,
    toggleMute,
    toggleDeafen
  } = useVoiceChat({ socket, roomId, user });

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

        {/* Center Section: Mode & Language Switcher */}
        <div className="hidden md:flex items-center gap-2">
          {isHost ? (
            <div className="flex items-center gap-1.5 p-1 rounded-md border border-zinc-800 bg-zinc-900/60 text-xs font-mono">
              <button
                type="button"
                onClick={() => {
                  switchMode('compiler', currentLanguage, roomMetadata?.webTemplate);
                  switchActiveFile('monaco');
                }}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded transition-colors ${
                  currentMode === 'compiler'
                    ? 'bg-zinc-800 text-zinc-100 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Switch to Local Compiler Mode"
              >
                <Terminal className="w-3 h-3 text-emerald-400" />
                <span>Compiler</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const tmpl = roomMetadata?.webTemplate || 'vanilla';
                  switchMode('webdev', currentLanguage, tmpl);
                  switchActiveFile(tmpl === 'react-tailwind' ? 'appJsx' : 'html');
                }}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded transition-colors ${
                  currentMode === 'webdev'
                    ? 'bg-zinc-800 text-zinc-100 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Switch to Live Web Playground"
              >
                <Globe className="w-3 h-3 text-cyan-400" />
                <span>Playground</span>
              </button>

              {currentMode === 'compiler' ? (
                <select
                  value={currentLanguage}
                  onChange={(e) => switchMode('compiler', e.target.value, roomMetadata?.webTemplate)}
                  className="bg-zinc-950 border border-zinc-800 text-[11px] rounded px-1.5 py-0.5 text-zinc-300 focus:outline-none cursor-pointer"
                  title="Switch Compiler Language (Host)"
                >
                  <option value="python">Python 3</option>
                  <option value="java">Java</option>
                  <option value="cpp">C++</option>
                  <option value="c">C</option>
                </select>
              ) : (
                <select
                  value={roomMetadata?.webTemplate || 'vanilla'}
                  onChange={(e) => {
                    const tmpl = e.target.value;
                    switchMode('webdev', currentLanguage, tmpl);
                    switchActiveFile(tmpl === 'react-tailwind' ? 'appJsx' : 'html');
                  }}
                  className="bg-zinc-950 border border-zinc-800 text-[11px] rounded px-1.5 py-0.5 text-zinc-300 focus:outline-none cursor-pointer"
                  title="Switch Web Template (Host)"
                >
                  <option value="vanilla">Vanilla (HTML/CSS/JS)</option>
                  <option value="react-tailwind">React + Tailwind</option>
                </select>
              )}
            </div>
          ) : (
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
          )}

          {/* Connection pulse badge */}
          <span
            className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400' : 'bg-amber-400 animate-ping'}`}
            title={isConnected ? 'Real-time WebSocket connected' : 'Connecting to room...'}
          />
        </div>

        {/* Right Section: Avatars, Voice controls, Save Snapshot, Drawer Toggle */}
        <div className="flex items-center gap-2.5">
          {/* Active Participant Avatars with dynamic Active-Speaker green rings */}
          <div className="hidden lg:flex items-center -space-x-1.5 overflow-hidden">
            {participants.slice(0, 4).map((p) => {
              const speaking = speakingPeers.has(p.socketId);
              return (
                <div
                  key={p.socketId}
                  className={`inline-flex h-6 w-6 rounded-full text-[10px] font-mono font-bold text-white items-center justify-center shrink-0 border border-zinc-950 transition-all ${
                    speaking
                      ? 'ring-2 ring-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
                      : 'ring-1 ring-zinc-800'
                  }`}
                  style={{ backgroundColor: p.avatarColor || '#3b82f6' }}
                  title={`${p.name} (${p.role})${speaking ? ' — Speaking' : ''}`}
                >
                  {p.name.slice(0, 2).toUpperCase()}
                </div>
              );
            })}
            {participants.length > 4 && (
              <div className="inline-flex h-6 w-6 rounded-full bg-zinc-800 text-[10px] font-mono text-zinc-400 items-center justify-center border border-zinc-950">
                +{participants.length - 4}
              </div>
            )}
          </div>

          {/* P2P Voice Chat Control Bar */}
          <VoiceControlBar
            isInVoice={isInVoice}
            isConnecting={isVoiceConnecting}
            isMuted={isMuted}
            isDeafened={isDeafened}
            voicePeers={voicePeers}
            voiceError={voiceError}
            onJoinVoice={joinVoice}
            onLeaveVoice={leaveVoice}
            onToggleMute={toggleMute}
            onToggleDeafen={toggleDeafen}
          />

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

      {/* Main Workspace Body: Editor Canvas + Live Preview (if webdev) + Collapsible Right Drawer */}
      <div className="flex-1 flex overflow-hidden">
        {/* Main Editor Viewport */}
        <main className="flex-1 h-full flex flex-col overflow-hidden relative">
          {/* File Tab Bar with multi-file switcher & role indicator */}
          <FileTabBar
            mode={currentMode}
            language={currentLanguage}
            webTemplate={roomMetadata?.webTemplate || 'vanilla'}
            activeFile={activeFile}
            onSelectFile={switchActiveFile}
            myRole={myRole}
            isHost={isHost}
          />

          {/* Split Container: Editor on Left, Live Preview on Right if webdev */}
          <div className="flex-1 flex overflow-hidden">
            {/* Monaco Editor Canvas */}
            <div
              className={`h-full relative overflow-hidden transition-all duration-150 ${
                currentMode === 'webdev' ? 'w-1/2' : 'w-full'
              }`}
            >
              <CollaborativeEditor
                language={
                  currentMode === 'compiler'
                    ? currentLanguage
                    : activeFile === 'html'
                    ? 'html'
                    : activeFile === 'css' || activeFile === 'indexCss'
                    ? 'css'
                    : 'javascript'
                }
                isViewer={isViewer}
                onMount={handleEditorMount}
                socket={socket}
              />
            </div>

            {/* Live Web Playground Preview Pane (Mode B: Web Dev) */}
            {currentMode === 'webdev' && (
              <div className="w-1/2 h-full overflow-hidden">
                <WebPlayground
                  template={roomMetadata?.webTemplate || 'vanilla'}
                  files={webFilesContent}
                />
              </div>
            )}
          </div>

          {/* Shared Room Terminal (Mode A: Compiler Mode) */}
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
          speakingPeers={speakingPeers}
          voicePeers={voicePeers}
          isInVoice={isInVoice}
        />
      </div>
    </div>
  );
}
