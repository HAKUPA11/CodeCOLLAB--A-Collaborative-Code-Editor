import React, { useRef, useEffect, useMemo } from 'react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js';
import 'monaco-editor/languages/definitions/python/register.js';
import 'monaco-editor/languages/definitions/cpp/register.js';
import 'monaco-editor/languages/definitions/java/register.js';
import 'monaco-editor/languages/definitions/html/register.js';
import 'monaco-editor/languages/definitions/css/register.js';
import 'monaco-editor/languages/definitions/javascript/register.js';
import 'monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching.js';
import 'monaco-editor/editor/contrib/clipboard/browser/clipboard.js';
import 'monaco-editor/editor/contrib/comment/browser/comment.js';
import 'monaco-editor/editor/contrib/find/browser/findController.js';
import 'monaco-editor/editor/contrib/folding/browser/folding.js';
import 'monaco-editor/editor/contrib/indentation/browser/indentation.js';
import 'monaco-editor/editor/contrib/linesOperations/browser/linesOperations.js';
import 'monaco-editor/editor/contrib/multicursor/browser/multicursor.js';
import 'monaco-editor/editor/contrib/suggest/browser/suggestController.js';
import 'monaco-editor/editor/contrib/wordHighlighter/browser/wordHighlighter.js';
import 'monaco-editor/editor/browser/coreCommands.js';
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import Editor, { loader } from '@monaco-editor/react';
import { Eye, Lock } from 'lucide-react';

// Configure Monaco locally so @monaco-editor/react and y-monaco share one single instance (no CDN)
if (typeof window !== 'undefined' && !window.MonacoEnvironment) {
  window.MonacoEnvironment = {
    getWorker() {
      return new editorWorker();
    }
  };
}
loader.config({ monaco });

