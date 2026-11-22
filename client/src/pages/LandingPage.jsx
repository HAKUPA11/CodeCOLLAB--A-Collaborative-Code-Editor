import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import CreateRoomDialog from '../components/CreateRoomDialog';
import JoinRoomDialog from '../components/JoinRoomDialog';
import {
  Terminal,
  Code2,
  Mic,
  Users,
  Play,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Cpu,
  Layers,
  Copy,
  Check,
  Radio,
  FileCode,
  Github
} from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const demoRoomCode = 'SYN982';

  const copyDemoCode = () => {
    navigator.clipboard.writeText(demoRoomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleStartCoding = () => {
    if (isAuthenticated) {
      setCreateOpen(true);
    } else {
      setCreateOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 selection:bg-zinc-800 font-sans">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-50 h-14 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md px-4 sm:px-8">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-6 h-6 rounded bg-zinc-50 flex items-center justify-center text-zinc-950 font-mono text-xs font-bold transition-transform group-hover:scale-95">
              S
            </div>
            <span className="font-semibold text-sm tracking-tight text-zinc-100 group-hover:text-zinc-50 transition-colors">
              Synthex
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-zinc-800 bg-zinc-900 text-zinc-400">
              v1.0
            </span>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs text-zinc-400 font-medium">
            <a href="#features" className="hover:text-zinc-100 transition-colors">Features</a>
            <a href="#architecture" className="hover:text-zinc-100 transition-colors">Architecture</a>
            <a href="#languages" className="hover:text-zinc-100 transition-colors">Languages</a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-100 transition-colors flex items-center gap-1"
            >
              <Github className="w-3.5 h-3.5" />
              <span>Source</span>
            </a>
          </nav>

          {/* Right Action */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm" className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200 text-xs">
                  Open Dashboard
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm" className="text-xs text-zinc-400 hover:text-zinc-50">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200 text-xs font-medium">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center overflow-hidden">
        {/* Subtle Background Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gradient-to-tr from-zinc-700/10 via-zinc-500/5 to-transparent blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-zinc-800 bg-zinc-900/60 text-xs font-mono text-zinc-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            100% Self-Contained MERN + WebRTC Voice Mesh
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-zinc-50 leading-[1.1]">
            Real-time code editing.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-zinc-100 via-zinc-400 to-zinc-600">
              Zero cloud latency.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-2xl mx-auto">
            Collaborative coding workspace with conflict-free Yjs CRDT synchronization,
            native multi-language compilation, live React playgrounds, and peer-to-peer voice chat.
          </p>

          {/* CTAs */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              size="lg"
              className="w-full sm:w-auto bg-zinc-50 text-zinc-950 hover:bg-zinc-200 font-medium px-6 text-sm h-11"
              onClick={handleStartCoding}
            >
              Start Coding Free
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto border-zinc-800 bg-zinc-900/40 hover:bg-zinc-900 text-zinc-300 hover:text-zinc-50 text-sm h-11"
              onClick={() => setJoinOpen(true)}
            >
              Join with Room Code
            </Button>
          </div>

          {/* Instant Code Tip */}
          <div className="flex items-center justify-center gap-2 text-xs font-mono text-zinc-500 pt-1">
            <span>Try demo room code:</span>
            <button
              onClick={copyDemoCode}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-zinc-50 hover:border-zinc-700 transition-colors"
            >
              <span>{demoRoomCode}</span>
              {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-zinc-500" />}
            </button>
          </div>
        </div>

        {/* Minimalist Dark-Mode IDE Preview Window */}
        <div className="mt-14 max-w-5xl mx-auto rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden text-left">
          {/* IDE Window Titlebar */}
          <div className="h-10 border-b border-zinc-800 bg-zinc-900/50 px-4 flex items-center justify-between select-none">
            {/* Window Controls */}
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-zinc-700/60 border border-zinc-600/40"></span>
              <span className="w-3 h-3 rounded-full bg-zinc-700/60 border border-zinc-600/40"></span>
              <span className="w-3 h-3 rounded-full bg-zinc-700/60 border border-zinc-600/40"></span>
              <span className="ml-2 text-xs font-mono text-zinc-400 hidden sm:inline-block">
                synthex // room-SYN982
              </span>
            </div>

            {/* Active File Tabs */}
            <div className="flex items-center gap-1">
              <div className="flex items-center gap-2 px-3 py-1 rounded-t-md bg-zinc-950 border-t border-x border-zinc-800 text-xs font-mono text-zinc-200">
                <FileCode className="w-3.5 h-3.5 text-blue-400" />
                <span>main.py</span>
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
              </div>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 text-xs font-mono text-zinc-500 hover:text-zinc-400">
                <FileCode className="w-3.5 h-3.5 text-cyan-400" />
                <span>playground.jsx</span>
              </div>
            </div>

            {/* Live Voice Avatars (Header) */}
            <div className="flex items-center gap-2">
              <div className="flex -space-x-1.5 overflow-hidden items-center">
                <div
                  className="inline-block h-6 w-6 rounded-full ring-2 ring-emerald-500 bg-blue-600 text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                  title="Alex (Speaking)"
                >
                  AL
                </div>
                <div
                  className="inline-block h-6 w-6 rounded-full ring-1 ring-zinc-800 bg-purple-600 text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                  title="Elena"
                >
                  EL
                </div>
                <div
                  className="inline-block h-6 w-6 rounded-full ring-1 ring-zinc-800 bg-amber-600 text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                  title="Dev-204"
                >
                  D2
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-900/50 px-2 py-0.5 rounded">
                <Radio className="w-3 h-3 animate-pulse" />
                <span>Voice (3)</span>
              </div>
            </div>
          </div>

          {/* IDE Body: Editor + Named Cursors */}
          <div className="p-6 font-mono text-xs sm:text-sm bg-zinc-950 leading-relaxed overflow-x-auto relative">
            {/* Remote Named Cursor 1: Alex */}
            <div className="absolute top-[88px] left-[260px] pointer-events-none z-20 flex flex-col items-start animate-fade-in">
              <span className="bg-blue-500 text-zinc-950 font-mono text-[10px] font-bold px-1.5 py-0.2 rounded shadow-md whitespace-nowrap">
                Alex (Host)
              </span>
              <div className="w-0.5 h-4 bg-blue-500 shadow-sm animate-pulse"></div>
            </div>

            {/* Remote Named Cursor 2: Elena */}
            <div className="absolute top-[160px] left-[340px] pointer-events-none z-20 flex flex-col items-start animate-fade-in">
              <span className="bg-purple-500 text-zinc-950 font-mono text-[10px] font-bold px-1.5 py-0.2 rounded shadow-md whitespace-nowrap">
                Elena
              </span>
              <div className="w-0.5 h-4 bg-purple-500 shadow-sm animate-pulse"></div>
            </div>

            {/* Simulated Monaco Editor Lines */}
            <div className="space-y-1 text-zinc-300">
              <div className="flex gap-4">
                <span className="text-zinc-600 select-none w-6 text-right">1</span>
                <span><span className="text-purple-400">import</span> sys, time, json</span>
              </div>
              <div className="flex gap-4">
                <span className="text-zinc-600 select-none w-6 text-right">2</span>
                <span></span>
              </div>
              <div className="flex gap-4">
                <span className="text-zinc-600 select-none w-6 text-right">3</span>
                <span><span className="text-purple-400">def</span> <span className="text-blue-400">distributed_consensus</span>(nodes: <span className="text-yellow-400">list</span>):</span>
              </div>
              <div className="flex gap-4">
                <span className="text-zinc-600 select-none w-6 text-right">4</span>
                <span className="pl-4 text-zinc-400"># Yjs CRDT binary delta synchronized across 3 peers</span>
              </div>
              <div className="flex gap-4">
                <span className="text-zinc-600 select-none w-6 text-right">5</span>
                <span className="pl-4">timestamp = time.time()</span>
              </div>
              <div className="flex gap-4">
                <span className="text-zinc-600 select-none w-6 text-right">6</span>
                <span className="pl-4"><span className="text-purple-400">return</span> &#123;<span className="text-emerald-300">"status"</span>: <span className="text-emerald-300">"consensus_reached"</span>, <span className="text-emerald-300">"peers"</span>: <span className="text-yellow-400">len</span>(nodes)&#125;</span>
              </div>
              <div className="flex gap-4">
                <span className="text-zinc-600 select-none w-6 text-right">7</span>
                <span></span>
              </div>
              <div className="flex gap-4">
                <span className="text-zinc-600 select-none w-6 text-right">8</span>
                <span><span className="text-purple-400">if</span> __name__ == <span className="text-emerald-300">"__main__"</span>:</span>
              </div>
              <div className="flex gap-4">
                <span className="text-zinc-600 select-none w-6 text-right">9</span>
                <span className="pl-4">res = distributed_consensus([<span className="text-emerald-300">"peer_1"</span>, <span className="text-emerald-300">"peer_2"</span>, <span className="text-emerald-300">"peer_3"</span>])</span>
              </div>
              <div className="flex gap-4">
                <span className="text-zinc-600 select-none w-6 text-right">10</span>
                <span className="pl-4"><span className="text-yellow-400">print</span>(f<span className="text-emerald-300">"Consensus State: &#123;json.dumps(res)&#125;"</span>)</span>
              </div>
            </div>
          </div>

          {/* Integrated Shared Terminal Pane */}
          <div className="border-t border-zinc-800 bg-zinc-950 p-4 font-mono text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800/60 mb-2">
              <div className="flex items-center gap-2 text-zinc-400">
                <Terminal className="w-3.5 h-3.5 text-zinc-300" />
                <span className="text-zinc-300 font-medium">Shared Terminal Output</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400">
                  Execution: 0.08s
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-900/60 text-[10px] text-emerald-400">
                  Exit: 0
                </span>
              </div>
            </div>
            <div className="text-zinc-300 space-y-1">
              <div className="text-zinc-500">$ python3 main.py</div>
              <div className="text-emerald-400 font-semibold">
                Consensus State: &#123;"status": "consensus_reached", "peers": 3&#125;
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Grid Feature Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-zinc-800/80">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <Badge variant="outline" className="text-xs font-mono">
            Platform Capabilities
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-50">
            Engineered for low-latency collaboration
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Eliminating third-party cloud intermediaries by leveraging modern browser APIs and local runtime orchestration.
          </p>
        </div>

        {/* 3-Column Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: CRDT */}
          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors space-y-4">
            <div className="w-10 h-10 rounded-lg border border-zinc-800 bg-zinc-900 flex items-center justify-center text-blue-400">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-100">CRDT & Named Cursors</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Powered by Yjs state vectors and Monaco Editor. Emits compact binary deltas over Socket.io with conflict-free merging and live floating name tags above every participant's cursor.
            </p>
            <div className="pt-2 text-[11px] font-mono text-zinc-500 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              Sub-50ms Delta Broadcast
            </div>
          </div>

          {/* Card 2: Local Code Execution */}
          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors space-y-4">
            <div className="w-10 h-10 rounded-lg border border-zinc-800 bg-zinc-900 flex items-center justify-center text-emerald-400">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-100">Local Multi-Language Runner</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Executes Python, Java, C, and C++ directly via Node.js <code className="text-zinc-200">child_process.spawn</code>. Enforces a strict 5-second infinite-loop kill timeout with isolated temp directories and stdin support.
            </p>
            <div className="pt-2 text-[11px] font-mono text-zinc-500 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Zero External Compiler API Dependencies
            </div>
          </div>

          {/* Card 3: Web Dev Playground */}
          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors space-y-4">
            <div className="w-10 h-10 rounded-lg border border-zinc-800 bg-zinc-900 flex items-center justify-center text-purple-400">
              <Code2 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-100">Live Web Playground</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Dual-mode frontend development environment: Pure HTML/CSS/JS or modern React + Tailwind CSS. Multi-tab file tree synchronized in real-time with hot-reloading iframe preview.
            </p>
            <div className="pt-2 text-[11px] font-mono text-zinc-500 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span>
              Integrated Sandboxed Browser Console
            </div>
          </div>

          {/* Card 4 (Spans 2 cols): P2P WebRTC Voice */}
          <div className="md:col-span-2 p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-10 h-10 rounded-lg border border-zinc-800 bg-zinc-900 flex items-center justify-center text-emerald-400">
                <Mic className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-zinc-100">Direct Peer-to-Peer Voice Audio Mesh</h3>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-xl">
                True browser-native <code className="text-zinc-200">RTCPeerConnection</code> mesh using public Google STUN. Socket.io serves solely as the lightweight SDP/ICE signaling channel, putting <strong>0 kbps audio bandwidth</strong> on your backend server.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-mono text-zinc-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                Active Speaker Web Audio API FFT
              </span>
              <span className="text-zinc-600">|</span>
              <span>Local Mute & Deafen Controls</span>
              <span className="text-zinc-600">|</span>
              <span>Encrypted Opus Audio Codec</span>
            </div>
          </div>

          {/* Card 5: Role-Based Permissions & MongoDB Persistence */}
          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors space-y-4">
            <div className="w-10 h-10 rounded-lg border border-zinc-800 bg-zinc-900 flex items-center justify-center text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-100">Host RBAC & Debounced Save</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Workspace hosts can toggle participants between active <code className="text-zinc-200">Editor</code> and read-only <code className="text-zinc-200">Viewer</code> modes. Documents auto-flush snapshots to MongoDB every 5 seconds.
            </p>
            <div className="pt-2 text-[11px] font-mono text-zinc-500 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Persistent Chat & File History
            </div>
          </div>
        </div>
      </section>

      {/* CTA Bottom Banner */}
      <section className="py-16 px-4 border-t border-zinc-800 bg-zinc-950 text-center">
        <div className="max-w-2xl mx-auto space-y-5">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50">
            Ready to build together?
          </h2>
          <p className="text-sm text-zinc-400">
            Create a workspace in seconds or join directly using any 6-character room code.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Button
              className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200 h-10 px-6 font-medium text-sm"
              onClick={handleStartCoding}
            >
              Create Workspace
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Minimalist Footer */}
      <footer className="border-t border-zinc-800 py-8 px-4 text-center text-xs text-zinc-500 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>Synthex Collaborative IDE — 100% MERN + WebRTC</div>
          <div className="flex items-center gap-4 text-zinc-400">
            <span>Node.js</span>
            <span>•</span>
            <span>Express</span>
            <span>•</span>
            <span>MongoDB</span>
            <span>•</span>
            <span>React</span>
            <span>•</span>
            <span>Socket.io</span>
            <span>•</span>
            <span>Yjs</span>
          </div>
        </div>
      </footer>

      {/* Dialog Modals */}
      <CreateRoomDialog open={createOpen} onOpenChange={setCreateOpen} />
      <JoinRoomDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </div>
  );
}
