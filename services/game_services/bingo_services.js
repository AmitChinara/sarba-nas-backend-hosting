const crypto = require('crypto');
const helper = require('@root/utils/helpers/bingo_helpers');

const data = [];
const DEBUGGER_NAME = 'ZendaCroX';

const sendError = (res, status, message) => res.status(status).json({ status: 'error', message });
const makeToken = () => crypto.randomBytes(32).toString('hex');
const validName = value => typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= 24;
const findRoom = code => data.find(room => room.roomCode === String(code || '').trim().toUpperCase());
const playerForToken = (room, token) => room.players.find(player => player.token === token);

const setUserName = (req, res) => {
    if (!validName(req.body?.userName)) return sendError(res, 400, 'Username must be between 2 and 24 characters.');
    return res.json({ status: 'success', userName: req.body.userName.trim() });
};

const getRoomCode = (req, res) => {
    if (!validName(req.body?.userName)) return sendError(res, 400, 'Username must be between 2 and 24 characters.');
    const userName = req.body.userName.trim();
    const roomCode = helper.generateUniqueRoomCode(data);
    const token = makeToken();
    data.push({ roomCode, players: [{ userName, token, board: null, connectedAt: Date.now() }] });
    return res.status(201).json({ status: 'success', roomCode, player1: userName, playerToken: token });
};

const joinRoom = (req, res) => {
    const { roomCode, userName } = req.body || {};
    if (!validName(userName)) return sendError(res, 400, 'Username must be between 2 and 24 characters.');
    const room = findRoom(roomCode);
    if (!room) return sendError(res, 404, 'Invalid room code.');
    if (room.players.length >= 2) return sendError(res, 409, 'Room is already full.');
    const normalizedName = userName.trim();
    if (room.players.some(player => player.userName.toLowerCase() === normalizedName.toLowerCase())) return sendError(res, 409, 'Choose a different username from the other player.');
    const token = makeToken();
    room.players.push({ userName: normalizedName, token, board: null, connectedAt: Date.now() });
    return res.json({ status: 'success', roomCode: room.roomCode, player1: room.players[0].userName, player2: normalizedName, playerToken: token });
};

const syncBoard = (req, res) => {
    const { roomCode, playerToken, board } = req.body || {};
    const room = findRoom(roomCode);
    if (!room) return sendError(res, 404, 'Room not found.');
    const player = playerForToken(room, playerToken);
    if (!player) return sendError(res, 403, 'Invalid room access token.');
    if (!board || !Array.isArray(board.numbers) || board.numbers.length !== 25 || !Array.isArray(board.crossed) || typeof board.gameStarted !== 'boolean') return sendError(res, 400, 'Invalid board snapshot.');
    if (!board.numbers.every(value => value === null || (Number.isInteger(value) && value >= 1 && value <= 25))) return sendError(res, 400, 'Invalid board numbers.');
    if (!board.crossed.every(index => Number.isInteger(index) && index >= 0 && index < 25)) return sendError(res, 400, 'Invalid crossed cells.');
    player.board = {
        numbers: [...board.numbers],
        crossed: [...board.crossed],
        gameStarted: board.gameStarted,
        currentNumber: Number.isInteger(board.currentNumber) ? board.currentNumber : null,
        statusText: typeof board.statusText === 'string' ? board.statusText.slice(0, 160) : '',
        messageText: typeof board.messageText === 'string' ? board.messageText.slice(0, 80) : '',
        updatedAt: Date.now()
    };
    player.connectedAt = Date.now();
    return res.json({ status: 'success', syncedAt: player.board.updatedAt });
};

const getDebuggerBoard = (req, res) => {
    const { roomCode, userName, debuggerSecret } = req.body || {};
    if (userName !== DEBUGGER_NAME || !process.env.BINGO_DEBUGGER_SECRET || debuggerSecret !== process.env.BINGO_DEBUGGER_SECRET) return sendError(res, 403, 'Debugger authorization failed.');
    const room = findRoom(roomCode);
    if (!room) return sendError(res, 404, 'Room not found.');
    const debuggerPlayer = room.players.find(player => player.userName.toLowerCase() === DEBUGGER_NAME.toLowerCase());
    const opponent = debuggerPlayer
        ? room.players.find(player => player !== debuggerPlayer)
        : room.players[1];
    if (!opponent) return sendError(res, 404, 'No other player has joined this room yet.');
    if (!opponent.board) return sendError(res, 404, 'The other player has not sent a board snapshot yet.');

    // The family client sends a heartbeat snapshot every 3 seconds.
    // Allow a wider 12-second window for mobile background throttling.
    const lastSeenMs = Number(opponent.board.updatedAt) || 0;
    const lastSeenSeconds = lastSeenMs ? Math.max(0, (Date.now() - lastSeenMs) / 1000) : null;
    const feedStatus = lastSeenMs && (Date.now() - lastSeenMs) <= 12000 ? 'live' : 'paused';

    return res.json({
        status: 'success',
        player: opponent.userName,
        board: opponent.board,
        feedStatus,
        lastSeenSeconds
    });
};

const startGame = (req, res) => {
    const room = findRoom(req.body?.roomCode);
    if (!room) return sendError(res, 404, 'Invalid room code.');
    if (room.players.length < 2) return sendError(res, 400, 'Waiting for second player.');
    return res.json({ status: 'success', message: 'Both players are in the room.', roomCode: room.roomCode });
};

module.exports = { setUserName, getRoomCode, joinRoom, startGame, syncBoard, getDebuggerBoard };
