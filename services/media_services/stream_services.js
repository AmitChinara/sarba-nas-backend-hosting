const getStatus = () => ({
    status: 'not_initialized',
    capability: 'screen_audio_streaming',
    transport: 'webrtc',
    note: 'Host-side capture and WebRTC session setup are not implemented yet.'
});

module.exports = {
    getStatus
};
