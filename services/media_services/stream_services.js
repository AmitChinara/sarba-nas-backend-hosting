const crypto = require('crypto');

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
    for (const [code, room] of rooms.entries()) {
        if (now - room.updatedAt > ROOM_TTL_MS) rooms.delete(code);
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

const createRoom = ({ displayName }) => {
    cleanExpiredRooms();
    if (typeof displayName !== 'string' || displayName.trim().length < 2 || displayName.trim().length > 24) {
        const error = new Error('Display name must be between 2 and 24 characters.');
        error.status = 400;
        throw error;
    }

    const roomCode = createRoomCode();
    const token = createToken();
    const now = Date.now();
    const room = {
        roomCode,
        host: { displayName: displayName.trim(), token },
        guest: null,
        createdAt: now,
        updatedAt: now
    };
    rooms.set(roomCode, room);
    return { ...publicRoom(room), role: 'host', participantToken: token };
};

const joinRoom = ({ roomCode, displayName }) => {
    cleanExpiredRooms();
    if (typeof displayName !== 'string' || displayName.trim().length < 2 || displayName.trim().length > 24) {
        const error = new Error('Display name must be between 2 and 24 characters.');
        error.status = 400;
        throw error;
    }

    const room = rooms.get(String(roomCode || '').trim().toUpperCase());
    if (!room) {
        const error = new Error('Room not found or expired.');
        error.status = 404;
        throw error;
    }
    if (room.guest) {
        const error = new Error('Room already has a guest.');
        error.status = 409;
        throw error;
    }
    if (room.host.displayName.toLowerCase() === displayName.trim().toLowerCase()) {
        const error = new Error('Host and guest must use different display names.');
        error.status = 400;
        throw error;
    }

    const token = createToken();
    room.guest = { displayName: displayName.trim(), token };
    room.updatedAt = Date.now();
    return { ...publicRoom(room), role: 'guest', participantToken: token };
};

const getRoom = ({ roomCode, participantToken }) => {
    cleanExpiredRooms();
    const room = rooms.get(String(roomCode || '').trim().toUpperCase());
    if (!room) {
        const error = new Error('Room not found or expired.');
        error.status = 404;
        throw error;
    }
    const participant = [room.host, room.guest].find(item => item && item.token === participantToken);
    if (!participant) {
        const error = new Error('Invalid participant token.');
        error.status = 403;
        throw error;
    }
    room.updatedAt = Date.now();
    return { ...publicRoom(room), role: participant === room.host ? 'host' : 'guest' };
};

const leaveRoom = ({ roomCode, participantToken }) => {
    cleanExpiredRooms();
    const room = rooms.get(String(roomCode || '').trim().toUpperCase());
    if (!room) {
        const error = new Error('Room not found or expired.');
        error.status = 404;
        throw error;
    }
    if (room.host.token === participantToken) {
        rooms.delete(room.roomCode);
        return { roomCode: room.roomCode, closed: true };
    }
    if (room.guest?.token === participantToken) {
        room.guest = null;
        room.updatedAt = Date.now();
        return { roomCode: room.roomCode, closed: false };
    }
    const error = new Error('Invalid participant token.');
    error.status = 403;
    throw error;
};

module.exports = { createRoom, joinRoom, getRoom, leaveRoom };
