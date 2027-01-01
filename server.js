const express = require('express');
require('module-alias/register');
require('dotenv').config();
const router = require('./router');
const inputService = require('@root/services/media_services/input_services');
const logger = require('@root/utils/logger');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Keep the production frontend allowed, and make local/Tailscale origins configurable.
const defaultOrigins = [
    'https://amitchinara.github.io',
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://192.168.1.55:5500'
];

const configuredOrigins = (process.env.CORS_ALLOWED_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

const allowedOrigins = new Set([...defaultOrigins, ...configuredOrigins]);

app.use((req, res, next) => {
    const origin = req.headers.origin;

    if (origin && allowedOrigins.has(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }

    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }

    next();
});

app.use(express.json({ limit: '1mb' }));

// Request/response logging for debugging (skips noisy polling endpoints).
app.use((req, res, next) => {
    if (req.path === '/generic/health') return next();
    const startedAt = Date.now();
    logger.info('request received', { method: req.method, path: req.path, body: req.body });
    res.on('finish', () => {
        logger.info('request completed', {
            method: req.method,
            path: req.path,
            status: res.statusCode,
            durationMs: Date.now() - startedAt
        });
    });
    next();
});

app.use('/', router);

const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Backend running on port ${PORT}`);
});

inputService.attachSignalingServer(server);

const shutdown = signal => {
    console.log(`${signal} received. Shutting down gracefully...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
