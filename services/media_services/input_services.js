// Controller input is intended to travel peer-to-peer over the WebRTC data channel.
// The backend only authenticates participants and relays SDP/ICE signaling messages;
// it never sits in the real-time gamepad input path.
const { WebSocketServer, WebSocket } = require('ws');
const streamService = require('@root/services/media_services/stream_services');
const logger = require('@root/utils/logger');

const HEARTBEAT_INTERVAL_MS = 30 * 1000;
const RELAY_TYPES = ['offer', 'answer', 'ice-candidate'];

// ICE config is env-driven so future TURN support is config-only (LAN-only for now).
const getIceConfig = () => {
    const config = { iceServers: [] };
    const stunUrls = (process.env.STUN_URLS || '').split(',').map(url => url.trim()).filter(Boolean);
    for (const url of stunUrls) {
        config.iceServers.push({ urls: url });
    }
    const turnUrl = (process.env.TURN_URLS || '').trim();
    if (turnUrl) {
        config.iceServers.push({
            urls: turnUrl,
            username: process.env.TURN_USERNAME || '',
            credential: process.env.TURN_CREDENTIALS || ''
        });
    }
    return config;
};

const getTransportInfo = () => ({
    transport: 'webrtc-data-channel',
    direction: 'guest-to-host',
    serverRelayed: false,
    hostInjection: 'host-agent'
});

// Map<roomCode, { host: WebSocket|null, guest: WebSocket|null }>
const channels = new Map();

const sendTo = (ws, payload) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
    }
};

const peerOf = role => (role === 'host' ? 'guest' : 'host');

const parseMessage = raw => {
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
};

const attachSignalingServer = httpServer => {
    const wss = new WebSocketServer({ noServer: true });

    httpServer.on('upgrade', (req, socket, head) => {
        const { pathname, searchParams } = new URL(req.url, 'http://localhost');
        if (!pathname.startsWith('/media/input/signaling')) return;

        const roomCode = String(searchParams.get('roomCode') || '').trim().toUpperCase();
        const token = String(searchParams.get('token') || '').trim();
        const auth = streamService.authenticateParticipant({ roomCode, participantToken: token });

        if (!auth) {
            logger.warn('signaling upgrade rejected: auth failed', { roomCode, tokenPresent: Boolean(token) });
            socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
            socket.destroy();
            return;
        }

        logger.info('signaling upgrade accepted', { roomCode, role: auth.role });

        wss.handleUpgrade(req, socket, head, ws => {
            const { role, room } = auth;
            const peer = peerOf(role);

            let channel = channels.get(roomCode);
            if (!channel) {
                channel = { host: null, guest: null };
                channels.set(roomCode, channel);
            }
            channel[role] = ws;

            ws.role = role;
            ws.roomCode = roomCode;

            sendTo(ws, { type: 'connected', role, peer });
            sendTo(channel[peer], { type: 'connected', role: peer, peer: role });
            // Let the peer flush any signaling it queued while we were away.
            if (channel[peer]) channel[peer].emit('peer-ready');

            // Messages that arrive before the peer's signaling socket is up
            // (e.g. the guest's offer racing the host's reconnect) are queued
            // and flushed when the peer connects, instead of being dropped.
            const pending = [];

            const flushPending = () => {
                const peerWs = channel[peer];
                if (!peerWs || peerWs.readyState !== WebSocket.OPEN) return;
                while (pending.length > 0) {
                    const message = pending.shift();
                    if (message.type === 'ice-candidate') {
                        sendTo(peerWs, { type: 'ice-candidate', from: role, candidate: message.candidate });
                    } else {
                        sendTo(peerWs, { type: message.type, from: role, sdp: message.sdp });
                    }
                }
            };

            ws.on('message', raw => {
                const message = parseMessage(raw);
                if (!message || typeof message !== 'object') {
                    sendTo(ws, { type: 'error', message: 'Invalid JSON message.' });
                    return;
                }
                if (!RELAY_TYPES.includes(message.type)) {
                    sendTo(ws, { type: 'error', message: `Unsupported message type: ${message.type}` });
                    return;
                }

                const peerWs = channel[peer];
                if (!peerWs || peerWs.readyState !== WebSocket.OPEN) {
                    // Keep only the latest offer/answer — older SDP is stale.
                    // ICE candidates must all be kept, in order.
                    if (message.type === 'ice-candidate') {
                        pending.push(message);
                    } else {
                        for (let i = pending.length - 1; i >= 0; i--) {
                            if (pending[i].type === message.type) pending.splice(i, 1);
                        }
                        pending.push(message);
                    }
                    sendTo(ws, { type: 'error', message: 'Peer not connected.' });
                    return;
                }

                if (message.type === 'ice-candidate') {
                    sendTo(peerWs, { type: 'ice-candidate', from: role, candidate: message.candidate });
                } else {
                    sendTo(peerWs, { type: message.type, from: role, sdp: message.sdp });
                }
            });

            ws.on('peer-ready', flushPending);

            ws.on('close', () => {
                logger.info('signaling socket closed', { roomCode, role });
                if (channel[role] === ws) channel[role] = null;
                sendTo(channel[peer], { type: 'peer-left' });
                if (!channel.host && !channel.guest) {
                    channels.delete(roomCode);
                }
            });
        });
    });

    const heartbeat = setInterval(() => {
        for (const ws of wss.clients) {
            if (ws._isAlive === false) {
                ws.terminate();
                continue;
            }
            ws._isAlive = true;
            ws.ping();
        }
    }, HEARTBEAT_INTERVAL_MS);

    wss.on('connection', ws => {
        ws._isAlive = true;
        // A pong proves the client is alive; the heartbeat flag is cleared
        // only by the next tick if no pong arrives.
        ws.on('pong', () => { ws._isAlive = true; });
    });

    httpServer.on('close', () => clearInterval(heartbeat));

    return wss;
};

module.exports = { getTransportInfo, attachSignalingServer, getIceConfig };
