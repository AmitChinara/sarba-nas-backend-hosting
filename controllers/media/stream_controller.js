const express = require('express');
const router = express.Router();

const streamService = require('@root/services/media_services/stream_services');

// Capability/status endpoint. Actual capture and WebRTC transport run in the host agent.
router.get('/status', (req, res) => {
    res.status(200).json(streamService.getStatus());
});

module.exports = router;
