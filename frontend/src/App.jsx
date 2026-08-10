import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import InputBar from './components/InputBar';
import { ShieldAlert, RefreshCw } from 'lucide-react';

const BACKEND_URL = 'http://localhost:3001';

export default function App() {
  const [user, setUser] = useState(() => localStorage.getItem('chat_user') || null);
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [theme, setTheme] = useState(() => localStorage.getItem('chat_theme') || 'dark');
  const [error, setError] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  // Apply theme to html element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('chat_theme', theme);
  }, [theme]);

  // Load message history and user statuses on login
  useEffect(() => {
    if (!user) return;

    const bootstrapData = async () => {
      try {
        setError(null);
        
        // 1. Fetch historical messages from SQLite via REST API
        const msgsRes = await fetch(`${BACKEND_URL}/api/messages`);
        const msgsData = await msgsRes.json();
        if (msgsData.success) {
          setMessages(msgsData.messages);
        } else {
          throw new Error(msgsData.error || 'Failed to load messages');
        }

        // 2. Fetch existing user lists from SQLite via REST API
        const usersRes = await fetch(`${BACKEND_URL}/api/users`);
        const usersData = await usersRes.json();
        if (usersData.success) {
          setActiveUsers(usersData.users);
        } else {
          throw new Error(usersData.error || 'Failed to load users');
        }
      } catch (err) {
        console.error('Error bootstrapping application:', err);
        setError('Network Connection Error: Check if the backend server is running.');
      }
    };

    bootstrapData();

    // 3. Establish Socket.io connection
    const socketInstance = io(BACKEND_URL, {
      query: { username: user },
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      console.log('Socket.io connected');
      setIsConnected(true);
      setError(null);
      // Immediately notify that we are reading messages
      socketInstance.emit('read_receipt', { username: user });
    });

    socketInstance.on('connect_error', (err) => {
      console.error('Socket connection error:', err);
      setIsConnected(false);
      setError('Real-time connection lost. Reconnecting...');
    });

    socketInstance.on('disconnect', () => {
      console.log('Socket.io disconnected');
      setIsConnected(false);
    });

    // Receive message
    socketInstance.on('message', (msg) => {
      setMessages((prev) => {
        // Prevent duplicate system/other messages
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });

      // Send read receipt if message is not ours and window/application is active
      if (msg.sender !== user && msg.status !== 'system') {
        socketInstance.emit('read_receipt', { username: user });
      }
    });

    // Handle user list changes
    socketInstance.on('user_status_change', (users) => {
      setActiveUsers(users);
    });

    // Handle typing status updates
    socketInstance.on('typing', (data) => {
      setTypingUsers((prev) => {
        if (prev.includes(data.username)) return prev;
        return [...prev, data.username];
      });
    });

    socketInstance.on('stop_typing', (data) => {
      setTypingUsers((prev) => prev.filter((u) => u !== data.username));
    });

    // Handle read receipt notifications from other users
    socketInstance.on('messages_read', (data) => {
      setMessages((prev) => 
        prev.map((msg) => {
          // If reader is not the sender of the message, mark it as read
          if (msg.sender !== data.reader && msg.status !== 'system') {
            return { ...msg, status: 'read' };
          }
          return msg;
        })
      );
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, [user]);

  const handleLogin = (username) => {
    localStorage.setItem('chat_user', username);
    setUser(username);
  };

  const handleLogout = () => {
    localStorage.removeItem('chat_user');
    setUser(null);
    setMessages([]);
    setActiveUsers([]);
    setTypingUsers([]);
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
  };

  const handleSendMessage = (text) => {
    if (socket && isConnected) {
      socket.emit('message', { sender: user, content: text });
    } else {
      // Fallback: If socket is offline, send via REST API
      fetch(`${BACKEND_URL}/api/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: user, content: text })
      })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          setError('Failed to send message: Server unavailable.');
        }
      })
      .catch(() => {
        setError('Failed to send message: Network error.');
      });
    }
  };

  const handleTypingStart = () => {
    if (socket && isConnected) {
      socket.emit('typing');
    }
  };

  const handleTypingStop = () => {
    if (socket && isConnected) {
      socket.emit('stop_typing');
    }
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <>
      {!user ? (
        <Login onLogin={handleLogin} />
      ) : (
        <div className="glass-panel app-container animate-fade-in">
          {/* Sidebar Area */}
          <Sidebar 
            currentUser={user} 
            activeUsers={activeUsers} 
            onLogout={handleLogout}
            theme={theme}
            onToggleTheme={handleToggleTheme}
          />
          
          {/* Main Chat Area */}
          <div className="chat-container">
            {/* Connection / Error Banner */}
            {error && (
              <div 
                style={{ 
                  background: 'rgba(239, 68, 68, 0.15)', 
                  borderBottom: '1px solid rgba(239, 68, 68, 0.25)', 
                  padding: '0.5rem 1rem', 
                  fontSize: '0.85rem', 
                  color: '#f87171',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  justifyContent: 'center'
                }}
                className="animate-fade-in"
              >
                <ShieldAlert size={16} />
                <span>{error}</span>
                <button 
                  onClick={() => window.location.reload()} 
                  style={{ 
                    background: 'transparent', 
                    border: 'none', 
                    color: '#fff', 
                    cursor: 'pointer', 
                    display: 'flex', 
                    alignItems: 'center' 
                  }}
                  title="Reload Application"
                >
                  <RefreshCw size={14} style={{ marginLeft: '4px' }} />
                </button>
              </div>
            )}

            {/* Chat Room Header */}
            <header className="chat-header">
              <div className="chat-title-info">
                <h2 className="chat-title"># global-lounge</h2>
                <span className="chat-subtitle">
                  {activeUsers.filter(u => u.status === 'online').length} online • Broadcast messages in real time
                </span>
              </div>
            </header>

            {/* Scrollable Chat Feed */}
            <ChatArea 
              messages={messages} 
              currentUser={user} 
              typingUsers={typingUsers} 
            />

            {/* Message Input Bar */}
            <InputBar 
              onSendMessage={handleSendMessage} 
              onTypingStart={handleTypingStart} 
              onTypingStop={handleTypingStop}
            />
          </div>
        </div>
      )}
    </>
  );
}
