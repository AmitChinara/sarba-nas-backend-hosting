const express = require('express');
const router = express.Router();

const genericController = require('@root/controllers/generic_controller');
const gameController = require('@root/controllers/game_controller');

// Generic routes
router.use('/generic', genericController);
router.use('/games', gameController);

module.exports = router;