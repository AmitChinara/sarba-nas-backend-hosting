const express = require('express');
const router = express.Router();

const bingoController = require('@root/controllers/games/bingo_controllers');

router.use('/bingo', bingoController);

module.exports = router;