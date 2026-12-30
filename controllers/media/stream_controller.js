const express = require('express');
const router = express.Router();

const streamService = require('@root/services/media_services/stream_services');

const sendError = (res, error) => res.status(error.status || 500).json({
    status: 'error',
    message: error.message || 'An unexpected error occurred.'
});

router.post('/rooms', (req, res) => {
    try {
        const room = streamService.createRoom(req.body || {});
        return res.status(201).json({ status: 'success', ...room });
    } catch (error) {
        return sendError(res, error);
    }
});

router.post('/rooms/:roomCode/join', (req, res) => {
    try {
        const room = streamService.joinRoom({ ...req.body, roomCode: req.params.roomCode });
        return res.status(200).json({ status: 'success', ...room });
    } catch (error) {
        return sendError(res, error);
    }
});

router.get('/rooms/:roomCode', (req, res) => {
    try {
        const room = streamService.getRoom({
            roomCode: req.params.roomCode,
            participantToken: req.get('x-participant-token')
        });
        return res.json({ status: 'success', ...room });
    } catch (error) {
        return sendError(res, error);
    }
});

router.post('/rooms/:roomCode/leave', (req, res) => {
    try {
        const result = streamService.leaveRoom({
            roomCode: req.params.roomCode,
            participantToken: req.get('x-participant-token') || req.body?.participantToken
        });
        return res.json({ status: 'success', ...result });
    } catch (error) {
        return sendError(res, error);
    }
});

module.exports = router;
