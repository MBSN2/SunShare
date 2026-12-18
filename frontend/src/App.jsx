<<<<<<< HEAD
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthContext';
=======
import { Navigate, Route, Routes } from 'react-router';
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
import ProtectedRoute from './auth/ProtectedRoute';
import Layout from './components/Layout';
import Community from './pages/Community';
import Dashboard from './pages/Dashboard';
import InstallationDetail from './pages/InstallationDetail';
import Installations from './pages/Installations';
import Login from './pages/Login';
import Readings from './pages/Readings';
import Register from './pages/Register';
import Reports from './pages/Reports';
import ReviewQueue from './pages/ReviewQueue';

export default function App() {
  return (
<<<<<<< HEAD
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="installations" element={<Installations />} />
            <Route path="installations/:id" element={<InstallationDetail />} />
            <Route
              path="readings"
              element={
                <ProtectedRoute allowedRoles={['PROSUMER', 'COORDINATOR']}>
                  <Readings />
                </ProtectedRoute>
              }
            />
            <Route
              path="review-queue"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <ReviewQueue />
                </ProtectedRoute>
              }
            />
            <Route path="community" element={<Community />} />
            <Route
              path="reports"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <Reports />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

=======
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/installations" element={<Installations />} />
        <Route path="/installations/:id" element={<InstallationDetail />} />
        <Route path="/readings" element={<Readings />} />
        <Route
          path="/review-queue"
          element={
            <ProtectedRoute allowedRoles={['COORDINATOR']}>
              <ReviewQueue />
            </ProtectedRoute>
          }
        />
        <Route path="/community" element={<Community />} />
        <Route path="/reports" element={<Reports />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
