
const helper = require('@root/utils/helpers/bingo_helpers');

const data = [];

const setUserName = (req, res) => {
    let userName = req.body?.userName;

    if (typeof userName !== 'string' || !userName.trim()) {
        return res.status(400).json({
            status: 'error',
            message: 'User name is required'
        });
    }

    userName = userName.trim();

    return res.status(200).json({
        status: 'success',
        userName
    });
};

const getRoomCode = (req, res) => {
    const userName = req.body?.userName;

    if (typeof userName !== 'string' || !userName.trim()) {
        return res.status(400).json({
            status: 'error',
            message: 'User name is required'
        });
    }

    const userName1 = userName.trim();
    const roomCode = helper.generateUniqueRoomCode(data);

    const roomDetails = {
        roomCode,
        userName1,
        userName2: ''
    };

    data.push(roomDetails);

    return res.status(200).json({
        status: 'success',
        roomCode,
        player1: userName1
    });
};

const joinRoom = (req, res) => {
    const roomCode = req.body?.roomCode;
    const userName2 = req.body?.userName;

    if (typeof roomCode !== 'string' || !roomCode.trim()) {
        return res.status(400).json({
            status: 'error',
            message: 'Room code is required'
        });
    }

    if (typeof userName2 !== 'string' || !userName2.trim()) {
        return res.status(400).json({
            status: 'error',
            message: 'User name is required'
        });
    }

    const normalizedRoomCode = roomCode.trim().toUpperCase();
    const normalizedUserName = userName2.trim();

    const room = data.find(
        room => room.roomCode === normalizedRoomCode
    );

    if (!room) {
        return res.status(404).json({
            status: 'error',
            message: 'Invalid room code'
        });
    }

    if (room.userName2) {
        return res.status(409).json({
            status: 'error',
            message: 'Room is already full'
        });
    }

    helper.linkUserToRoom(
        data,
        normalizedRoomCode,
        normalizedUserName
    );

    return res.status(200).json({
        status: 'success',
        roomCode: room.roomCode,
        player1: room.userName1,
        player2: room.userName2
    });
};

const startGame = (req, res) => {
    const roomCode = req.body?.roomCode;

    if (typeof roomCode !== 'string' || !roomCode.trim()) {
        return res.status(400).json({
            status: 'error',
            message: 'Room code is required'
        });
    }

    const normalizedRoomCode = roomCode.trim().toUpperCase();

    const room = data.find(
        room => room.roomCode === normalizedRoomCode
    );

    if (!room) {
        return res.status(404).json({
            status: 'error',
            message: 'Invalid room code'
        });
    }

    if (!room.userName2) {
        return res.status(400).json({
            status: 'error',
            message: 'Waiting for second player'
        });
    }

    return res.status(200).json({
        status: 'success',
        message: `Game started successfully between ${room.userName1} and ${room.userName2}`,
        roomCode: room.roomCode
    });
};

module.exports = {
    setUserName,
    getRoomCode,
    joinRoom,
    startGame
};
