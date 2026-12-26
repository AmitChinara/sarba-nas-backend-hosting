const express = require('express');
const router = express.Router();

const genericService = require('@root/services/generic_services');

router.get('/health', genericService.healthCheck);

module.exports = router;