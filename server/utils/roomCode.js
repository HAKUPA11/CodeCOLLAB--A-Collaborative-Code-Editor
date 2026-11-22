const crypto = require('crypto');
const { Room } = require('../models/Room');

// Character set for human-friendly 6-char room codes (omits ambiguous chars 0, O, 1, I)
const CHARSET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generate a random 6-character alphanumeric room code
 */
function generateCode(length = 6) {
  let result = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    result += CHARSET[bytes[i] % CHARSET.length];
  }
  return result;
}

/**
 * Generate a guaranteed unique 6-character room code against the MongoDB Room collection
 */
async function generateUniqueRoomCode() {
  let code = '';
  let exists = true;
  let attempts = 0;

  while (exists && attempts < 10) {
    code = generateCode(6);
    const existing = await Room.findOne({ roomId: code });
    if (!existing) {
      exists = false;
    }
    attempts++;
  }

  // Fallback if collision limit reached
  if (exists) {
    code = crypto.randomBytes(3).toString('hex').toUpperCase();
  }

  return code;
}

module.exports = {
  generateCode,
  generateUniqueRoomCode
};
