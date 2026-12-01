const Y = require('yjs');
const { Room, DEFAULT_WEB_FILES } = require('../models/Room');
const { executeCode } = require('../utils/codeExecutor');

// Active rooms cache: roomId -> { doc, saveTimeout, participants: Map<socketId, participantData>, hostSocketId }
const activeRooms = new Map();
// In-flight room load promises to prevent duplicate Y.Doc creation on concurrent joins
const pendingRoomLoads = new Map();

function normalizeLF(text) {
  return typeof text === 'string' ? text.replace(/\r\n/g, '\n') : '';
}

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

/**
 * Get or initialize in-memory Yjs Document for a room
 */
async function getOrCreateRoomData(roomId) {
  if (activeRooms.has(roomId)) {
    return activeRooms.get(roomId);
  }

  if (pendingRoomLoads.has(roomId)) {
    return pendingRoomLoads.get(roomId);
  }

  const loadPromise = (async () => {
    // Load from MongoDB
    const dbRoom = await Room.findOne({ roomId });
    const yDoc = new Y.Doc();

    // Initialize compiler code (strict LF line endings to match Yjs & Monaco)
    const initialCode = normalizeLF(dbRoom?.compilerCode || '');
    yDoc.getText('monaco').insert(0, initialCode);

    // Initialize Web Dev Playground multi-file texts
    const webFiles = dbRoom?.webFiles || DEFAULT_WEB_FILES;
    yDoc.getText('html').insert(0, normalizeLF(webFiles.html || DEFAULT_WEB_FILES.html));
    yDoc.getText('css').insert(0, normalizeLF(webFiles.css || DEFAULT_WEB_FILES.css));
    yDoc.getText('js').insert(0, normalizeLF(webFiles.js || DEFAULT_WEB_FILES.js));
    yDoc.getText('appJsx').insert(0, normalizeLF(webFiles.appJsx || DEFAULT_WEB_FILES.appJsx));
    yDoc.getText('indexCss').insert(0, normalizeLF(webFiles.indexCss || DEFAULT_WEB_FILES.indexCss));

    const roomData = {
      doc: yDoc,
      saveTimeout: null,
      participants: new Map(),
      voiceMembers: new Set(), // socketId set for active WebRTC voice peers
      hostSocketId: null,
      dbRoom: dbRoom || null
    };

    // Setup auto-save debounced listener (5000ms after edits cease)
    yDoc.on('update', (update, origin) => {
      if (roomData.saveTimeout) {
        clearTimeout(roomData.saveTimeout);
      }
      roomData.saveTimeout = setTimeout(async () => {
        try {
          const currentCode = yDoc.getText('monaco').toString();
          const currentWebFiles = {
            html: yDoc.getText('html').toString(),
            css: yDoc.getText('css').toString(),
            js: yDoc.getText('js').toString(),
            appJsx: yDoc.getText('appJsx').toString(),
            indexCss: yDoc.getText('indexCss').toString()
          };

          await Room.updateOne(
            { roomId },
            {
              compilerCode: currentCode,
              webFiles: currentWebFiles
            }
          );
          console.log(`[MongoDB Auto-Save] Room ${roomId} flushed successfully (compiler + web files)`);
        } catch (err) {
          console.error(`[MongoDB Auto-Save Error] Room ${roomId}:`, err);
        }
      }, 5000);
    });

    activeRooms.set(roomId, roomData);
    return roomData;
  })();

  pendingRoomLoads.set(roomId, loadPromise);
  try {
    return await loadPromise;
  } finally {
    pendingRoomLoads.delete(roomId);
  }
}

/**
 * Flush and persist in-memory room state directly to MongoDB
 */
async function flushRoomToDB(roomId) {
  const roomData = activeRooms.get(roomId);
  if (!roomData) return;

  if (roomData.saveTimeout) {
    clearTimeout(roomData.saveTimeout);
    roomData.saveTimeout = null;
  }

  try {
    const currentCode = roomData.doc.getText('monaco').toString();
    const currentWebFiles = {
      html: roomData.doc.getText('html').toString(),
      css: roomData.doc.getText('css').toString(),
      js: roomData.doc.getText('js').toString(),
      appJsx: roomData.doc.getText('appJsx').toString(),
      indexCss: roomData.doc.getText('indexCss').toString()
    };

    await Room.updateOne(
      { roomId },
      {
        compilerCode: currentCode,
        webFiles: currentWebFiles
      }
    );
    console.log(`[MongoDB Final Flush] Room ${roomId} saved before unload.`);
  } catch (err) {
    console.error(`[MongoDB Final Flush Error] Room ${roomId}:`, err);
  }
}

