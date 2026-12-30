const express = require('express');
const router = express.Router();

const streamController = require('@root/controllers/media/stream_controller');
const inputController = require('@root/controllers/media/input_controller');
router.use('/stream', streamController);
router.use('/input', inputController);

module.exports = router;
