const express = require('express');
const router = express.Router();

const service = require('@root/services/game_services/bingo_services');

router.post('/set-user-name', service.setUserName);
router.post('/get-room-code', service.getRoomCode);
router.post('/join-room', service.joinRoom);
router.post('/start-game', service.startGame);
router.post('/sync-board', service.syncBoard);
router.post('/debugger-board', service.getDebuggerBoard);

module.exports = router;
