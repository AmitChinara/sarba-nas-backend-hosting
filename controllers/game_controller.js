const express = require('express');
const router = express.Router();

const bingoController = require('@root/controllers/bingo_controllers');

router.use('/bingo', bingoController);

module.exports = router;