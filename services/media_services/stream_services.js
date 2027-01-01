const crypto = require('crypto');
const logger = require('@root/utils/logger');

const rooms = new Map();
const ROOM_CODE_LENGTH = 6;
const ROOM_TTL_MS = 30 * 60 * 1000;

const createToken = () => crypto.randomBytes(32).toString('hex');
const createRoomCode = () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code;
    do {
        code = Array.from(crypto.randomBytes(ROOM_CODE_LENGTH), byte => alphabet[byte % alphabet.length]).join('');
    } while (rooms.has(code));
    return code;
};

const cleanExpiredRooms = () => {
    const now = Date.now();
    const expired = [];
    for (const [code, room] of rooms.entries()) {
        if (now - room.updatedAt > ROOM_TTL_MS) {
            expired.push(code);
            rooms.delete(code);
        }
    }
    if (expired.length > 0) {
        logger.info('Expired rooms cleaned', { expired: expired.join(','), remaining: rooms.size });
    }
};

const publicRoom = room => ({
    roomCode: room.roomCode,
    status: room.guest ? 'ready' : 'waiting',
    host: room.host.displayName,
    guest: room.guest?.displayName || null,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt
});

// Public listing entry — never exposes tokens or the room password.
const publicRoomListing = room => ({
    roomCode: room.roomCode,
    status: room.guest ? 'ready' : 'waiting',
    host: room.host.displayName,
    guest: room.guest?.displayName || null,
    hasPassword: Boolean(room.password),
    createdAt: room.createdAt,
    updatedAt: room.updatedAt
});

const validateDisplayName = (displayName) => {
    if (typeof displayName !== 'string' || displayName.trim().length < 2 || displayName.trim().length > 24) {
        logger.warn('rejected: invalid display name', { displayName });
        const error = new Error('Display name must be between 2 and 24 characters.');
        error.status = 400;
        throw error;
    }
    return displayName.trim();
};

const validatePassword = (password) => {
    if (typeof password !== 'string' || password.trim().length < 4 || password.trim().length > 64) {
        logger.warn('rejected: invalid password', { length: password?.length });
        const error = new Error('Password must be between 4 and 64 characters.');
        error.status = 400;
        throw error;
    }
    return password.trim();
};

const listRooms = () => {
    cleanExpiredRooms();
    return Array.from(rooms.values())
        .map(publicRoomListing)
        .sort((a, b) => a.createdAt - b.createdAt);
};

const createRoom = ({ displayName, password }) => {
    logger.info('createRoom requested', { displayName, activeRooms: rooms.size });
    cleanExpiredRooms();
    const name = validateDisplayName(displayName);
    const roomPassword = validatePassword(password);

    const roomCode = createRoomCode();
    const token = createToken();
    const now = Date.now();
    const room = {
        roomCode,
        host: { displayName: name, token },
        guest: null,
        password: roomPassword,
        createdAt: now,
        updatedAt: now
    };
    rooms.set(roomCode, room);
    logger.info('createRoom success', { roomCode, host: room.host.displayName, totalRooms: rooms.size });
    return { ...publicRoom(room), role: 'host', participantToken: token };
};

const joinRoom = ({ roomCode, displayName, password }) => {
    logger.info('joinRoom requested', { roomCode, displayName, activeRooms: rooms.size });
    cleanExpiredRooms();
    const name = validateDisplayName(displayName);

    const room = rooms.get(String(roomCode || '').trim().toUpperCase());
    if (!room) {
        logger.warn('joinRoom rejected: room not found', { roomCode });
        const error = new Error('Room not found or expired.');
        error.status = 404;
        throw error;
    }
    if (room.password && room.password !== String(password || '').trim()) {
        logger.warn('joinRoom rejected: wrong password', { roomCode });
        const error = new Error('Incorrect room password.');
        error.status = 403;
        throw error;
    }
    if (room.guest) {
        logger.warn('joinRoom rejected: room already full', { roomCode });
        const error = new Error('Room already has a guest.');
        error.status = 409;
        throw error;
    }
    if (room.host.displayName.toLowerCase() === name.toLowerCase()) {
        logger.warn('joinRoom rejected: duplicate display name', { roomCode, displayName });
        const error = new Error('Host and guest must use different display names.');
        error.status = 400;
        throw error;
    }

    const token = createToken();
    room.guest = { displayName: name, token };
    room.updatedAt = Date.now();
    logger.info('joinRoom success', { roomCode, guest: room.guest.displayName });
    return { ...publicRoom(room), role: 'guest', participantToken: token };
};

const getRoom = ({ roomCode, participantToken }) => {
    logger.info('getRoom requested', { roomCode });
    cleanExpiredRooms();
    const room = rooms.get(String(roomCode || '').trim().toUpperCase());
    if (!room) {
        logger.warn('getRoom rejected: room not found', { roomCode });
        const error = new Error('Room not found or expired.');
        error.status = 404;
        throw error;
    }
    const participant = [room.host, room.guest].find(item => item && item.token === participantToken);
    if (!participant) {
        logger.warn('getRoom rejected: invalid participant token', { roomCode });
        const error = new Error('Invalid participant token.');
        error.status = 403;
        throw error;
    }
    room.updatedAt = Date.now();
    logger.info('getRoom success', { roomCode, role: participant === room.host ? 'host' : 'guest' });
    return { ...publicRoom(room), role: participant === room.host ? 'host' : 'guest' };
};

const leaveRoom = ({ roomCode, participantToken }) => {
    logger.info('leaveRoom requested', { roomCode });
    cleanExpiredRooms();
    const room = rooms.get(String(roomCode || '').trim().toUpperCase());
    if (!room) {
        logger.warn('leaveRoom rejected: room not found', { roomCode });
        const error = new Error('Room not found or expired.');
        error.status = 404;
        throw error;
    }
    if (room.host.token === participantToken) {
        rooms.delete(room.roomCode);
        logger.info('leaveRoom success: room closed by host', { roomCode });
        return { roomCode: room.roomCode, closed: true };
    }
    if (room.guest?.token === participantToken) {
        room.guest = null;
        room.updatedAt = Date.now();
        logger.info('leaveRoom success: guest left', { roomCode });
        return { roomCode: room.roomCode, closed: false };
    }
    logger.warn('leaveRoom rejected: invalid participant token', { roomCode });
    const error = new Error('Invalid participant token.');
    error.status = 403;
    throw error;
};

// Lightweight auth used by the WebSocket signaling upgrade: returns
// { role, room } when the token matches the host or guest, otherwise null.
const authenticateParticipant = ({ roomCode, participantToken }) => {
    cleanExpiredRooms();
    const room = rooms.get(String(roomCode || '').trim().toUpperCase());
    if (!room) return null;
    if (room.host.token === participantToken) return { role: 'host', room };
    if (room.guest?.token === participantToken) return { role: 'guest', room };
    return null;
};

module.exports = { createRoom, joinRoom, getRoom, leaveRoom, listRooms, authenticateParticipant };
