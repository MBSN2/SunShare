import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import Layout from './components/Layout';
import Community from './pages/Community';
import Dashboard from './pages/Dashboard';
import InstallationDetail from './pages/InstallationDetail';
import Installations from './pages/Installations';
import Landing from './pages/Landing';
import Login from './pages/Login';
import ProsumerApplicationReview from './pages/ProsumerApplicationReview';
import ProsumerVerification from './pages/ProsumerVerification';
import Readings from './pages/Readings';
import Register from './pages/Register';
import Reports from './pages/Reports';
import ReviewQueue from './pages/ReviewQueue';
import Users from './pages/Users';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/installations" element={<Installations />} />
            <Route path="/installations/:id" element={<InstallationDetail />} />
            <Route
              path="/readings"
              element={
                <ProtectedRoute allowedRoles={['PROSUMER', 'COORDINATOR']}>
                  <Readings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/review-queue"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <ReviewQueue />
                </ProtectedRoute>
              }
            />
            <Route
              path="/prosumer-applications"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <ProsumerVerification />
                </ProtectedRoute>
              }
            />
            <Route
              path="/prosumer-applications/:id"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <ProsumerApplicationReview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <Users />
                </ProtectedRoute>
              }
            />
            <Route path="/community" element={<Community />} />
            <Route
              path="/reports"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <Reports />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