/**
 * Initialize Socket.io room handlers
 */
function initializeRoomSocket(io) {
  io.on('connection', (socket) => {
    let currentRoomId = null;

    // Join room event
    socket.on('join-room', async ({ roomId, user }) => {
      try {
        if (!roomId || !user) return;
        currentRoomId = roomId.trim().toUpperCase();
        socket.join(currentRoomId);

        const roomData = await getOrCreateRoomData(currentRoomId);
        const dbRoom = await Room.findOne({ roomId: currentRoomId });

        // Determine user role
        let role = 'editor';
        const isDbHost =
          (dbRoom?.hostId && user._id && dbRoom.hostId.toString() === user._id.toString()) ||
          (dbRoom?.hostGuestName && user.name === dbRoom.hostGuestName);

        if (isDbHost || roomData.participants.size === 0) {
          role = 'host';
          roomData.hostSocketId = socket.id;
        }

        const participant = {
          socketId: socket.id,
          userId: user._id || socket.id,
          name: user.name || 'Anonymous',
          avatarColor: user.avatarColor || '#3b82f6',
          role,
          isGuest: !!user.isGuest,
          joinedAt: new Date()
        };

        roomData.participants.set(socket.id, participant);

        // 1. Send initial room state & document snapshot to joining client
        const fullDocUpdate = Y.encodeStateAsUpdate(roomData.doc);

        socket.emit('room-init', {
          myRole: role,
          isHost: role === 'host',
          participants: Array.from(roomData.participants.values()),
          chatHistory: dbRoom?.chatHistory || [],
          mode: dbRoom?.mode || 'compiler',
          language: dbRoom?.language || 'python',
          webTemplate: dbRoom?.webTemplate || 'vanilla',
          roomName: dbRoom?.name || 'Collaborative Workspace'
        });

        // Emit Yjs binary document state
        socket.emit('yjs-sync-step-1', Buffer.from(fullDocUpdate));

        // 2. Broadcast updated participant list to everyone in room
        io.to(currentRoomId).emit('participants-update', Array.from(roomData.participants.values()));

        console.log(`[Socket.io] User '${participant.name}' (${role}) joined room: ${currentRoomId}`);
      } catch (err) {
        console.error(`[Socket.io Join Error]:`, err);
        socket.emit('room-error', { message: 'Failed to initialize workspace' });
      }
    });

    // Optional state-vector resync request (for reconnects / drift recovery)
    socket.on('yjs-sync-request', ({ roomId, stateVector }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId || !activeRooms.has(targetRoomId)) return;

      try {
        const roomData = activeRooms.get(targetRoomId);
        const sv = stateVector ? toUint8Array(stateVector) : undefined;
        const diff = Y.encodeStateAsUpdate(roomData.doc, sv);
        socket.emit('yjs-sync-step-1', Buffer.from(diff));
      } catch (err) {
        console.error('[Yjs Sync Request Error]:', err);
      }
    });

    // Yjs CRDT binary delta update
    socket.on('yjs-update', ({ roomId, update }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId || !activeRooms.has(targetRoomId)) return;

      const roomData = activeRooms.get(targetRoomId);
      const participant = roomData.participants.get(socket.id);

      // Verify that viewer cannot modify the document
      if (participant && participant.role === 'viewer') {
        return; // Ignore updates from read-only viewers
      }

      try {
        const updateUint8 = toUint8Array(update);
        if (!updateUint8 || updateUint8.byteLength === 0) return;

        Y.applyUpdate(roomData.doc, updateUint8, socket.id);

        // Broadcast binary update to other peers in room
        socket.to(targetRoomId).emit('yjs-update', Buffer.from(updateUint8));
      } catch (err) {
        console.error('[Yjs Update Apply Error]:', err);
      }
    });

    // Cursor awareness update
    socket.on('awareness-update', ({ roomId, cursor, selection, user }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId) return;

      // Broadcast to other peers in room
      socket.to(targetRoomId).emit('awareness-update', {
        socketId: socket.id,
        cursor,
        selection,
        user
      });
    });

    // Host RBAC: Change role of another participant
    socket.on('change-role', ({ roomId, targetSocketId, newRole }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId || !activeRooms.has(targetRoomId)) return;

      const roomData = activeRooms.get(targetRoomId);
      const hostParticipant = roomData.participants.get(socket.id);

      // Only host can change participant roles
      if (!hostParticipant || hostParticipant.role !== 'host') {
        return socket.emit('room-error', { message: 'Only workspace host can alter participant permissions.' });
      }

      if (roomData.participants.has(targetSocketId)) {
        const target = roomData.participants.get(targetSocketId);
        target.role = newRole; // 'editor' | 'viewer'
        roomData.participants.set(targetSocketId, target);

        // Notify specific user of their role change
        io.to(targetSocketId).emit('role-changed', { newRole });

        // Broadcast updated participants list
        io.to(targetRoomId).emit('participants-update', Array.from(roomData.participants.values()));
      }
    });

    // Chat message event
    socket.on('send-chat', async ({ roomId, message }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId || !message || !message.trim()) return;

      const roomData = activeRooms.get(targetRoomId);
      const participant = roomData?.participants.get(socket.id);

      const chatItem = {
        senderName: participant?.name || 'Collaborator',
        senderId: participant?.userId || socket.id,
        avatarColor: participant?.avatarColor || '#3b82f6',
        message: message.trim(),
        timestamp: new Date()
      };

      // Broadcast to all participants in room
      io.to(targetRoomId).emit('receive-chat', chatItem);

      // Persist to MongoDB room document
      try {
        await Room.updateOne(
          { roomId: targetRoomId },
          { $push: { chatHistory: { $each: [chatItem], $slice: -200 } } }
        );
      } catch (err) {
        console.error('[Chat Persist Error]:', err);
      }
    });

    // Code execution event (Broadcasts real-time execution start and completion to room)
    socket.on('execute-code', async ({ roomId, code, language, stdin }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId) return;

      const roomData = activeRooms.get(targetRoomId);
      const participant = roomData?.participants.get(socket.id);
      const runnerName = participant?.name || 'Collaborator';

      if (participant && participant.role === 'viewer') {
        return socket.emit('room-error', { message: 'Viewers cannot trigger code execution.' });
      }

      // Notify entire room that execution started
      io.to(targetRoomId).emit('execution-started', {
        runnerName,
        language: language || 'python',
        timestamp: new Date()
      });

      // Extract code from parameter or live Y.Doc
      const sourceCode = code !== undefined ? code : (roomData ? roomData.doc.getText('monaco').toString() : '');

      const result = await executeCode({
        language: language || 'python',
        code: sourceCode,
        stdin: stdin || ''
      });

      // Broadcast execution output to all peers in room
      io.to(targetRoomId).emit('execution-completed', {
        runnerName,
        language: language || 'python',
        result,
        timestamp: new Date()
      });
    });

    // Manual Save Snapshot event
    socket.on('save-snapshot', async ({ roomId }, callback) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId) return;

      await flushRoomToDB(targetRoomId);
      if (typeof callback === 'function') {
        callback({ success: true, timestamp: new Date() });
      }
    });

    // Mode switch event (Host only)
    socket.on('switch-mode', async ({ roomId, mode, language, webTemplate }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId || !activeRooms.has(targetRoomId)) return;

      const roomData = activeRooms.get(targetRoomId);
      const hostParticipant = roomData.participants.get(socket.id);

      if (!hostParticipant || hostParticipant.role !== 'host') return;

      try {
        await Room.updateOne(
          { roomId: targetRoomId },
          { mode, ...(language && { language }), ...(webTemplate && { webTemplate }) }
        );

        io.to(targetRoomId).emit('mode-switched', { mode, language, webTemplate });
      } catch (err) {
        console.error('[Mode Switch Error]:', err);
      }
    });

    // ==========================================
    // WebRTC Peer-to-Peer Voice Chat Signaling
    // ==========================================

    // Voice Join event
    socket.on('voice-join', ({ roomId }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId || !activeRooms.has(targetRoomId)) return;

      const roomData = activeRooms.get(targetRoomId);
      const participant = roomData.participants.get(socket.id);

      // Send list of existing voice members to the joining peer
      const existingVoicePeers = Array.from(roomData.voiceMembers)
        .filter((sid) => sid !== socket.id)
        .map((sid) => ({
          socketId: sid,
          participant: roomData.participants.get(sid)
        }));

      socket.emit('voice-existing-peers', existingVoicePeers);

      // Add joining user to voice members set
      roomData.voiceMembers.add(socket.id);

      // Notify existing voice members that a new peer joined
      socket.to(targetRoomId).emit('voice-peer-joined', {
        socketId: socket.id,
        participant
      });

      console.log(`[WebRTC Voice] User '${participant?.name || socket.id}' joined voice in room: ${targetRoomId}`);
    });

    // WebRTC SDP Offer forwarding
    socket.on('voice-offer', ({ targetSocketId, offer }) => {
      io.to(targetSocketId).emit('voice-receive-offer', {
        senderSocketId: socket.id,
        offer
      });
    });

    // WebRTC SDP Answer forwarding
    socket.on('voice-answer', ({ targetSocketId, answer }) => {
      io.to(targetSocketId).emit('voice-receive-answer', {
        senderSocketId: socket.id,
        answer
      });
    });

    // WebRTC ICE Candidate forwarding
    socket.on('voice-ice-candidate', ({ targetSocketId, candidate }) => {
      io.to(targetSocketId).emit('voice-receive-ice-candidate', {
        senderSocketId: socket.id,
        candidate
      });
    });

    // Web Audio API active-speaker state broadcast
    socket.on('voice-speaking', ({ roomId, isSpeaking }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId) return;

      socket.to(targetRoomId).emit('voice-peer-speaking', {
        socketId: socket.id,
        isSpeaking: !!isSpeaking
      });
    });

    // Voice mute & deafen state broadcast
    socket.on('voice-state', ({ roomId, isMuted, isDeafened }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId) return;

      socket.to(targetRoomId).emit('voice-peer-state', {
        socketId: socket.id,
        isMuted: !!isMuted,
        isDeafened: !!isDeafened
      });
    });

    // Voice Leave event
    socket.on('voice-leave', ({ roomId }) => {
      const targetRoomId = (roomId || currentRoomId)?.trim().toUpperCase();
      if (!targetRoomId || !activeRooms.has(targetRoomId)) return;

      const roomData = activeRooms.get(targetRoomId);
      roomData.voiceMembers.delete(socket.id);

      socket.to(targetRoomId).emit('voice-peer-left', {
        socketId: socket.id
      });

      console.log(`[WebRTC Voice] User '${socket.id}' left voice in room: ${targetRoomId}`);
    });

    // Disconnect event
    socket.on('disconnect', async () => {
      if (!currentRoomId || !activeRooms.has(currentRoomId)) return;

      const roomData = activeRooms.get(currentRoomId);
      const participant = roomData.participants.get(socket.id);

      roomData.participants.delete(socket.id);
      if (roomData.voiceMembers) {
        roomData.voiceMembers.delete(socket.id);
        socket.to(currentRoomId).emit('voice-peer-left', { socketId: socket.id });
      }

      // Remove remote cursor for others
      socket.to(currentRoomId).emit('awareness-remove', { socketId: socket.id });

      // If room host left and participants remain, elect a new host
      if (roomData.hostSocketId === socket.id && roomData.participants.size > 0) {
        const nextSocketId = roomData.participants.keys().next().value;
        const nextHost = roomData.participants.get(nextSocketId);
        nextHost.role = 'host';
        roomData.hostSocketId = nextSocketId;
        io.to(nextSocketId).emit('role-changed', { newRole: 'host' });
      }

      // Broadcast updated participants list
      io.to(currentRoomId).emit('participants-update', Array.from(roomData.participants.values()));

      console.log(`[Socket.io] User '${participant?.name || socket.id}' left room: ${currentRoomId}`);

      // If room is now empty, flush final snapshot and free memory
      if (roomData.participants.size === 0) {
        console.log(`[Socket.io] Room ${currentRoomId} is now empty. Flushing and cleaning memory.`);
        await flushRoomToDB(currentRoomId);
        activeRooms.delete(currentRoomId);
      }
    });
  });
}

module.exports = {
  initializeRoomSocket,
  getOrCreateRoomData,
  flushRoomToDB
};
