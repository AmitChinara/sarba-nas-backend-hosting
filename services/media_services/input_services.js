// Controller input is intended to travel peer-to-peer over the WebRTC data channel.
// The backend will authenticate the participants and coordinate signalling; it should
// not sit in the real-time gamepad input path.
const getTransportInfo = () => ({
    transport: 'webrtc-data-channel',
    direction: 'guest-to-host',
    serverRelayed: false,
    hostInjection: 'host-agent'
});

module.exports = {
    getTransportInfo
};
