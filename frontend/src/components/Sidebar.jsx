import React from 'react';
import { LogOut, Sun, Moon, Shield } from 'lucide-react';

export default function Sidebar({ currentUser, activeUsers, onLogout, theme, onToggleTheme }) {
  // Get initial character for Avatar
  const getAvatarInitials = (name) => {
    return name ? name.substring(0, 2).toUpperCase() : '?';
  };

  return (
    <aside className="sidebar">
      {/* Sidebar Header: Current User and Logout */}
      <div className="sidebar-header">
        <div className="user-badge">
          <div className="avatar-ring">
            {getAvatarInitials(currentUser)}
            <span className="status-dot"></span>
          </div>
          <div className="user-info">
            <span className="user-name">{currentUser}</span>
            <span className="user-role" style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
              <Shield size={10} /> Member
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '4px' }}>
          <button 
            className="btn-icon" 
            onClick={onToggleTheme} 
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          <button 
            className="btn-icon" 
            onClick={onLogout} 
            title="Log Out"
            style={{ color: '#f87171' }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* Users List Container */}
      <div className="users-list-container">
        <h3 className="sidebar-section-title">Members Status</h3>
        
        {activeUsers.length === 0 ? (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', paddingLeft: '0.5rem' }}>
            No members registered yet.
          </p>
        ) : (
          activeUsers.map((user) => {
            const isSelf = user.username === currentUser;
            const isOnline = user.status === 'online';
            
            return (
              <div 
                key={user.username} 
                className="user-item" 
                title={`${user.username} - ${isOnline ? 'Online' : 'Offline'}`}
                style={{ opacity: isOnline ? 1 : 0.6 }}
              >
                <div className="user-item-avatar">
                  {getAvatarInitials(user.username)}
                </div>
                
                <span className="user-item-name">
                  {user.username} {isSelf && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>(You)</span>}
                </span>

                <span 
                  className="user-item-status"
                  style={{
                    backgroundColor: isOnline ? 'var(--status-online)' : 'var(--status-offline)',
                    boxShadow: isOnline ? '0 0 8px var(--status-online)' : 'none'
                  }}
                />
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
