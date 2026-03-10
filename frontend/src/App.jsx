import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import RoomForm from './pages/RoomForm';
import DesignStudio from './pages/DesignStudio';
import DesignView from './pages/DesignView';
import FurnitureCatalog from './pages/FurnitureCatalog';

import { useLocation } from 'react-router-dom';

function MainLayout({ children }) {
  const location = useLocation();
  const isDesignStudio = location.pathname.startsWith('/design') && !location.pathname.endsWith('view');
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: isAuthPage ? 'var(--white)' : 'transparent' }}>
      <Navbar />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {children}
      </main>
      {!isDesignStudio && !isAuthPage && <Footer />}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <MainLayout>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/furniture" element={<ProtectedRoute><FurnitureCatalog /></ProtectedRoute>} />
              <Route path="/rooms/new" element={<ProtectedRoute><RoomForm /></ProtectedRoute>} />
              <Route path="/rooms/edit/:id" element={<ProtectedRoute><RoomForm /></ProtectedRoute>} />
              <Route path="/design/new" element={<ProtectedRoute><DesignStudio /></ProtectedRoute>} />
              <Route path="/design/:id/view" element={<ProtectedRoute><DesignView /></ProtectedRoute>} />
              <Route path="/design/:id" element={<ProtectedRoute><DesignStudio /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </MainLayout>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
