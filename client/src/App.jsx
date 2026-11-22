import React from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import { Button } from './components/ui/Button';
import { Badge } from './components/ui/Badge';
import { Terminal, Users, Code, Sparkles, LogOut, LayoutDashboard } from 'lucide-react';

// Temporary Stage 1 preview component for home and dashboard (will be expanded in Stage 2)
function StageOneOverview() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Stage 1 Header */}
      <header className="h-14 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-40 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded bg-zinc-50 flex items-center justify-center text-zinc-950 font-mono text-xs font-bold">
            S
          </div>
          <span className="font-semibold text-sm tracking-tight text-zinc-50">Synthex</span>
          <Badge variant="outline" className="hidden sm:inline-flex text-[11px]">
            Stage 1 Active
          </Badge>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-900/50">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: user?.avatarColor || '#3b82f6' }}
                />
                <span className="text-xs font-mono text-zinc-300">
                  {user?.name} {user?.isGuest && '(Guest)'}
                </span>
              </div>
              <Button variant="ghost" size="sm" onClick={logout}>
                <LogOut className="h-3.5 w-3.5 mr-1" />
                Sign Out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button variant="outline" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm">
                  Get Started
                </Button>
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero & Stage 1 Status */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-900/50 bg-emerald-950/30 text-emerald-400 text-xs font-mono mb-6">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          Stage 1 Complete: Architecture, Mongoose Schemas & Dual Auth
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-zinc-50 max-w-2xl">
          Real-Time Collaborative Code Editor & Voice Studio
        </h1>
        <p className="mt-4 text-base text-zinc-400 max-w-xl">
          100% MERN stack without third-party services. Equipped with local multi-language compilation, Yjs CRDT synchronization, and native WebRTC peer-to-peer voice chat.
        </p>

        {/* Auth status display card */}
        <div className="mt-8 w-full max-w-md p-5 rounded-xl border border-zinc-800 bg-zinc-900/40 text-left space-y-3">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
            <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider">Auth Session State</span>
            <Badge variant={isAuthenticated ? 'success' : 'default'}>
              {isAuthenticated ? (user?.isGuest ? 'Guest Session' : 'Registered User') : 'Not Signed In'}
            </Badge>
          </div>

          {isAuthenticated ? (
            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-zinc-500">Name:</span>
                <span className="text-zinc-200">{user?.name}</span>
              </div>
              {user?.email && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">Email:</span>
                  <span className="text-zinc-200">{user?.email}</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Cursor Color:</span>
                <span className="flex items-center gap-1.5 text-zinc-200">
                  <span
                    className="w-3 h-3 rounded-full border border-zinc-700"
                    style={{ backgroundColor: user?.avatarColor }}
                  />
                  {user?.avatarColor}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Mode:</span>
                <span className="text-zinc-200">{user?.isGuest ? 'Ephemeral Guest' : 'Persistent MongoDB'}</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-400">
              Test the authentication system by creating an account, signing in, or testing instant one-click Guest entry.
            </p>
          )}

          <div className="pt-2 flex gap-2">
            {!isAuthenticated ? (
              <>
                <Link to="/login" className="flex-1">
                  <Button variant="outline" className="w-full text-xs">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" className="flex-1">
                  <Button className="w-full text-xs">
                    Register
                  </Button>
                </Link>
              </>
            ) : (
              <Button variant="outline" className="w-full text-xs" onClick={logout}>
                Sign Out / Switch Session
              </Button>
            )}
          </div>
        </div>

        {/* Bento grid preview for the 6 stages */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full text-left">
          <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/30 space-y-2">
            <div className="flex items-center gap-2 text-zinc-200 font-medium text-sm">
              <span className="w-5 h-5 rounded bg-emerald-950 border border-emerald-800/80 text-emerald-400 flex items-center justify-center text-xs font-mono">1</span>
              Architecture & Dual Auth
            </div>
            <p className="text-xs text-zinc-400">
              MERN folder structure, MongoDB User/Room schemas, JWT tokens + guest sessions, and shadcn/ui zinc primitives.
            </p>
            <div className="text-[11px] font-mono text-emerald-400 font-medium">✓ Ready</div>
          </div>

          <div className="p-4 rounded-lg border border-zinc-800/70 bg-zinc-900/10 space-y-2 opacity-80">
            <div className="flex items-center gap-2 text-zinc-200 font-medium text-sm">
              <span className="w-5 h-5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 flex items-center justify-center text-xs font-mono">2</span>
              Landing & Dashboard
            </div>
            <p className="text-xs text-zinc-500">
              Minimalist SaaS landing page, room creation dialog, 6-char room code joiner, and saved MongoDB workspaces.
            </p>
            <div className="text-[11px] font-mono text-zinc-500">Next Stage</div>
          </div>

          <div className="p-4 rounded-lg border border-zinc-800/70 bg-zinc-900/10 space-y-2 opacity-80">
            <div className="flex items-center gap-2 text-zinc-200 font-medium text-sm">
              <span className="w-5 h-5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 flex items-center justify-center text-xs font-mono">3-6</span>
              CRDT, Runner & Voice
            </div>
            <p className="text-xs text-zinc-500">
              Yjs + Monaco named cursors, child_process runner (Python/Java/C/C++), live webdev playground, and WebRTC voice.
            </p>
            <div className="text-[11px] font-mono text-zinc-500">Stages 3 to 6</div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StageOneOverview />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<StageOneOverview />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
