// Media module orchestration entry point.
// Streaming sessions and controller-input transport are kept in separate services.

const streamService = require('@root/services/media_services/stream_services');
const inputService = require('@root/services/media_services/input_services');

const createSession = payload => streamService.createRoom(payload);
const joinSession = payload => streamService.joinRoom(payload);
const closeSession = payload => streamService.leaveRoom(payload);

module.exports = {
    createSession,
    joinSession,
    closeSession,
    inputService
};
