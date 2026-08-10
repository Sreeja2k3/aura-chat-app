import React, { useEffect, useRef } from 'react';
import { Check, CheckCheck } from 'lucide-react';

export default function ChatArea({ messages, currentUser, typingUsers }) {
  const feedRef = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, typingUsers]);

  // Format timestamp (e.g. 10:24 AM)
  const formatTime = (isoString) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  // Group messages by date (e.g. Today, Yesterday, August 10)
  const groupMessagesByDate = (msgList) => {
    const groups = {};
    msgList.forEach((msg) => {
      let dateStr = 'Unknown Date';
      try {
        const date = new Date(msg.timestamp);
        dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
        
        const today = new Date().toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
        
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

        if (dateStr === today) {
          dateStr = 'Today';
        } else if (dateStr === yesterdayStr) {
          dateStr = 'Yesterday';
        }
      } catch (e) {}

      if (!groups[dateStr]) {
        groups[dateStr] = [];
      }
      groups[dateStr].push(msg);
    });
    return groups;
  };

  const grouped = groupMessagesByDate(messages);

  return (
    <div className="messages-feed" ref={feedRef}>
      {Object.keys(grouped).map((dateKey) => (
        <React.Fragment key={dateKey}>
          <div className="date-separator animate-fade-in">{dateKey}</div>
          
          {grouped[dateKey].map((msg) => {
            if (msg.status === 'system') {
              return (
                <div key={msg.id} className="message-row system animate-fade-in-up">
                  <div className="message-bubble">{msg.content}</div>
                </div>
              );
            }

            const isSelf = msg.sender === currentUser;
            const initials = msg.sender ? msg.sender.substring(0, 2).toUpperCase() : '?';

            return (
              <div 
                key={msg.id} 
                className={`message-row ${isSelf ? 'self' : 'other'} animate-fade-in-up`}
              >
                {!isSelf && (
                  <div 
                    className="message-avatar"
                    title={msg.sender}
                  >
                    {initials}
                  </div>
                )}

                <div className="message-content-wrapper">
                  {!isSelf && <span className="message-sender">{msg.sender}</span>}
                  
                  <div className="message-bubble">
                    {msg.content}
                    
                    <div className="message-meta">
                      <span>{formatTime(msg.timestamp)}</span>
                      {isSelf && (
                        <span>
                          {msg.status === 'read' ? (
                            <CheckCheck size={14} style={{ color: '#818cf8' }} title="Read" />
                          ) : (
                            <Check size={14} style={{ color: 'rgba(255,255,255,0.6)' }} title="Sent" />
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </React.Fragment>
      ))}

      {/* Typing Indicators */}
      {typingUsers.map((username) => (
        <div key={username} className="message-row other animate-fade-in-up">
          <div className="message-avatar">{username.substring(0, 2).toUpperCase()}</div>
          <div className="message-bubble">
            <div className="typing-indicator-bubble">
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginRight: '6px' }}>
                {username} is typing
              </span>
              <div className="typing-dot" />
              <div className="typing-dot" />
              <div className="typing-dot" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
