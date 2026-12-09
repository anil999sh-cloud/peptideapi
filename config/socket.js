
const { Server } = require("socket.io");
const verifyToken = require("../middleware/verifyToken");

let io;

const initSocket = (server) => {

    io = new Server(server, {
        cors: {
            origin: [
                "http://localhost:3002",
                "http://localhost:3001",
                "https://aftechnologiesweb.com",
                "https://www.aftechnologiesweb.com"
            ],
            methods: ["GET", "POST"],
            credentials: true
        }
    });

    // JWT Authentication
    io.use(verifyToken);

 io.on("connection", (socket) => {
    console.log("Authenticated admin connected:", socket.user.username);
    socket.join("admins");
    console.log("Admin joined admins room");
    console.log("Admins Connected:", io.sockets.adapter.rooms.get("admins")?.size || 0);
});

    return io;
};


const getIO = () => {

    if (!io) {
        throw new Error("Socket.IO is not initialized");
    }

    return io;
};

module.exports = { initSocket, getIO };
