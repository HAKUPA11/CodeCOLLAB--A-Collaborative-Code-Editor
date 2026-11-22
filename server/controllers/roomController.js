const {
  Room,
  DEFAULT_PYTHON_CODE,
  DEFAULT_JAVA_CODE,
  DEFAULT_C_CODE,
  DEFAULT_CPP_CODE,
  DEFAULT_WEB_FILES
} = require('../models/Room');
const { generateUniqueRoomCode } = require('../utils/roomCode');
const { executeCode } = require('../utils/codeExecutor');

/**
 * Get starter template code for compiler mode based on chosen language
 */
function getStarterCode(language) {
  switch (language) {
    case 'java':
      return DEFAULT_JAVA_CODE;
    case 'c':
      return DEFAULT_C_CODE;
    case 'cpp':
      return DEFAULT_CPP_CODE;
    case 'python':
    default:
      return DEFAULT_PYTHON_CODE;
  }
}

// @desc    Create a new collaborative room
// @route   POST /api/rooms
// @access  Public (Registered or Guest)
const createRoom = async (req, res) => {
  try {
    const { name, mode = 'compiler', language = 'python', webTemplate = 'vanilla', guestName } = req.body;

    const roomId = await generateUniqueRoomCode();
    const compilerCode = getStarterCode(language);

    const roomData = {
      roomId,
      name: (name && name.trim()) ? name.trim() : 'Collaborative Workspace',
      mode: ['compiler', 'webdev'].includes(mode) ? mode : 'compiler',
      language: ['python', 'java', 'c', 'cpp'].includes(language) ? language : 'python',
      webTemplate: ['vanilla', 'react-tailwind'].includes(webTemplate) ? webTemplate : 'vanilla',
      compilerCode,
      webFiles: { ...DEFAULT_WEB_FILES },
      chatHistory: [],
      participants: []
    };

    if (req.user) {
      roomData.hostId = req.user._id;
      roomData.participants = [req.user._id];
    } else if (guestName) {
      roomData.hostGuestName = guestName.trim();
    }

    const room = await Room.create(roomData);

    return res.status(201).json({
      success: true,
      room
    });
  } catch (error) {
    console.error('[Create Room Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to create room'
    });
  }
};

// @desc    Get room details by 6-char code
// @route   GET /api/rooms/:roomId
// @access  Public
const getRoomByCode = async (req, res) => {
  try {
    const roomId = (req.params.roomId || '').trim().toUpperCase();

    if (!roomId || roomId.length !== 6) {
      return res.status(400).json({
        success: false,
        message: 'Invalid room code format. Must be a 6-character alphanumeric code.'
      });
    }

    const room = await Room.findOne({ roomId })
      .populate('hostId', 'name email avatarColor')
      .populate('participants', 'name email avatarColor');

    if (!room) {
      return res.status(404).json({
        success: false,
        message: `Room with code '${roomId}' was not found. Please verify the code.`
      });
    }

    // If an authenticated user enters the room and is not recorded in participants, add them
    if (req.user && !room.participants.some(p => p._id.toString() === req.user._id.toString())) {
      room.participants.push(req.user._id);
      await room.save();
    }

    return res.status(200).json({
      success: true,
      room
    });
  } catch (error) {
    console.error('[Get Room Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve room details'
    });
  }
};

// @desc    List user's saved workspaces
// @route   GET /api/rooms
// @access  Public (Filtered for logged-in user or guest query)
const getUserRooms = async (req, res) => {
  try {
    let query = {};

    if (req.user) {
      // Find rooms hosted or participated in by this registered user
      query = {
        $or: [
          { hostId: req.user._id },
          { participants: req.user._id }
        ]
      };
    } else if (req.query.guestName) {
      // If guest queries their created rooms by name
      query = { hostGuestName: req.query.guestName.trim() };
    } else {
      // Return recent public demo rooms
      query = {};
    }

    const rooms = await Room.find(query)
      .populate('hostId', 'name email avatarColor')
      .sort({ updatedAt: -1 })
      .limit(30);

    return res.status(200).json({
      success: true,
      count: rooms.length,
      rooms
    });
  } catch (error) {
    console.error('[Get User Rooms Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve workspaces'
    });
  }
};

// @desc    Delete room (Host only)
// @route   DELETE /api/rooms/:roomId
// @access  Protected / Host only
const deleteRoom = async (req, res) => {
  try {
    const roomId = (req.params.roomId || '').trim().toUpperCase();
    const room = await Room.findOne({ roomId });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    // Verify host permission
    let isAuthorized = false;

    if (req.user && room.hostId && room.hostId.toString() === req.user._id.toString()) {
      isAuthorized = true;
    } else if (
      room.hostGuestName &&
      (req.body.guestName === room.hostGuestName || req.headers['x-guest-name'] === room.hostGuestName)
    ) {
      isAuthorized = true;
    } else if (!room.hostId && !room.hostGuestName) {
      // Anonymous room can be cleaned up
      isAuthorized = true;
    }

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Only the host of this workspace can delete it.'
      });
    }

    await Room.deleteOne({ _id: room._id });

    return res.status(200).json({
      success: true,
      message: `Workspace '${room.name}' (${roomId}) successfully deleted.`
    });
  } catch (error) {
    console.error('[Delete Room Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete workspace'
    });
  }
};

// @desc    Save snapshot of room code and files
// @route   PUT /api/rooms/:roomId/snapshot
// @access  Public
const saveRoomSnapshot = async (req, res) => {
  try {
    const roomId = (req.params.roomId || '').trim().toUpperCase();
    const { compilerCode, webFiles, mode, language, webTemplate } = req.body;

    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    if (compilerCode !== undefined) room.compilerCode = compilerCode;
    if (webFiles !== undefined) room.webFiles = { ...room.webFiles, ...webFiles };
    if (mode && ['compiler', 'webdev'].includes(mode)) room.mode = mode;
    if (language && ['python', 'java', 'c', 'cpp'].includes(language)) room.language = language;
    if (webTemplate && ['vanilla', 'react-tailwind'].includes(webTemplate)) room.webTemplate = webTemplate;

    await room.save();

    return res.status(200).json({
      success: true,
      message: 'Workspace snapshot saved successfully',
      room
    });
  } catch (error) {
    console.error('[Save Snapshot Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to save snapshot'
    });
  }
};

// @desc    Execute code locally on server
// @route   POST /api/rooms/:roomId/execute
// @access  Public
const executeRoomCode = async (req, res) => {
  try {
    const { code, language, stdin = '' } = req.body;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'No code provided for execution'
      });
    }

    const result = await executeCode({
      language: language || 'python',
      code,
      stdin
    });

    return res.status(200).json({
      success: true,
      result
    });
  } catch (error) {
    console.error('[Execute Room Code Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Execution failed'
    });
  }
};

module.exports = {
  createRoom,
  getRoomByCode,
  getUserRooms,
  deleteRoom,
  saveRoomSnapshot,
  executeRoomCode
};
