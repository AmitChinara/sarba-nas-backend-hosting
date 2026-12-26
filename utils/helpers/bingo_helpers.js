const generateUniqueRoomCode = (data) => {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let roomCode = '';
    while (!isRoomCodeAvailable(data, roomCode)) {
        roomCode = '';
        for (let i = 0; i < 6; i++) {
            roomCode += characters.charAt(Math.floor(Math.random() * characters.length));
        }
    }
    return roomCode;
}

const isRoomCodeAvailable = (data, roomCode) => {
    if (!roomCode || !roomCode.trim())
        return false;
    return !data.some(room => room.roomCode === roomCode);
};

const linkUserToRoom = (data, roomCode, userName2) => {
    const room = data.find(room => room.roomCode === roomCode);
    if (room) {
        room.userName2 = userName2;
    }
};

const getRoomDetails = (data, roomCode) => {
    const room = data.find(room => room.roomCode === roomCode);
    return room;
};

module.exports = {
    generateUniqueRoomCode,
    linkUserToRoom,
    getRoomDetails
}