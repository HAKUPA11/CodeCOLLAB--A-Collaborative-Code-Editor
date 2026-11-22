import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/Dialog';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Badge } from './ui/Badge';
import { Terminal, Globe, Code2, Sparkles, ArrowRight } from 'lucide-react';

const COMPILER_LANGUAGES = [
  { id: 'python', name: 'Python 3', ext: '.py', desc: 'CPython 3 runtime with standard libraries' },
  { id: 'java', name: 'Java', ext: '.java', desc: 'OpenJDK compilation & JVM execution' },
  { id: 'cpp', name: 'C++', ext: '.cpp', desc: 'G++/Clang modern C++ compilation' },
  { id: 'c', name: 'C', ext: '.c', desc: 'GCC C compilation with strict timeout' }
];

const WEB_TEMPLATES = [
  { id: 'vanilla', name: 'Vanilla Web', desc: 'Pure HTML5, CSS3 & JavaScript with live DOM preview' },
  { id: 'react-tailwind', name: 'React + Tailwind', desc: 'Modern JSX components styled with Tailwind CSS' }
];

export default function CreateRoomDialog({ open, onOpenChange }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [name, setName] = useState('');
  const [mode, setMode] = useState('compiler'); // 'compiler' | 'webdev'
  const [language, setLanguage] = useState('python');
  const [webTemplate, setWebTemplate] = useState('vanilla');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e) => {
    e?.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const payload = {
        name: name.trim() || `${mode === 'compiler' ? 'Code' : 'Web'} Workspace`,
        mode,
        language: mode === 'compiler' ? language : undefined,
        webTemplate: mode === 'webdev' ? webTemplate : undefined,
        guestName: user?.isGuest ? user.name : undefined
      };

      const res = await api.post('/api/rooms', payload);
      if (res.data.success && res.data.room) {
        onOpenChange(false);
        navigate(`/room/${res.data.room.roomId}`);
      }
    } catch (err) {
      setError(err.message || 'Failed to create workspace');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-lg">
      <DialogHeader>
        <div className="w-9 h-9 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-100 mb-2">
          <Code2 className="h-5 w-5" />
        </div>
        <DialogTitle>Create New Workspace</DialogTitle>
        <DialogDescription>
          Configure your real-time collaborative development environment.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleCreate} className="space-y-4 py-2">
        {error && (
          <div className="p-2.5 rounded-md border border-red-900/50 bg-red-950/40 text-xs text-red-300 font-mono">
            {error}
          </div>
        )}

        {/* Workspace Name */}
        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            Workspace Name
          </label>
          <Input
            placeholder="e.g. Distributed Algorithms / Portfolio Playground"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
          />
        </div>

        {/* Mode Selector */}
        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            Environment Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('compiler')}
              className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-all ${
                mode === 'compiler'
                  ? 'border-zinc-50 bg-zinc-900/80 ring-1 ring-zinc-50'
                  : 'border-zinc-800 bg-zinc-950 hover:bg-zinc-900/40 text-zinc-400'
              }`}
            >
              <Terminal className={`h-4 w-4 mt-0.5 shrink-0 ${mode === 'compiler' ? 'text-zinc-50' : 'text-zinc-500'}`} />
              <div>
                <div className={`text-xs font-medium ${mode === 'compiler' ? 'text-zinc-100' : 'text-zinc-300'}`}>
                  Compiler Mode
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5 leading-tight">
                  Python, Java, C, C++ execution
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('webdev')}
              className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-all ${
                mode === 'webdev'
                  ? 'border-zinc-50 bg-zinc-900/80 ring-1 ring-zinc-50'
                  : 'border-zinc-800 bg-zinc-950 hover:bg-zinc-900/40 text-zinc-400'
              }`}
            >
              <Globe className={`h-4 w-4 mt-0.5 shrink-0 ${mode === 'webdev' ? 'text-zinc-50' : 'text-zinc-500'}`} />
              <div>
                <div className={`text-xs font-medium ${mode === 'webdev' ? 'text-zinc-100' : 'text-zinc-300'}`}>
                  Web Dev Playground
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5 leading-tight">
                  HTML/CSS/JS or React live preview
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Language Options for Compiler Mode */}
        {mode === 'compiler' && (
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Programming Language
            </label>
            <div className="grid grid-cols-2 gap-2">
              {COMPILER_LANGUAGES.map((lang) => (
                <button
                  type="button"
                  key={lang.id}
                  onClick={() => setLanguage(lang.id)}
                  className={`p-2.5 rounded-md border text-left text-xs transition-colors ${
                    language === lang.id
                      ? 'border-zinc-50 bg-zinc-900 text-zinc-50 font-medium'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>{lang.name}</span>
                    <span className="font-mono text-[10px] text-zinc-500">{lang.ext}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Template Options for Web Dev Mode */}
        {mode === 'webdev' && (
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Web Starter Template
            </label>
            <div className="space-y-2">
              {WEB_TEMPLATES.map((tmpl) => (
                <button
                  type="button"
                  key={tmpl.id}
                  onClick={() => setWebTemplate(tmpl.id)}
                  className={`w-full p-2.5 rounded-md border text-left text-xs transition-colors ${
                    webTemplate === tmpl.id
                      ? 'border-zinc-50 bg-zinc-900 text-zinc-50'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40'
                  }`}
                >
                  <div className="font-medium text-zinc-200">{tmpl.name}</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">{tmpl.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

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
            isLoading={isSubmitting}
            className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200"
          >
            Initialize Workspace
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
