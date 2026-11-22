import React from 'react';
import { Routes, Route, Navigate, useParams, Link } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import { Button } from './components/ui/Button';
import { Badge } from './components/ui/Badge';
import { ArrowLeft, Code2 } from 'lucide-react';

// Protected Route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-zinc-700 border-t-zinc-200 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// Temporary Room transition placeholder (Full Stage 3 IDE will replace this)
function RoomTransition() {
  const { roomId } = useParams();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col justify-between font-sans">
      <header className="h-14 border-b border-zinc-800 px-6 flex items-center justify-between bg-zinc-950/80">
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="text-zinc-400 hover:text-zinc-100 flex items-center gap-1.5 text-xs font-mono">
            <ArrowLeft className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
          <span className="text-zinc-700">/</span>
          <span className="font-mono text-xs font-semibold text-zinc-200">Room #{roomId}</span>
          <Badge variant="outline" className="text-[10px] text-emerald-400">
            Room Code Active
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: user?.avatarColor || '#3b82f6' }}
          />
          <span className="text-xs font-mono text-zinc-300">{user?.name || 'Collaborator'}</span>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-lg mx-auto space-y-4">
        <div className="w-12 h-12 rounded-xl border border-zinc-800 bg-zinc-900 flex items-center justify-center text-emerald-400">
          <Code2 className="w-6 h-6 animate-pulse" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-zinc-100">
            Workspace #{roomId}
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Connected to room session. Ready for Stage 3 CRDT Monaco Editor and Socket.io synchronization.
          </p>
        </div>

        <div className="p-4 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 text-left font-mono text-xs space-y-2">
          <div className="flex justify-between">
            <span className="text-zinc-500">Room Code:</span>
            <span className="text-emerald-400 font-bold">{roomId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">User Session:</span>
            <span className="text-zinc-200">{user?.name || 'Guest'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">Target Stage:</span>
            <span className="text-zinc-300">Stage 3 (Yjs CRDT + Monaco + RBAC)</span>
          </div>
        </div>

        <Link to="/dashboard" className="w-full">
          <Button variant="outline" className="w-full text-xs">
            Return to Dashboard
          </Button>
        </Link>
      </main>

      <footer className="h-10 border-t border-zinc-800/80 px-6 flex items-center justify-between text-[11px] font-mono text-zinc-500">
        <span>Synthex IDE — Stage 2 Complete</span>
        <span>Awaiting Stage 3 Trigger</span>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route path="/room/:roomId" element={<RoomTransition />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
