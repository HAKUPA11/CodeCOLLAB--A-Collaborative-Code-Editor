import React, { useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { Eye, Lock } from 'lucide-react';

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
        return 'javascript';
      case 'jsx':
      case 'appjsx':
        return 'javascript';
      default:
        return 'python';
    }
  };

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Define custom Zinc Dark Theme matching app aesthetic
    monaco.editor.defineTheme('synthex-dark', {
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

    monaco.editor.setTheme('synthex-dark');

    if (onMount) {
      onMount(editor, monaco);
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
      const monaco = monacoRef.current;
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
          position: absolute;
          border-left: 2px solid ${avatarColor} !important;
          height: 100%;
          box-sizing: border-box;
        }
        .yRemoteSelectionHead-${sanitizedId}::after {
          content: "${userName.replace(/"/g, '\\"')}";
          position: absolute;
          top: -1.3rem;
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

      // Append or replace rule in stylesheet
      const existingRules = styleTag.textContent || '';
      if (!existingRules.includes(`yRemoteSelectionHead-${sanitizedId}`)) {
        styleTag.textContent += cssRules;
      }

      // Calculate new decorations
      const newDecorations = [];

      // Selection Range
      if (
        selection &&
        (selection.startLineNumber !== selection.endLineNumber ||
          selection.startColumn !== selection.endColumn)
      ) {
        newDecorations.push({
          range: new monaco.Range(
            selection.startLineNumber,
            selection.startColumn,
            selection.endLineNumber,
            selection.endColumn
          ),
          options: {
            className: `yRemoteSelection-${sanitizedId}`,
            isWholeLine: false
          }
        });
      }

      // Cursor Head & Floating Badge
      newDecorations.push({
        range: new monaco.Range(
          cursor.lineNumber,
          cursor.column,
          cursor.lineNumber,
          cursor.column
        ),
        options: {
          className: `yRemoteSelectionHead-${sanitizedId}`,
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
      // Clean up decorations
      if (editorRef.current) {
        decorationsMapRef.current.forEach((decIds) => {
          editorRef.current?.deltaDecorations(decIds, []);
        });
      }
      decorationsMapRef.current.clear();
    };
  }, [socket]);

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
          options={{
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
            padding: { top: 12, bottom: 12 },
            renderLineHighlight: 'all',
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true
          }}
        />
      </div>
    </div>
  );
}
