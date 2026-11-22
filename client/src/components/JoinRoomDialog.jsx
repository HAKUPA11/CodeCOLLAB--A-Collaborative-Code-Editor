import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/Dialog';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { LogIn, ArrowRight, Hash } from 'lucide-react';

export default function JoinRoomDialog({ open, onOpenChange }) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState('');

  const handleJoin = async (e) => {
    e?.preventDefault();
    const cleanCode = code.trim().toUpperCase();

    if (!cleanCode || cleanCode.length !== 6) {
      setError('Room code must be exactly 6 alphanumeric characters.');
      return;
    }

    setError('');
    setIsChecking(true);

    try {
      const res = await api.get(`/api/rooms/${cleanCode}`);
      if (res.data.success && res.data.room) {
        onOpenChange(false);
        navigate(`/room/${cleanCode}`);
      }
    } catch (err) {
      setError(err.message || `Room '${cleanCode}' not found.`);
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-md">
      <DialogHeader>
        <div className="w-9 h-9 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-100 mb-2">
          <Hash className="h-5 w-5" />
        </div>
        <DialogTitle>Join Existing Workspace</DialogTitle>
        <DialogDescription>
          Enter the 6-character room code shared by your teammate or host.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleJoin} className="space-y-4 py-2">
        {error && (
          <div className="p-2.5 rounded-md border border-red-900/50 bg-red-950/40 text-xs text-red-300 font-mono">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            6-Character Room Code
          </label>
          <div className="relative">
            <Input
              placeholder="e.g. A9F2K1"
              value={code}
              onChange={(e) => {
                const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
                setCode(val);
                if (error) setError('');
              }}
              className="font-mono text-center text-lg tracking-widest font-semibold uppercase placeholder:font-sans placeholder:tracking-normal placeholder:text-sm"
              maxLength={6}
              autoFocus
            />
          </div>
          <p className="text-[11px] text-zinc-500 mt-1 font-mono">
            Codes are case-insensitive and generated automatically per room.
          </p>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isChecking}
            disabled={code.trim().length !== 6}
            className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200"
          >
            Join Room
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
