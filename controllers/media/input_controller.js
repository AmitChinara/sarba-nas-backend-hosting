const express = require('express');
const router = express.Router();

const inputService = require('@root/services/media_services/input_services');

// Capability/status endpoint. Controller injection is performed by the host agent.
router.get('/status', (req, res) => {
    res.status(200).json(inputService.getStatus());
});

module.exports = router;