export default function CollaborativeEditor({
  language = 'python',
  isViewer = false,
  onMount,
  socket
}) {
  const monacoRef = useRef(null);
  const editorRef = useRef(null);
  const decorationsMapRef = useRef(new Map()); // socketId -> decorationIds[]

  // Map language string to Monaco language identifier
  const getMonacoLanguage = (lang) => {
    switch (lang?.toLowerCase()) {
      case 'c':
      case 'cpp':
        return 'cpp';
      case 'java':
        return 'java';
      case 'python':
        return 'python';
      case 'html':
        return 'html';
      case 'css':
        return 'css';
      case 'javascript':
      case 'js':
      case 'jsx':
      case 'appjsx':
        return 'javascript';
      default:
        return 'python';
    }
  };

  const handleEditorDidMount = (editor, monacoInstance) => {
    editorRef.current = editor;
    monacoRef.current = monacoInstance;

    // Define custom Zinc Dark Theme matching app aesthetic
    monacoInstance.editor.defineTheme('synthex-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '71717a', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'c084fc' }, // purple-400
        { token: 'string', foreground: '34d399' },  // emerald-400
        { token: 'number', foreground: 'fbbf24' },  // amber-400
        { token: 'type', foreground: '60a5fa' },    // blue-400
        { token: 'identifier', foreground: 'fafafa' },
        { token: 'delimiter', foreground: 'a1a1aa' }
      ],
      colors: {
        'editor.background': '#09090b', // Zinc 950
        'editor.foreground': '#fafafa',
        'editor.lineHighlightBackground': '#18181b40',
        'editorLineNumber.foreground': '#52525b',
        'editorLineNumber.activeForeground': '#fafafa',
        'editorCursor.foreground': '#fafafa',
        'editorWhitespace.foreground': '#27272a',
        'editor.selectionBackground': '#27272a90',
        'editor.inactiveSelectionBackground': '#27272a40'
      }
    });

    monacoInstance.editor.setTheme('synthex-dark');

    // Enforce LF line endings so Monaco offsets stay 1:1 with Y.Text across Windows/macOS/Linux
    const model = editor.getModel();
    if (model) {
      model.setEOL(monacoInstance.editor.EndOfLineSequence.LF);
    }

    if (onMount) {
      onMount(editor, monacoInstance);
    }
  };

  // Remote cursor awareness and floating display name badge renderer
  useEffect(() => {
    if (!socket) return;

    // Ensure dedicated style element exists for remote cursor badge CSS
    let styleTag = document.getElementById('synthex-remote-cursors');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'synthex-remote-cursors';
      document.head.appendChild(styleTag);
    }

    const handleRemoteAwareness = ({ socketId, cursor, selection, user }) => {
      if (!editorRef.current || !monacoRef.current || !cursor) return;

      const editor = editorRef.current;
      const monacoInstance = monacoRef.current;
      const model = editor.getModel();
      if (!model) return;

      const sanitizedId = socketId.replace(/[^a-zA-Z0-9_-]/g, '_');
      const avatarColor = user?.avatarColor || '#3b82f6';
      const userName = user?.name || 'Collaborator';

      // Inject / update dynamic CSS for this user's cursor & floating badge
      const cssRules = `
        .yRemoteSelection-${sanitizedId} {
          background-color: ${avatarColor}30 !important;
          border-radius: 2px;
        }
        .yRemoteSelectionHead-${sanitizedId} {
          position: relative;
          display: inline-block;
          width: 0;
          border-left: 2px solid ${avatarColor} !important;
          height: 1.25em;
          vertical-align: text-top;
          pointer-events: none;
        }
        .yRemoteSelectionHead-${sanitizedId}::after {
          content: "${userName.replace(/"/g, '\\"')}";
          position: absolute;
          top: -1.15rem;
          left: -2px;
          font-size: 10px;
          font-family: 'JetBrains Mono', monospace;
          font-weight: 600;
          line-height: 14px;
          padding: 0 4px;
          border-radius: 3px;
          background-color: ${avatarColor};
          color: #09090b;
          white-space: nowrap;
          pointer-events: none;
          z-index: 50;
          box-shadow: 0 2px 4px rgba(0,0,0,0.5);
        }
      `;

      const existingRules = styleTag.textContent || '';
      if (!existingRules.includes(`yRemoteSelectionHead-${sanitizedId}`)) {
        styleTag.textContent += cssRules;
      }

      // Clamp cursor and selection within current model bounds
      const maxLine = model.getLineCount();
      const clampPos = (line, col) => {
        const safeLine = Math.max(1, Math.min(line || 1, maxLine));
        const maxCol = model.getLineMaxColumn(safeLine);
        const safeCol = Math.max(1, Math.min(col || 1, maxCol));
        return { lineNumber: safeLine, column: safeCol };
      };

      const safeCursor = clampPos(cursor.lineNumber, cursor.column);
      const newDecorations = [];

      // Selection Range
      if (
        selection &&
        (selection.startLineNumber !== selection.endLineNumber ||
          selection.startColumn !== selection.endColumn)
      ) {
        const sStart = clampPos(selection.startLineNumber, selection.startColumn);
        const sEnd = clampPos(selection.endLineNumber, selection.endColumn);
        newDecorations.push({
          range: new monacoInstance.Range(
            sStart.lineNumber,
            sStart.column,
            sEnd.lineNumber,
            sEnd.column
          ),
          options: {
            className: `yRemoteSelection-${sanitizedId}`,
            isWholeLine: false
          }
        });
      }

      // Cursor Head & Floating Badge pinned accurately at exact column
      newDecorations.push({
        range: new monacoInstance.Range(
          safeCursor.lineNumber,
          safeCursor.column,
          safeCursor.lineNumber,
          safeCursor.column
        ),
        options: {
          beforeContentClassName: `yRemoteSelectionHead-${sanitizedId}`,
          isWholeLine: false
        }
      });

      const oldDecorations = decorationsMapRef.current.get(socketId) || [];
      const updatedDecorations = editor.deltaDecorations(oldDecorations, newDecorations);
      decorationsMapRef.current.set(socketId, updatedDecorations);
    };

    const handleRemoteRemove = ({ socketId }) => {
      if (!editorRef.current) return;
      const oldDecorations = decorationsMapRef.current.get(socketId) || [];
      if (oldDecorations.length > 0) {
        editorRef.current.deltaDecorations(oldDecorations, []);
        decorationsMapRef.current.delete(socketId);
      }
    };

    socket.on('awareness-update', handleRemoteAwareness);
    socket.on('awareness-remove', handleRemoteRemove);

    return () => {
      socket.off('awareness-update', handleRemoteAwareness);
      socket.off('awareness-remove', handleRemoteRemove);
      if (editorRef.current) {
        decorationsMapRef.current.forEach((decIds) => {
          editorRef.current?.deltaDecorations(decIds, []);
        });
      }
      decorationsMapRef.current.clear();
    };
  }, [socket]);

  // Memoize Monaco options so re-renders never trigger editor.updateOptions on every keystroke
  const editorOptions = useMemo(
    () => ({
      fontSize: 14,
      fontFamily: "'JetBrains Mono', monospace",
      lineNumbers: 'on',
      lineNumbersMinChars: 3,
      glyphMargin: false,
      folding: true,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      automaticLayout: true,
      tabSize: 4,
      insertSpaces: true,
      readOnly: isViewer,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
      smoothScrolling: true,
      padding: { top: 20, bottom: 12 },
      renderLineHighlight: 'all',
      overviewRulerBorder: false,
      hideCursorInOverviewRuler: true
    }),
    [isViewer]
  );

  return (
    <div className="relative w-full h-full bg-zinc-950 flex flex-col overflow-hidden">
      {/* Floating Viewer Mode Pill */}
      {isViewer && (
        <div className="absolute top-3 right-5 z-30 flex items-center gap-1.5 px-3 py-1 rounded-md border border-amber-900/60 bg-amber-950/80 backdrop-blur text-amber-300 font-mono text-xs shadow-lg animate-fade-in select-none">
          <Eye className="w-3.5 h-3.5 text-amber-400" />
          <span>Read-only Viewer Mode</span>
          <Lock className="w-3 h-3 text-amber-500 ml-1" />
        </div>
      )}

      {/* Monaco Editor Container */}
      <div className="flex-1 w-full h-full">
        <Editor
          height="100%"
          width="100%"
          language={getMonacoLanguage(language)}
          theme="synthex-dark"
          onMount={handleEditorDidMount}
          options={editorOptions}
        />
      </div>
    </div>
  );
}
