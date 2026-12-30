const getStatus = () => ({
    status: 'not_initialized',
    capability: 'remote_controller_input',
    note: 'Guest input transport and host-side virtual controller injection are not implemented yet.'
});

module.exports = {
    getStatus
};
