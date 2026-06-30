import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const NotificationContext = createContext(null);

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};

// Toast Card Component with progress bar animation
const ToastItem = ({ id, type, message, onRemove, duration = 4000 }) => {
  const [isExiting, setIsExiting] = useState(false);
  const [progress, setProgress] = useState(100);

  React.useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
      }
    }, 30);

    const exitTimer = setTimeout(() => {
      setIsExiting(true);
    }, duration - 200);

    const removeTimer = setTimeout(() => {
      onRemove(id);
    }, duration);

    return () => {
      clearInterval(interval);
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
    };
  }, [id, duration, onRemove]);

  const handleManualClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      onRemove(id);
    }, 200);
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={18} />;
      case 'error':
        return <XCircle size={18} />;
      case 'warning':
        return <AlertTriangle size={18} />;
      case 'info':
      default:
        return <Info size={18} />;
    }
  };

  return (
    <div className={`toast-item ${type} ${isExiting ? 'exiting' : ''}`}>
      <span className="toast-icon">{getIcon()}</span>
      <div className="toast-message">{message}</div>
      <button className="toast-close" onClick={handleManualClose}>
        <X size={16} />
      </button>
      <div className="toast-progress" style={{ width: `${progress}%` }} />
    </div>
  );
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback((type, message, duration = 4000) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setNotifications((prev) => [...prev, { id, type, message, duration }]);
  }, []);

  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const showSuccess = useCallback((message, duration) => {
    addNotification('success', message, duration);
  }, [addNotification]);

  const showError = useCallback((message, duration) => {
    addNotification('error', message, duration);
  }, [addNotification]);

  const showWarning = useCallback((message, duration) => {
    addNotification('warning', message, duration);
  }, [addNotification]);

  const showInfo = useCallback((message, duration) => {
    addNotification('info', message, duration);
  }, [addNotification]);

  return (
    <NotificationContext.Provider value={{ showSuccess, showError, showWarning, showInfo }}>
      {children}
      <div className="toast-container">
        {notifications.map((n) => (
          <ToastItem
            key={n.id}
            id={n.id}
            type={n.type}
            message={n.message}
            duration={n.duration}
            onRemove={removeNotification}
          />
        ))}
      </div>
    </NotificationContext.Provider>
  );
};
