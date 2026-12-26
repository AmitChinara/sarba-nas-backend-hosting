const express = require('express');
require('module-alias/register');
require('dotenv').config();
const router = require('./router');

const app = express();
const PORT = process.env.PORT || 3000;

// GitHub Pages frontend + local development origins (PC and phone on the same LAN).
const allowedOrigins = new Set([
    'https://amitchinara.github.io',
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://192.168.1.55:5500'
]);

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

app.use(express.json());
app.use('/', router);

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Backend running on port ${PORT}`);
});
