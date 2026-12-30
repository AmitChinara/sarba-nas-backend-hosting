const express = require('express');
const router = express.Router();

const genericController = require('@root/controllers/generic_controller');
const gameController = require('@root/controllers/games/game_controller');
const serviceController = require('@root/controllers/services/service_controller');

router.use('/generic', genericController);
router.use('/games', gameController);
router.use('/services', serviceController);

module.exports = router;