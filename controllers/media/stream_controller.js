const express = require('express');
const router = express.Router();

const streamService = require('@root/services/media_services/stream_services');
const logger = require('@root/utils/logger');

const sendError = (res, error) => {
    // Expected validation errors (4xx) are already logged by the service;
    // only unexpected errors get a full stack trace.
    if (!error.status || error.status >= 500) {
        logger.error('stream controller unexpected error', {
            status: error.status || 500,
            message: error.message,
            stack: error.stack
        });
    }
    return res.status(error.status || 500).json({
        status: 'error',
        message: error.message || 'An unexpected error occurred.'
    });
};

router.get('/rooms', (req, res) => {
    try {
        const rooms = streamService.listRooms();
        return res.json({ status: 'success', rooms });
    } catch (error) {
        return sendError(res, error);
    }
});

router.post('/rooms', (req, res) => {
    try {
        const room = streamService.createRoom(req.body || {});
        // Spread first so the room's own `status` (waiting/ready) doesn't
        // overwrite the fixed response `status: 'success'` contract.
        return res.status(201).json({ ...room, status: 'success' });
    } catch (error) {
        return sendError(res, error);
    }
});

router.post('/rooms/:roomCode/join', (req, res) => {
    try {
        const room = streamService.joinRoom({ ...req.body, roomCode: req.params.roomCode });
        return res.status(200).json({ ...room, status: 'success' });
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
        return res.json({ ...room, status: 'success' });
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
