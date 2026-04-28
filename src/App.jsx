import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import CreatorDashboard from './pages/CreatorDashboard';
import CreatorApplications from './pages/CreatorApplications';
import CreatorPortfolio from './pages/CreatorPortfolio';
import CreatorCollabs from './pages/CreatorCollabs';
import CreatorSettings from './pages/CreatorSettings';
import BrandDashboard from './pages/BrandDashboard';
import BrandCampaigns from './pages/BrandCampaigns';
import BrandCreators from './pages/BrandCreators';
import BrandShortlist from './pages/BrandShortlist';
import BrandSettings from './pages/BrandSettings';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          
          <Route 
            path="/creator-dashboard" 
            element={
              <ProtectedRoute allowedRole="creator">
                <CreatorDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/creator-applications" 
            element={
              <ProtectedRoute allowedRole="creator">
                <CreatorApplications />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/creator-portfolio" 
            element={
              <ProtectedRoute allowedRole="creator">
                <CreatorPortfolio />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/creator-collabs" 
            element={
              <ProtectedRoute allowedRole="creator">
                <CreatorCollabs />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/creator-settings" 
            element={
              <ProtectedRoute allowedRole="creator">
                <CreatorSettings />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/brand-dashboard" 
            element={
              <ProtectedRoute allowedRole="brand">
                <BrandDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/brand-campaigns" 
            element={
              <ProtectedRoute allowedRole="brand">
                <BrandCampaigns />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/brand-creators" 
            element={
              <ProtectedRoute allowedRole="brand">
                <BrandCreators />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/brand-shortlist" 
            element={
              <ProtectedRoute allowedRole="brand">
                <BrandShortlist />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/brand-settings" 
            element={
              <ProtectedRoute allowedRole="brand">
                <BrandSettings />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
