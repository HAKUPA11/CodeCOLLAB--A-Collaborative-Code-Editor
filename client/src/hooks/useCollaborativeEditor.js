import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import * as Y from 'yjs';
import { MonacoBinding } from 'y-monaco';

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

  // Yjs doc reference (persists across renders)
  const yDocRef = useRef(new Y.Doc());
  const bindingRef = useRef(null);
  const monacoEditorRef = useRef(null);
  const monacoInstanceRef = useRef(null);
  const socketRef = useRef(null);

  // Initialize Socket.io connection & Yjs synchronization
  useEffect(() => {
    if (!roomId || !user) return;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      withCredentials: true
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setIsConnected(true);
      console.log(`[Socket.io] Connected to server with ID: ${newSocket.id}`);

      // Emit join room
      newSocket.emit('join-room', {
        roomId: roomId.trim().toUpperCase(),
        user
      });
    });

    // Room initialization payload from server
    newSocket.on('room-init', (data) => {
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
    });

    // Initial Yjs document sync step 1
    newSocket.on('yjs-sync-step-1', (docUpdate) => {
      try {
        const updateUint8 = docUpdate instanceof Uint8Array ? docUpdate : new Uint8Array(docUpdate);
        Y.applyUpdate(yDocRef.current, updateUint8, 'server-init');
        console.log('[Yjs] Initial document state synced successfully');
      } catch (err) {
        console.error('[Yjs] Error applying initial document state:', err);
      }
    });

    // Incremental Yjs binary update from remote peers
    newSocket.on('yjs-update', (update) => {
      try {
        const updateUint8 = update instanceof Uint8Array ? update : new Uint8Array(update);
        Y.applyUpdate(yDocRef.current, updateUint8, 'remote-peer');
      } catch (err) {
        console.error('[Yjs] Error applying remote update:', err);
      }
    });

    // Participants list update
    newSocket.on('participants-update', (updatedParticipants) => {
      setParticipants(updatedParticipants);
      const me = updatedParticipants.find((p) => p.socketId === newSocket.id);
      if (me) {
        setMyRole(me.role);
        setIsHost(me.role === 'host');
      }
    });

    // Role changed event for current client
    newSocket.on('role-changed', ({ newRole }) => {
      setMyRole(newRole);
      setIsHost(newRole === 'host');

      // Update Monaco read-only property if editor mounted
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

    // Mode switched event
    newSocket.on('mode-switched', ({ mode, language, webTemplate }) => {
      setRoomMetadata((prev) => ({
        ...prev,
        mode,
        ...(language && { language }),
        ...(webTemplate && { webTemplate })
      }));
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
      console.log('[Socket.io] Disconnected from server');
    });

    // Yjs local update listener -> emit binary updates over Socket.io
    const handleYDocUpdate = (update, origin) => {
      // Refresh web files string state for live preview
      setWebFilesContent({
        html: yDocRef.current.getText('html').toString(),
        css: yDocRef.current.getText('css').toString(),
        js: yDocRef.current.getText('js').toString(),
        appJsx: yDocRef.current.getText('appJsx').toString(),
        indexCss: yDocRef.current.getText('indexCss').toString()
      });

      // Only broadcast updates originated from local Monaco edits
      if (origin !== 'server-init' && origin !== 'remote-peer') {
        newSocket.emit('yjs-update', {
          roomId: roomId.trim().toUpperCase(),
          update
        });
      }
    };

    yDocRef.current.on('update', handleYDocUpdate);

    return () => {
      yDocRef.current.off('update', handleYDocUpdate);
      if (bindingRef.current) {
        bindingRef.current.destroy();
        bindingRef.current = null;
      }
      newSocket.disconnect();
    };
  }, [roomId, user]);

  // Bind Monaco Editor to Yjs once Monaco mounts
  const handleEditorMount = useCallback((editor, monaco) => {
    monacoEditorRef.current = editor;
    monacoInstanceRef.current = monaco;

    // Apply read-only option if current user is viewer
    if (myRole === 'viewer') {
      editor.updateOptions({ readOnly: true });
    }

    const currentFileKey = activeFile || 'monaco';
    const yText = yDocRef.current.getText(currentFileKey);

    // Initial binding
    try {
      bindingRef.current = new MonacoBinding(
        yText,
        editor.getModel(),
        new Set([editor]),
        null
      );
      console.log(`[Monaco] Successfully bound Y.Text('${currentFileKey}') to editor model.`);
    } catch (err) {
      console.error('[Monaco] Binding error:', err);
    }

    // Populate initial web files string state
    setWebFilesContent({
      html: yDocRef.current.getText('html').toString(),
      css: yDocRef.current.getText('css').toString(),
      js: yDocRef.current.getText('js').toString(),
      appJsx: yDocRef.current.getText('appJsx').toString(),
      indexCss: yDocRef.current.getText('indexCss').toString()
    });

    // Cursor Awareness: track local cursor movements and emit to peers
    editor.onDidChangeCursorPosition((e) => {
      if (socketRef.current) {
        const position = e.position;
        const selection = editor.getSelection();

        socketRef.current.emit('awareness-update', {
          roomId: roomId.trim().toUpperCase(),
          cursor: { lineNumber: position.lineNumber, column: position.column },
          selection: {
            startLineNumber: selection.startLineNumber,
            startColumn: selection.startColumn,
            endLineNumber: selection.endLineNumber,
            endColumn: selection.endColumn
          },
          user: {
            name: user.name,
            avatarColor: user.avatarColor
          }
        });
      }
    });
  }, [myRole, roomId, user, activeFile]);

  // Switch actively edited file (e.g. from index.html to style.css)
  const switchActiveFile = useCallback((fileId) => {
    setActiveFile(fileId);
    if (!monacoEditorRef.current || !monacoInstanceRef.current) return;

    const editor = monacoEditorRef.current;
    const monaco = monacoInstanceRef.current;

    if (bindingRef.current) {
      bindingRef.current.destroy();
      bindingRef.current = null;
    }

    let lang = 'python';
    if (fileId === 'html') lang = 'html';
    else if (fileId === 'css' || fileId === 'indexCss') lang = 'css';
    else if (fileId === 'js' || fileId === 'appJsx') lang = 'javascript';
    else if (fileId === 'monaco') {
      const modeLang = roomMetadata?.language || 'python';
      lang = modeLang === 'c' || modeLang === 'cpp' ? 'cpp' : modeLang;
    }

    const currentModel = editor.getModel();
    if (currentModel) {
      monaco.editor.setModelLanguage(currentModel, lang);
    }

    try {
      const yText = yDocRef.current.getText(fileId);
      bindingRef.current = new MonacoBinding(
        yText,
        currentModel,
        new Set([editor]),
        null
      );
      console.log(`[Monaco] Switched active binding to: ${fileId} (${lang})`);
    } catch (err) {
      console.error('[Monaco] Rebinding error:', err);
    }
  }, [roomMetadata?.language]);

  // Send chat message
  const sendMessage = useCallback((message) => {
    if (!socketRef.current || !message.trim()) return;
    socketRef.current.emit('send-chat', {
      roomId: roomId.trim().toUpperCase(),
      message: message.trim()
    });
  }, [roomId]);

  // Change user role (Host only)
  const changeRole = useCallback((targetSocketId, newRole) => {
    if (!socketRef.current || !isHost) return;
    socketRef.current.emit('change-role', {
      roomId: roomId.trim().toUpperCase(),
      targetSocketId,
      newRole
    });
  }, [roomId, isHost]);

  // Save snapshot manually
  const saveSnapshot = useCallback(async () => {
    if (!socketRef.current) return;
    setIsSaving(true);
    socketRef.current.emit('save-snapshot', { roomId: roomId.trim().toUpperCase() }, (res) => {
      setIsSaving(false);
      setLastSaved(new Date());
    });
  }, [roomId]);

  // Switch workspace mode (Host only)
  const switchMode = useCallback((mode, language, webTemplate) => {
    if (!socketRef.current || !isHost) return;
    socketRef.current.emit('switch-mode', {
      roomId: roomId.trim().toUpperCase(),
      mode,
      language,
      webTemplate
    });
  }, [roomId, isHost]);

  // Trigger code execution across the room
  const runCode = useCallback((stdin = '') => {
    if (!socketRef.current || myRole === 'viewer') return;
    const currentCode = yDocRef.current.getText('monaco').toString();
    socketRef.current.emit('execute-code', {
      roomId: roomId.trim().toUpperCase(),
      code: currentCode,
      language: roomMetadata?.language || 'python',
      stdin
    });
  }, [roomId, myRole, roomMetadata?.language]);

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
