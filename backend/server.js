import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  initializeDatabase,
  saveMessage,
  getMessages,
  markMessagesAsRead,
  setUserStatus,
  getUsersList,
  resetAllUsersOffline
} from './database.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for frontend Vite development server (port 5173 by default)
app.use(cors({
  origin: '*', // Allow all origins for development simplicity, can restrict to localhost:5173
  methods: ['GET', 'POST']
}));

app.use(express.json());

// Express REST APIs
// 1. Fetch Chat History
app.get('/api/messages', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const messages = await getMessages(limit);
    res.json({ success: true, messages });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch messages history' });
  }
});

// 2. Send Message (REST Endpoint)
app.post('/api/messages', async (req, res) => {
  const { sender, content } = req.body;
  if (!sender || !content) {
    return res.status(400).json({ success: false, error: 'Sender and content are required' });
  }
  try {
    const savedMessage = await saveMessage(sender, content);
    // Broadcast message to all Socket.io clients so the real-time clients receive it
    io.emit('message', savedMessage);
    res.status(201).json({ success: true, message: savedMessage });
  } catch (error) {
    console.error('Error saving message via REST:', error);
    res.status(500).json({ success: false, error: 'Failed to save and send message' });
  }
});

// 3. Fetch Registered Users Statuses
app.get('/api/users', async (req, res) => {
  try {
    const users = await getUsersList();
    res.json({ success: true, users });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch users status' });
  }
});

// Create HTTP Server
const server = http.createServer(app);

// Integrate Socket.io
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Keep track of active connections
const activeSockets = new Map();

io.on('connection', async (socket) => {
  const { username } = socket.handshake.query;

  if (username) {
    socket.username = username;
    activeSockets.set(username, socket.id);
    console.log(`User connected: ${username} (Socket ID: ${socket.id})`);

    try {
      // 1. Update user status in SQLite to online
      await setUserStatus(username, 'online');
      
      // 2. Broadcast updated user list to all clients
      const users = await getUsersList();
      io.emit('user_status_change', users);

      // 3. Broadcast system message: User joined
      const systemMsg = {
        id: `sys-${Date.now()}`,
        sender: 'System',
        content: `${username} joined the chat`,
        timestamp: new Date().toISOString(),
        status: 'system'
      };
      io.emit('message', systemMsg);
    } catch (err) {
      console.error('Error handling user status on connection:', err);
    }
  }

  // Handle incoming real-time messages
  socket.on('message', async (data) => {
    const { sender, content } = data;
    if (!sender || !content) return;

    try {
      // Save message to SQLite
      const savedMessage = await saveMessage(sender, content);
      
      // Broadcast message to everyone
      io.emit('message', savedMessage);
    } catch (err) {
      console.error('Error handling real-time message:', err);
      socket.emit('error', { message: 'Failed to deliver message' });
    }
  });

  // Handle typing indicator triggers
  socket.on('typing', () => {
    if (socket.username) {
      socket.broadcast.emit('typing', { username: socket.username });
    }
  });

  socket.on('stop_typing', () => {
    if (socket.username) {
      socket.broadcast.emit('stop_typing', { username: socket.username });
    }
  });

  // Handle read receipts
  socket.on('read_receipt', async (data) => {
    const { username } = data;
    if (!username) return;

    try {
      await markMessagesAsRead(username);
      // Notify all clients that messages have been read
      io.emit('messages_read', { reader: username });
    } catch (err) {
      console.error('Error handling read receipt:', err);
    }
  });

  // Handle disconnection
  socket.on('disconnect', async () => {
    if (socket.username) {
      console.log(`User disconnected: ${socket.username}`);
      activeSockets.delete(socket.username);

      try {
        // Set user to offline in SQLite database
        await setUserStatus(socket.username, 'offline');

        // Broadcast updated user list
        const users = await getUsersList();
        io.emit('user_status_change', users);

        // Broadcast system message: User left
        const systemMsg = {
          id: `sys-${Date.now()}`,
          sender: 'System',
          content: `${socket.username} left the chat`,
          timestamp: new Date().toISOString(),
          status: 'system'
        };
        io.emit('message', systemMsg);
      } catch (err) {
        console.error('Error updating status on disconnect:', err);
      }
    }
  });
});

// Initialize database schema and start server
async function startServer() {
  try {
    await initializeDatabase();
    // On server startup, reset all user statuses to offline to avoid ghosting
    await resetAllUsersOffline();
    
    server.listen(PORT, () => {
      console.log(`Backend server is running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to initialize and start server:', err);
    process.exit(1);
  }
}

startServer();
