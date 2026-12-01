import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import * as Y from 'yjs';
import { MonacoBinding } from 'y-monaco';

function toUint8Array(data) {
  if (!data) return null;
  if (data instanceof Uint8Array) return data;
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (Array.isArray(data)) return new Uint8Array(data);
  if (typeof data === 'object' && data.type === 'Buffer' && Array.isArray(data.data)) {
    return new Uint8Array(data.data);
  }
  return new Uint8Array(Object.values(data));
}

function getWebFilesSnapshot(doc) {
  if (!doc) {
    return { html: '', css: '', js: '', appJsx: '', indexCss: '' };
  }
  return {
    html: doc.getText('html').toString(),
    css: doc.getText('css').toString(),
    js: doc.getText('js').toString(),
    appJsx: doc.getText('appJsx').toString(),
    indexCss: doc.getText('indexCss').toString()
  };
}

export function useCollaborativeEditor({ roomId, user }) {
  const [socket, setSocket] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [myRole, setMyRole] = useState('editor'); // 'host' | 'editor' | 'viewer'
  const [isHost, setIsHost] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [roomMetadata, setRoomMetadata] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  // Real-time shared execution states
  const [isExecuting, setIsExecuting] = useState(false);
  const [executingRunner, setExecutingRunner] = useState(null);
  const [terminalOutput, setTerminalOutput] = useState(null);

  // Multi-file web playground states
  const [activeFile, setActiveFile] = useState('monaco');
  const [webFilesContent, setWebFilesContent] = useState({
    html: '',
    css: '',
    js: '',
    appJsx: '',
    indexCss: ''
  });

  // Lifecycle coordination states for StrictMode-safe MonacoBinding
  const [editorReady, setEditorReady] = useState(false);
  const [docVersion, setDocVersion] = useState(0);

  const yDocRef = useRef(null);
  const bindingRef = useRef(null);
  const monacoEditorRef = useRef(null);
  const monacoInstanceRef = useRef(null);
  const socketRef = useRef(null);
  const roomModeRef = useRef('compiler');
  const roomLanguageRef = useRef('python');
  const myRoleRef = useRef('editor');

  const userId = user?._id;
  const userName = user?.name;
  const userAvatarColor = user?.avatarColor;
  const userIsGuest = !!user?.isGuest;
  const normalizedRoomId = roomId ? roomId.trim().toUpperCase() : '';

  // 1. Initialize Socket.io connection & Yjs Document per room session
  useEffect(() => {
    if (!normalizedRoomId || !userId) return;

    const doc = new Y.Doc();
    yDocRef.current = doc;
    setDocVersion((v) => v + 1);

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      withCredentials: true
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    let hasJoinedOnce = false;

    newSocket.on('connect', () => {
      setIsConnected(true);
      console.log(`[Socket.io] Connected to server with ID: ${newSocket.id}`);

      newSocket.emit('join-room', {
        roomId: normalizedRoomId,
        user: {
          _id: userId,
          name: userName,
          avatarColor: userAvatarColor,
          isGuest: userIsGuest
        }
      });

      if (hasJoinedOnce) {
        newSocket.emit('yjs-sync-request', {
          roomId: normalizedRoomId,
          stateVector: Y.encodeStateVector(doc)
        });
      }
      hasJoinedOnce = true;
    });

    // Room initialization payload from server
    newSocket.on('room-init', (data) => {
      myRoleRef.current = data.myRole;
      roomModeRef.current = data.mode || 'compiler';
      roomLanguageRef.current = data.language || 'python';

      setMyRole(data.myRole);
      setIsHost(data.isHost);
      setParticipants(data.participants || []);
      setChatMessages(data.chatHistory || []);
      setRoomMetadata({
        name: data.roomName,
        mode: data.mode,
        language: data.language,
        webTemplate: data.webTemplate
      });

      if (data.mode === 'webdev') {
        setActiveFile(data.webTemplate === 'react-tailwind' ? 'appJsx' : 'html');
      } else {
        setActiveFile('monaco');
      }

      if (monacoEditorRef.current) {
        monacoEditorRef.current.updateOptions({
          readOnly: data.myRole === 'viewer'
        });

        // Broadcast initial cursor position so remote peers see accurate placement
        const pos = monacoEditorRef.current.getPosition();
        const sel = monacoEditorRef.current.getSelection();
        if (pos && sel) {
          newSocket.emit('awareness-update', {
            roomId: normalizedRoomId,
            cursor: { lineNumber: pos.lineNumber, column: pos.column },
            selection: {
              startLineNumber: sel.startLineNumber,
              startColumn: sel.startColumn,
              endLineNumber: sel.endLineNumber,
              endColumn: sel.endColumn
            },
            user: {
              name: userName,
              avatarColor: userAvatarColor
            }
          });
        }
      }
    });

    // Initial Yjs document sync step 1
    newSocket.on('yjs-sync-step-1', (docUpdate) => {
      try {
        const updateUint8 = toUint8Array(docUpdate);
        if (!updateUint8 || updateUint8.byteLength === 0) return;
        Y.applyUpdate(doc, updateUint8, 'server-init');
        setWebFilesContent(getWebFilesSnapshot(doc));
        console.log('[Yjs] Initial document state synced successfully');
      } catch (err) {
        console.error('[Yjs] Error applying initial document state:', err);
      }
    });

    // Incremental Yjs binary update from remote peers
    newSocket.on('yjs-update', (update) => {
      try {
        const updateUint8 = toUint8Array(update);
        if (!updateUint8 || updateUint8.byteLength === 0) return;
        Y.applyUpdate(doc, updateUint8, 'remote-peer');
      } catch (err) {
        console.error('[Yjs] Error applying remote update:', err);
      }
    });

    // Participants list update
    newSocket.on('participants-update', (updatedParticipants) => {
      setParticipants(updatedParticipants);
      const me = updatedParticipants.find((p) => p.socketId === newSocket.id);
      if (me) {
        myRoleRef.current = me.role;
        setMyRole(me.role);
        setIsHost(me.role === 'host');
        if (monacoEditorRef.current) {
          monacoEditorRef.current.updateOptions({
            readOnly: me.role === 'viewer'
          });
        }
      }
    });

    // Role changed event for current client
    newSocket.on('role-changed', ({ newRole }) => {
      myRoleRef.current = newRole;
      setMyRole(newRole);
      setIsHost(newRole === 'host');

      if (monacoEditorRef.current) {
        monacoEditorRef.current.updateOptions({
          readOnly: newRole === 'viewer'
        });
      }
    });

    // Incoming chat message
    newSocket.on('receive-chat', (chatItem) => {
      setChatMessages((prev) => [...prev, chatItem]);
    });

    // Real-time code execution events
    newSocket.on('execution-started', (data) => {
      setIsExecuting(true);
      setExecutingRunner(data.runnerName);
    });

    newSocket.on('execution-completed', (data) => {
      setIsExecuting(false);
      setExecutingRunner(null);
      setTerminalOutput({
        ...data.result,
        runnerName: data.runnerName,
        language: data.language,
        timestamp: data.timestamp
      });
    });

    // Mode switched event (sync activeFile across all peers, not just host)
    newSocket.on('mode-switched', ({ mode, language, webTemplate }) => {
      roomModeRef.current = mode;
      if (language) {
        roomLanguageRef.current = language;
      }

      setRoomMetadata((prev) => ({
        ...prev,
        mode,
        ...(language && { language }),
        ...(webTemplate && { webTemplate })
      }));

      if (mode === 'webdev') {
        const tmpl = webTemplate || 'vanilla';
        setActiveFile(tmpl === 'react-tailwind' ? 'appJsx' : 'html');
      } else {
        setActiveFile('monaco');
      }
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
      console.log('[Socket.io] Disconnected from server');
    });

    // Yjs local update listener -> emit binary updates over Socket.io
    const handleYDocUpdate = (update, origin) => {
      if (origin !== 'server-init' && origin !== 'remote-peer') {
        newSocket.emit('yjs-update', {
          roomId: normalizedRoomId,
          update
        });
      }

      // Only refresh React webFiles state when in webdev mode or on server-init
      // so compiler keystrokes never trigger unnecessary WorkspacePage re-renders.
      if (roomModeRef.current === 'webdev' || origin === 'server-init') {
        setWebFilesContent(getWebFilesSnapshot(doc));
      }
    };

    doc.on('update', handleYDocUpdate);

    return () => {
      doc.off('update', handleYDocUpdate);
      doc.destroy();
      if (yDocRef.current === doc) {
        yDocRef.current = null;
      }
      if (socketRef.current === newSocket) {
        socketRef.current = null;
      }
      newSocket.disconnect();
    };
  }, [normalizedRoomId, userId, userName, userAvatarColor, userIsGuest]);

  // 2. Capture Monaco editor & instance when mounted
  const handleEditorMount = useCallback((editor, monaco) => {
    monacoEditorRef.current = editor;
    monacoInstanceRef.current = monaco;

    editor.updateOptions({ readOnly: myRoleRef.current === 'viewer' });
    setEditorReady(true);
  }, []);

  // 3. Dedicated StrictMode-safe MonacoBinding lifecycle (re-binds cleanly whenever doc/editor/activeFile updates)
  useEffect(() => {
    if (!editorReady || !monacoEditorRef.current || !monacoInstanceRef.current || !yDocRef.current) {
      return;
    }

    const editor = monacoEditorRef.current;
    const monaco = monacoInstanceRef.current;
    const doc = yDocRef.current;
    const model = editor.getModel();

    if (!model) return;

    // Destroy previous binding cleanly before creating a new one
    if (bindingRef.current) {
      bindingRef.current.destroy();
      bindingRef.current = null;
    }

    const fileId = activeFile || 'monaco';

    let lang = 'python';
    if (fileId === 'html') lang = 'html';
    else if (fileId === 'css' || fileId === 'indexCss') lang = 'css';
    else if (fileId === 'js' || fileId === 'appJsx') lang = 'javascript';
    else if (fileId === 'monaco') {
      const modeLang = roomLanguageRef.current || 'python';
      lang = modeLang === 'c' || modeLang === 'cpp' ? 'cpp' : modeLang;
    }

    monaco.editor.setModelLanguage(model, lang);
    // Strict LF line endings so character offsets never drift between Monaco & Y.Text
    model.setEOL(monaco.editor.EndOfLineSequence.LF);

    const yText = doc.getText(fileId);

    try {
      bindingRef.current = new MonacoBinding(
        yText,
        model,
        new Set([editor]),
        null
      );
      console.log(`[Monaco] Successfully bound Y.Text('${fileId}') to editor model (${lang}).`);
    } catch (err) {
      console.error('[Monaco] Binding error:', err);
    }

    setWebFilesContent(getWebFilesSnapshot(doc));

    return () => {
      if (bindingRef.current) {
        bindingRef.current.destroy();
        bindingRef.current = null;
      }
    };
  }, [editorReady, docVersion, activeFile, roomMetadata?.language]);

  // 4. Cursor awareness emitter bound to active socket & editor
  useEffect(() => {
    if (!editorReady || !monacoEditorRef.current || !socket || !normalizedRoomId) return;

    const editor = monacoEditorRef.current;
    const disposable = editor.onDidChangeCursorPosition((e) => {
      const position = e.position;
      const selection = editor.getSelection();
      if (!position || !selection) return;

      socket.emit('awareness-update', {
        roomId: normalizedRoomId,
        cursor: { lineNumber: position.lineNumber, column: position.column },
        selection: {
          startLineNumber: selection.startLineNumber,
          startColumn: selection.startColumn,
          endLineNumber: selection.endLineNumber,
          endColumn: selection.endColumn
        },
        user: {
          name: userName,
          avatarColor: userAvatarColor
        }
      });
    });

    return () => {
      disposable.dispose();
    };
  }, [editorReady, socket, normalizedRoomId, userName, userAvatarColor]);

  // Switch actively edited file (e.g. from index.html to style.css)
  const switchActiveFile = useCallback((fileId) => {
    setActiveFile(fileId);
  }, []);

  // Send chat message
  const sendMessage = useCallback((message) => {
    if (!socketRef.current || !message.trim()) return;
    socketRef.current.emit('send-chat', {
      roomId: normalizedRoomId,
      message: message.trim()
    });
  }, [normalizedRoomId]);

  // Change user role (Host only)
  const changeRole = useCallback((targetSocketId, newRole) => {
    if (!socketRef.current || !isHost) return;
    socketRef.current.emit('change-role', {
      roomId: normalizedRoomId,
      targetSocketId,
      newRole
    });
  }, [normalizedRoomId, isHost]);

  // Save snapshot manually
  const saveSnapshot = useCallback(async () => {
    if (!socketRef.current) return;
    setIsSaving(true);
    socketRef.current.emit('save-snapshot', { roomId: normalizedRoomId }, () => {
      setIsSaving(false);
      setLastSaved(new Date());
    });
  }, [normalizedRoomId]);

  // Switch workspace mode (Host only)
  const switchMode = useCallback((mode, language, webTemplate) => {
    if (!socketRef.current || !isHost) return;
    socketRef.current.emit('switch-mode', {
      roomId: normalizedRoomId,
      mode,
      language,
      webTemplate
    });
  }, [normalizedRoomId, isHost]);

  // Trigger code execution across the room
  const runCode = useCallback((stdin = '') => {
    if (!socketRef.current || myRole === 'viewer') return;

    const model = monacoEditorRef.current?.getModel();
    const currentCode =
      activeFile === 'monaco' && model
        ? model.getValue(1) // 1 = EndOfLinePreference.LF
        : (yDocRef.current?.getText('monaco').toString() || '');

    socketRef.current.emit('execute-code', {
      roomId: normalizedRoomId,
      code: currentCode,
      language: roomMetadata?.language || 'python',
      stdin
    });
  }, [normalizedRoomId, myRole, activeFile, roomMetadata?.language]);

  // Clear shared terminal view locally
  const clearTerminal = useCallback(() => {
    setTerminalOutput(null);
  }, []);

  return {
    socket,
    isConnected,
    participants,
    myRole,
    isHost,
    isViewer: myRole === 'viewer',
    chatMessages,
    roomMetadata,
    isSaving,
    lastSaved,
    isExecuting,
    executingRunner,
    terminalOutput,
    activeFile,
    webFilesContent,
    yDoc: yDocRef.current,
    handleEditorMount,
    switchActiveFile,
    sendMessage,
    changeRole,
    saveSnapshot,
    switchMode,
    runCode,
    clearTerminal
  };
}
