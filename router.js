const express = require('express');
const path = require('path');
const router = express.Router();

const genericController = require('@root/controllers/generic_controller');
const gameController = require('@root/controllers/games/game_controller');
const mediaController = require('@root/controllers/media/media_controller');

router.use('/generic', genericController);
router.use('/games', gameController);
router.use('/media', mediaController);

// Serve the remote-input test page so it can be opened from any device on the LAN.
router.get('/test-input', (req, res) => {
    res.sendFile(path.join(__dirname, 'ai', 'features', 'remote-input', 'test-input-page.html'));
});

module.exports = router;