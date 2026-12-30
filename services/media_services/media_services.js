const streamService = require('@root/services/media_services/stream_services');
const inputService = require('@root/services/media_services/input_services');

const getHealth = () => ({
    status: 'healthy',
    module: 'media',
    capabilities: {
        streaming: streamService.getStatus().status,
        controllerInput: inputService.getStatus().status
    }
});

module.exports = {
    getHealth
};
