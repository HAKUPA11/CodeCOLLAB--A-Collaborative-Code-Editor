const express = require('express');
const router = express.Router();
const {
  createRoom,
  getRoomByCode,
  getUserRooms,
  deleteRoom,
  saveRoomSnapshot,
  executeRoomCode
} = require('../controllers/roomController');
const { optionalAuth } = require('../middleware/auth');

// Room endpoints (all use optionalAuth to support both registered JWT users and guests)
router.post('/', optionalAuth, createRoom);
router.get('/', optionalAuth, getUserRooms);
router.get('/:roomId', optionalAuth, getRoomByCode);
router.delete('/:roomId', optionalAuth, deleteRoom);
router.put('/:roomId/snapshot', optionalAuth, saveRoomSnapshot);
router.post('/:roomId/execute', optionalAuth, executeRoomCode);

module.exports = router;
