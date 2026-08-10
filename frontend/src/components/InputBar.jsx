import React, { useState, useEffect, useRef } from 'react';
import { Send } from 'lucide-react';

export default function InputBar({ onSendMessage, onTypingStart, onTypingStop }) {
  const [text, setText] = useState('');
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  // Handle typing state broadcast
  const handleInputChange = (e) => {
    const value = e.target.value;
    setText(value);

    // Notify server of typing
    if (!isTypingRef.current && value.trim().length > 0) {
      isTypingRef.current = true;
      onTypingStart();
    }

    // Reset typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        onTypingStop();
      }
    }, 2000); // 2 seconds idle timeout
  };

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    // Send the message
    onSendMessage(trimmed);
    setText('');

    // Clear typing states immediately
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingStop();
    }
  };

  // Clean up typing timers on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return (
    <form className="chat-input-bar" onSubmit={handleSend}>
      <div className="chat-input-wrapper">
        <input
          type="text"
          className="chat-input-field"
          placeholder="Write your message here..."
          value={text}
          onChange={handleInputChange}
          autoComplete="off"
        />
      </div>
      
      <button 
        type="submit" 
        className="btn-send"
        disabled={!text.trim()}
      >
        <Send size={18} />
      </button>
    </form>
  );
}
