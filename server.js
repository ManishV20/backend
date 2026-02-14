const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
  res.json({
    appName: 'Random Call App',
    version: '1.0.0'
  });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

let waitingUser = null;

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  if (waitingUser) {
    const room = `room-${waitingUser.id}-${socket.id}`;

    socket.join(room);
    waitingUser.join(room);

    socket.emit("matched", room);
    waitingUser.emit("matched", room);

    waitingUser = null;
  } else {
    waitingUser = socket;
  }

  socket.on("signal", ({ room, data }) => {
    socket.to(room).emit("signal", data);
  });

  // Phone call events
  socket.on("initiate-phone-call", ({ phoneNumber, offer }) => {
    console.log(`Initiating phone call to ${phoneNumber}`);
    // Mock: simulate calling the phone number
    // In reality, this would require a telephony service
    setTimeout(() => {
      // Simulate the phone answering
      socket.emit("phone-call-status", { status: "ringing", message: `Calling ${phoneNumber}...` });
    }, 1000);

    setTimeout(() => {
      // Simulate connection
      socket.emit("phone-call-status", { status: "connected", message: `Connected to ${phoneNumber}`, room: `phone_${socket.id}` });
      // For mock, we can just echo back the offer as answer, but that's not correct
      // Since no real PSTN, we'll just keep it as is, and the call will be local
    }, 3000);
  });

  socket.on("phone-call-signal", (data) => {
    // Handle signaling for phone calls
    // Since mock, just log
    console.log("Phone call signal:", data);
  });

  socket.on("end-phone-call", ({ phoneNumber }) => {
    console.log(`Ending phone call to ${phoneNumber}`);
    socket.emit("phone-call-status", { status: "ended", message: "Call ended" });
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    if (waitingUser === socket) {
      waitingUser = null;
    }
  });
});

server.listen(3000, () => {
  console.log("Server running on port 3000");
});
