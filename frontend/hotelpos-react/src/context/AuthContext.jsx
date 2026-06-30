import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('hp_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [currentOutletId, setCurrentOutletId] = useState(() => {
    return localStorage.getItem('hp_outlet') || 'O1';
  });

  const getOutletName = (id) => {
    switch (id) {
      case 'O1': return 'Deccan Spice';
      case 'O2': return 'SkyLine Bar';
      case 'O3': return 'Garden Café';
      default: return 'Deccan Spice';
    }
  };

  const login = async (username, password) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        let role = 'waiter'; // Lowest permission default tier
        const lowerUser = username.toLowerCase();
        
        if (lowerUser.startsWith('manager')) {
          role = 'manager';
        } else if (lowerUser.startsWith('cashier')) {
          role = 'cashier';
        } else if (lowerUser.startsWith('kitchen') || lowerUser.startsWith('kds')) {
          role = 'kitchen';
        } else if (lowerUser.startsWith('waiter')) {
          role = 'waiter';
        }

        const userData = { 
          username, 
          role, 
          token: 'mock-token-' + Math.random().toString(36).substr(2) 
        };
        
        setUser(userData);
        localStorage.setItem('hp_user', JSON.stringify(userData));
        resolve(userData);
      }, 500);
    });
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('hp_user');
  };

  const changeOutlet = (outletId) => {
    setCurrentOutletId(outletId);
    localStorage.setItem('hp_outlet', outletId);
  };

  const apiUrls = {
    waiter: 'http://localhost:8081',
    kds: 'http://localhost:8082',
    cashier: 'http://localhost:8083',
    manager: 'http://localhost:8084',
  };

  const wsUrls = {
    waiter: 'ws://localhost:8081/ws',
    kds: 'ws://localhost:8082/ws',
    cashier: 'ws://localhost:8083/ws',
    manager: 'ws://localhost:8084/ws',
  };

  return (
    <AuthContext.Provider value={{
      user,
      currentOutletId,
      outletName: getOutletName(currentOutletId),
      changeOutlet,
      login,
      logout,
      apiUrls,
      wsUrls
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
