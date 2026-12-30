const express = require('express');
const router = express.Router();

const streamController = require('@root/controllers/media/stream_controller');
const inputController = require('@root/controllers/media/input_controller');
const mediaService = require('@root/services/media_services/media_services');

router.get('/health', (req, res) => {
    res.status(200).json(mediaService.getHealth());
});

router.use('/stream', streamController);
router.use('/input', inputController);

module.exports = router;
