const streamService = require('@root/services/media/stream_services');
const inputService = require('@root/services/media/input_services');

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
