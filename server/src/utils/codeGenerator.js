const crypto = require('crypto');

const ALPHANUMERIC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generate a unique exam room code (e.g. QG-8392), verifying uniqueness against ExamModel.
 */
async function generateUniqueRoomCode(ExamModel) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const digits = crypto.randomInt(1000, 10000);
    const code = `QG-${digits}`;
    const exists = await ExamModel.exists({ roomCode: code });
    if (!exists) return code;
  }

  // Fallback to 6 uppercase alphanumeric characters if 4-digit pool is congested
  for (let attempt = 0; attempt < 20; attempt += 1) {
    let suffix = '';
    for (let i = 0; i < 6; i += 1) {
      suffix += ALPHANUMERIC[crypto.randomInt(0, ALPHANUMERIC.length)];
    }
    const code = `QG-${suffix}`;
    const exists = await ExamModel.exists({ roomCode: code });
    if (!exists) return code;
  }

  throw new Error('Unable to generate a unique room code');
}

module.exports = { generateUniqueRoomCode };
