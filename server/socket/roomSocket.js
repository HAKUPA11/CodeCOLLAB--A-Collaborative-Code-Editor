const Y = require('yjs');
const { Room } = require('../models/Room');
const { executeCode } = require('../utils/codeExecutor');

// Active rooms cache: roomId -> { doc, saveTimeout, participants: Map<socketId, participantData>, hostSocketId }
const activeRooms = new Map();

/**
 * Get or initialize in-memory Yjs Document for a room
 */
async function getOrCreateRoomData(roomId) {
  if (activeRooms.has(roomId)) {
    return activeRooms.get(roomId);
  }

  // Load from MongoDB
  const dbRoom = await Room.findOne({ roomId });
  const yDoc = new Y.Doc();

  // Initialize with persisted code
  const initialCode = dbRoom?.compilerCode || '';
  const yText = yDoc.getText('monaco');
  yText.insert(0, initialCode);

  const roomData = {
    doc: yDoc,
    saveTimeout: null,
    participants: new Map(),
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
        await Room.updateOne({ roomId }, { compilerCode: currentCode });
        console.log(`[MongoDB Auto-Save] Room ${roomId} flushed successfully (length: ${currentCode.length})`);
      } catch (err) {
        console.error(`[MongoDB Auto-Save Error] Room ${roomId}:`, err);
      }
    }, 5000);
  });

  activeRooms.set(roomId, roomData);
  return roomData;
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
    await Room.updateOne({ roomId }, { compilerCode: currentCode });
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
        socket.emit('yjs-sync-step-1', fullDocUpdate);

        // 2. Broadcast updated participant list to everyone in room
        io.to(currentRoomId).emit('participants-update', Array.from(roomData.participants.values()));

        console.log(`[Socket.io] User '${participant.name}' (${role}) joined room: ${currentRoomId}`);
      } catch (err) {
        console.error(`[Socket.io Join Error]:`, err);
        socket.emit('room-error', { message: 'Failed to initialize workspace' });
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
        const updateUint8 = update instanceof Uint8Array ? update : new Uint8Array(update);
        Y.applyUpdate(roomData.doc, updateUint8, socket.id);

        // Broadcast binary update to other peers in room
        socket.to(targetRoomId).emit('yjs-update', update);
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

    // Disconnect event
    socket.on('disconnect', async () => {
      if (!currentRoomId || !activeRooms.has(currentRoomId)) return;

      const roomData = activeRooms.get(currentRoomId);
      const participant = roomData.participants.get(socket.id);

      roomData.participants.delete(socket.id);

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
