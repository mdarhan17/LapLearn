// Keeps the Socket.IO server in one place, so controllers can send live events.
let io = null;
export const setIo = (server) => {
  io = server;
};
export const getIo = () => io;
