import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import Login from './pages/Login';
import Hub from './pages/Hub';
import WaiterTerminal from './pages/WaiterTerminal';
import KDSTerminal from './pages/KDSTerminal';
import CashierTerminal from './pages/CashierTerminal';
import ManagerConsole from './pages/ManagerConsole';
import DemoQuickSwitcher from './components/DemoQuickSwitcher';
import StockRoomApp from './stockroom/StockRoomApp';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Enforce role-based access control (RBAC) boundaries
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // If the logged-in user lacks permissions for this viewport,
    // silently redirect them to their specific authorized view.
    switch (user.role) {
      case 'kitchen':
        return <Navigate to="/kds" replace />;
      case 'cashier':
        return <Navigate to="/cashier" replace />;
      case 'waiter':
        return <Navigate to="/waiter" replace />;
      case 'manager':
      default:
        return <Navigate to="/" replace />;
    }
  }
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route path="/" element={
              <ProtectedRoute allowedRoles={['manager']}>
                <Hub />
              </ProtectedRoute>
            } />
            
            <Route path="/waiter" element={
              <ProtectedRoute allowedRoles={['manager', 'waiter']}>
                <WaiterTerminal />
              </ProtectedRoute>
            } />
            
            <Route path="/kds" element={
              <ProtectedRoute allowedRoles={['manager', 'kitchen']}>
                <KDSTerminal />
              </ProtectedRoute>
            } />
            
            <Route path="/cashier" element={
              <ProtectedRoute allowedRoles={['manager', 'cashier']}>
                <CashierTerminal />
              </ProtectedRoute>
            } />
            
            <Route path="/manager" element={
              <ProtectedRoute allowedRoles={['manager']}>
                <ManagerConsole />
              </ProtectedRoute>
            } />
            
            <Route path="/stockroom/*" element={
              <StockRoomApp />
            } />

            {/* Catch-all redirects to default viewport */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <DemoQuickSwitcher />
        </Router>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
