const express = require('express');
const router = express.Router();

const inputService = require('@root/services/media_services/input_services');

router.get('/transport', (req, res) => {
    return res.json({ status: 'success', ...inputService.getTransportInfo() });
});

module.exports = router;
