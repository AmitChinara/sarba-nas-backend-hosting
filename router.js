const express = require('express');
const router = express.Router();

const genericController = require('@root/controllers/generic_controller');
const gameController = require('@root/controllers/games/game_controller');
const mediaController = require('@root/controllers/media/media_controller');

router.use('/generic', genericController);
router.use('/games', gameController);
router.use('/media', mediaController);

module.exports = router;