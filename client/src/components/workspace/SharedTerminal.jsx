import React, { useState, useRef, useEffect } from 'react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  Terminal as TerminalIcon,
  Play,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Sliders,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  AlertTriangle
} from 'lucide-react';

export default function SharedTerminal({
  language = 'python',
  isExecuting = false,
  executingRunner = null,
  terminalOutput = null,
  onRunCode,
  onClearTerminal,
  isViewer = false
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showStdin, setShowStdin] = useState(false);
  const [stdinValue, setStdinValue] = useState('');
  const outputEndRef = useRef(null);

  // Auto-scroll output when new execution finishes
  useEffect(() => {
    if (terminalOutput && outputEndRef.current) {
      outputEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [terminalOutput]);

  const handleRun = () => {
    if (isExecuting || isViewer) return;
    onRunCode(stdinValue);
  };

  const getCommandPrompt = (lang) => {
    switch (lang?.toLowerCase()) {
      case 'java':
        return '$ javac Main.java && java Main';
      case 'c':
        return '$ gcc program.c -o program && ./program';
      case 'cpp':
        return '$ g++ program.cpp -o program && ./program';
      case 'python':
      default:
        return '$ python3 script.py';
    }
  };

  return (
    <div
      className={`border-t border-zinc-800 bg-zinc-950 flex flex-col shrink-0 transition-all duration-200 select-none ${
        isCollapsed ? 'h-10' : 'h-64 sm:h-72'
      }`}
    >
      {/* Terminal Titlebar & Action Toolbar */}
      <div className="h-10 border-b border-zinc-800/80 bg-zinc-900/60 px-4 flex items-center justify-between shrink-0">
        {/* Left: Terminal status & execution metadata */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-zinc-300 font-mono text-xs font-semibold">
            <TerminalIcon className="w-3.5 h-3.5 text-zinc-400" />
            <span>Terminal</span>
          </div>

          {/* Running State Indicator */}
          {isExecuting ? (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-900/60 text-emerald-400 text-[11px] font-mono animate-pulse">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>{executingRunner ? `${executingRunner} executing...` : 'Running locally...'}</span>
            </div>
          ) : terminalOutput ? (
            <div className="flex items-center gap-2 font-mono text-[11px]">
              {/* Exit Code Badge */}
              {terminalOutput.exitCode === 0 ? (
                <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-950/50 border border-emerald-900/50 text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Exit: 0</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-950/50 border border-red-900/50 text-red-400">
                  <XCircle className="w-3 h-3" />
                  <span>Exit: {terminalOutput.exitCode}</span>
                </span>
              )}

              {/* Execution Duration */}
              {terminalOutput.executionTime && (
                <span className="hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                  <Clock className="w-3 h-3" />
                  <span>{terminalOutput.executionTime}</span>
                </span>
              )}

              {/* Timeout alert */}
              {terminalOutput.timedOut && (
                <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-950/60 border border-amber-900/60 text-amber-400">
                  <AlertTriangle className="w-3 h-3" />
                  <span>Timed Out (&gt;5s)</span>
                </span>
              )}

              {/* Runner name */}
              {terminalOutput.runnerName && (
                <span className="hidden md:inline-block text-zinc-500 text-[10px]">
                  by {terminalOutput.runnerName}
                </span>
              )}
            </div>
          ) : (
            <span className="text-[11px] font-mono text-zinc-500 hidden sm:inline-block">
              5s timeout • temp isolated directory
            </span>
          )}
        </div>

        {/* Right Controls: Stdin toggle, Clear, Collapse & Run Code CTA */}
        <div className="flex items-center gap-2">
          {/* Stdin Button */}
          <button
            type="button"
            onClick={() => setShowStdin((prev) => !prev)}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-mono transition-colors ${
              showStdin || stdinValue.trim()
                ? 'bg-zinc-800 text-zinc-100 border border-zinc-700'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
            }`}
            title="Toggle standard input (stdin)"
          >
            <Sliders className="w-3 h-3" />
            <span className="hidden sm:inline-block">stdin</span>
            {stdinValue.trim() && (
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 ml-0.5"></span>
            )}
          </button>

          {/* Clear Terminal */}
          {terminalOutput && (
            <button
              type="button"
              onClick={onClearTerminal}
              className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors"
              title="Clear terminal view"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Collapse / Expand Toggle */}
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors"
            title={isCollapsed ? 'Expand terminal' : 'Collapse terminal'}
          >
            {isCollapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {/* Primary Run Code Button */}
          <Button
            size="sm"
            onClick={handleRun}
            disabled={isExecuting || isViewer}
            className="h-7 px-3 bg-zinc-50 text-zinc-950 hover:bg-zinc-200 text-xs font-medium flex items-center gap-1.5 ml-1"
            title={isViewer ? 'Viewer mode is read-only' : 'Execute code on local server'}
          >
            {isExecuting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Running</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span>Run</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Terminal Content Body */}
      {!isCollapsed && (
        <div className="flex-1 flex overflow-hidden">
          {/* Stdin Drawer Panel */}
          {showStdin && (
            <div className="w-56 sm:w-64 border-r border-zinc-800 bg-zinc-950/90 p-3 flex flex-col shrink-0">
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 mb-1.5">
                <span>STANDARD INPUT</span>
                <button
                  onClick={() => setStdinValue('')}
                  className="text-zinc-500 hover:text-zinc-300 text-[10px]"
                >
                  Clear
                </button>
              </div>
              <textarea
                value={stdinValue}
                onChange={(e) => setStdinValue(e.target.value)}
                placeholder="Piped to input() or Scanner..."
                className="flex-1 w-full bg-zinc-900/60 border border-zinc-800 rounded p-2 text-xs font-mono text-zinc-200 placeholder:text-zinc-600 resize-none focus:outline-none focus:ring-1 focus:ring-zinc-400"
              />
              <span className="text-[10px] font-mono text-zinc-500 mt-1">
                Inputs are passed to process on execution.
              </span>
            </div>
          )}

          {/* Output Console Canvas */}
          <div className="flex-1 bg-zinc-950 p-4 font-mono text-xs overflow-y-auto leading-relaxed select-text space-y-2">
            {!terminalOutput && !isExecuting ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-zinc-600 space-y-2 select-none py-8">
                <TerminalIcon className="w-8 h-8 opacity-30" />
                <p className="text-zinc-500">Terminal ready for execution.</p>
                <p className="text-[11px] text-zinc-600">
                  Click <strong className="text-zinc-400 font-medium">Run</strong> to execute {language} code. Output will broadcast to all peers.
                </p>
              </div>
            ) : isExecuting ? (
              <div className="text-zinc-500 space-y-1">
                <div className="text-zinc-400">{getCommandPrompt(language)}</div>
                <div className="flex items-center gap-2 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <span>Executing process in isolated sandbox...</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Command line prompt */}
                <div className="text-zinc-500">{getCommandPrompt(terminalOutput.language || language)}</div>

                {/* Stdout stream */}
                {terminalOutput.stdout && (
                  <div className="text-zinc-100 whitespace-pre-wrap">
                    {terminalOutput.stdout}
                  </div>
                )}

                {/* Stderr stream */}
                {terminalOutput.stderr && (
                  <div className="text-red-400 whitespace-pre-wrap bg-red-950/20 p-2.5 rounded border border-red-900/30">
                    {terminalOutput.stderr}
                  </div>
                )}

                {/* Empty output notice */}
                {!terminalOutput.stdout && !terminalOutput.stderr && (
                  <div className="text-zinc-500 italic">
                    (Process terminated with exit code {terminalOutput.exitCode} and produced no output)
                  </div>
                )}

                <div ref={outputEndRef} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
