import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/Dialog';
import CreateRoomDialog from '../components/CreateRoomDialog';
import JoinRoomDialog from '../components/JoinRoomDialog';
import {
  Plus,
  Terminal,
  Globe,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Search,
  RefreshCw,
  LogOut,
  Hash,
  AlertTriangle,
  FolderCode
} from 'lucide-react';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout, isGuest } = useAuth();

  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'compiler' | 'webdev'

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Quick Join Input
  const [quickCode, setQuickCode] = useState('');
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  // Fetch workspaces from MongoDB
  const fetchRooms = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params = {};
      if (isGuest && user?.name) {
        params.guestName = user.name;
      }
      const res = await api.get('/api/rooms', { params });
      if (res.data.success) {
        setRooms(res.data.rooms || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load workspaces');
    } finally {
      setIsLoading(false);
    }
  }, [isGuest, user?.name]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  // Copy room code to clipboard
  const handleCopyCode = (e, code) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopiedCodeId(code);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  // Quick join handler
  const handleQuickJoin = (e) => {
    e.preventDefault();
    const clean = quickCode.trim().toUpperCase();
    if (clean.length === 6) {
      navigate(`/room/${clean}`);
    }
  };

  // Confirm delete handler
  const confirmDelete = async () => {
    if (!roomToDelete) return;
    setIsDeleting(true);
    try {
      await api.delete(`/api/rooms/${roomToDelete.roomId}`, {
        data: { guestName: user?.name }
      });
      setRooms((prev) => prev.filter((r) => r.roomId !== roomToDelete.roomId));
      setDeleteModalOpen(false);
      setRoomToDelete(null);
    } catch (err) {
      setError(err.message || 'Failed to delete workspace');
    } finally {
      setIsDeleting(false);
    }
  };

  // Check if current user is host
  const isUserHost = (room) => {
    if (!user) return false;
    if (user.isGuest) {
      return room.hostGuestName === user.name || (!room.hostId && !room.hostGuestName);
    }
    return room.hostId?._id === user._id || room.hostId === user._id;
  };

  // Filtered rooms
  const filteredRooms = rooms.filter((room) => {
    const matchesTab =
      activeTab === 'all' ||
      (activeTab === 'compiler' && room.mode === 'compiler') ||
      (activeTab === 'webdev' && room.mode === 'webdev');

    const matchesSearch =
      room.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.roomId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (room.language && room.language.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesTab && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans selection:bg-zinc-800">
      {/* Top Navigation */}
      <header className="h-14 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-40 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-6 h-6 rounded bg-zinc-50 flex items-center justify-center text-zinc-950 font-mono text-xs font-bold transition-transform group-hover:scale-95">
                S
              </div>
              <span className="font-semibold text-sm tracking-tight text-zinc-100">Synthex</span>
            </Link>
            <span className="text-zinc-600">/</span>
            <span className="text-xs font-medium text-zinc-400">Dashboard</span>
          </div>

          {/* User profile & actions */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-900/60">
              <div
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: user?.avatarColor || '#3b82f6' }}
              />
              <span className="text-xs font-mono font-medium text-zinc-200 truncate max-w-[120px]">
                {user?.name || 'User'}
              </span>
              <Badge variant={isGuest ? 'warning' : 'outline'} className="text-[10px] py-0 px-1.5 ml-1">
                {isGuest ? 'Guest' : 'Member'}
              </Badge>
            </div>

            <Button variant="ghost" size="sm" onClick={logout} className="text-xs text-zinc-400 hover:text-zinc-200">
              <LogOut className="w-3.5 h-3.5 mr-1" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Top Hero / Welcome Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
              Workspaces & Projects
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Create, join, and collaborate in real-time online workspaces.
            </p>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setJoinOpen(true)}
              className="text-xs border-zinc-800 bg-zinc-900/40 text-zinc-300 hover:text-zinc-50"
            >
              <Hash className="w-3.5 h-3.5 mr-1.5 text-zinc-400" />
              Join via Code
            </Button>
            <Button
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200 text-xs font-medium"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              New Workspace
            </Button>
          </div>
        </div>

        {/* Quick Join Input + Search & Filter Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg border border-zinc-800 bg-zinc-950 w-fit">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'all'
                  ? 'bg-zinc-800 text-zinc-50 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              All ({rooms.length})
            </button>
            <button
              onClick={() => setActiveTab('compiler')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === 'compiler'
                  ? 'bg-zinc-800 text-zinc-50 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Terminal className="w-3 h-3 text-emerald-400" />
              Compiler
            </button>
            <button
              onClick={() => setActiveTab('webdev')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === 'webdev'
                  ? 'bg-zinc-800 text-zinc-50 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Globe className="w-3 h-3 text-cyan-400" />
              Web Dev
            </button>
          </div>

          {/* Quick Search & Join Form */}
          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search workspaces..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 pl-8 pr-3 w-full rounded-md border border-zinc-800 bg-zinc-950 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-400"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchRooms}
              disabled={isLoading}
              className="h-8 w-8 p-0 border-zinc-800 text-zinc-400 hover:text-zinc-100"
              title="Refresh workspaces"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 rounded-lg border border-red-900/50 bg-red-950/30 text-xs text-red-300 font-mono">
            {error}
          </div>
        )}

        {/* Workspaces List / Cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 rounded-xl border border-zinc-800/60 bg-zinc-900/20 p-5 animate-pulse flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="h-4 bg-zinc-800 rounded w-2/3"></div>
                  <div className="h-3 bg-zinc-800/60 rounded w-1/3"></div>
                </div>
                <div className="h-8 bg-zinc-800/40 rounded"></div>
              </div>
            ))}
          </div>
        ) : filteredRooms.length === 0 ? (
          /* Empty State */
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/20 p-12 text-center max-w-md mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full border border-zinc-800 bg-zinc-900 flex items-center justify-center mx-auto text-zinc-400">
              <FolderCode className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-zinc-100">
                {searchQuery ? 'No matching workspaces' : 'No workspaces yet'}
              </h3>
              <p className="text-xs text-zinc-400">
                {searchQuery
                  ? `No workspaces found matching "${searchQuery}".`
                  : 'Create a new real-time workspace or join an existing session.'}
              </p>
            </div>
            <div className="pt-2 flex justify-center gap-2">
              <Button
                size="sm"
                onClick={() => setCreateOpen(true)}
                className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200 text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Create Workspace
              </Button>
            </div>
          </div>
        ) : (
          /* Workspace Cards Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRooms.map((room) => {
              const isHost = isUserHost(room);

              return (
                <div
                  key={room.roomId}
                  onClick={() => navigate(`/room/${room.roomId}`)}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 hover:bg-zinc-900/50 transition-all p-5 flex flex-col justify-between cursor-pointer group shadow-sm"
                >
                  <div className="space-y-3">
                    {/* Top Row: Mode badge & Copy Room Code */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {room.mode === 'compiler' ? (
                          <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-900/50 bg-emerald-950/20">
                            <Terminal className="w-2.5 h-2.5 mr-1" />
                            {room.language?.toUpperCase() || 'PYTHON'}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] text-cyan-400 border-cyan-900/50 bg-cyan-950/20">
                            <Globe className="w-2.5 h-2.5 mr-1" />
                            {room.webTemplate === 'react-tailwind' ? 'REACT + TW' : 'VANILLA WEB'}
                          </Badge>
                        )}
                        {isHost && (
                          <Badge variant="default" className="text-[10px] text-zinc-400 border-zinc-800">
                            Host
                          </Badge>
                        )}
                      </div>

                      {/* Click to Copy 6-char Room Code */}
                      <button
                        onClick={(e) => handleCopyCode(e, room.roomId)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 font-mono text-[11px] transition-colors"
                        title="Copy Room Code"
                      >
                        <span>{room.roomId}</span>
                        {copiedCodeId === room.roomId ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300" />
                        )}
                      </button>
                    </div>

                    {/* Workspace Title & Host */}
                    <div>
                      <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-zinc-50 transition-colors line-clamp-1">
                        {room.name}
                      </h3>
                      <p className="text-[11px] text-zinc-500 font-mono mt-1">
                        Updated {new Date(room.updatedAt || room.createdAt).toLocaleDateString()} at{' '}
                        {new Date(room.updatedAt || room.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  {/* Card Bottom: Open IDE & Host Delete Action */}
                  <div className="pt-4 mt-4 border-t border-zinc-800/80 flex items-center justify-between">
                    <span className="text-[11px] text-zinc-400 font-medium flex items-center gap-1 group-hover:text-zinc-200 transition-colors">
                      Open IDE
                      <ExternalLink className="w-3 h-3" />
                    </span>

                    {isHost && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRoomToDelete(room);
                          setDeleteModalOpen(true);
                        }}
                        className="p-1 rounded text-zinc-500 hover:text-red-400 hover:bg-red-950/30 transition-colors"
                        title="Delete Workspace"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogHeader>
          <div className="w-9 h-9 rounded-md bg-red-950/40 border border-red-900/50 flex items-center justify-center text-red-400 mb-2">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <DialogTitle>Delete Workspace</DialogTitle>
          <DialogDescription>
            Are you sure you want to permanently delete{' '}
            <strong className="text-zinc-200">"{roomToDelete?.name}"</strong> ({roomToDelete?.roomId})?
            This action cannot be undone and will purge all synchronized code and history.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setDeleteModalOpen(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            isLoading={isDeleting}
            onClick={confirmDelete}
          >
            Delete Workspace
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Creation & Join Modals */}
      <CreateRoomDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinRoomDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </div>
  );
}
