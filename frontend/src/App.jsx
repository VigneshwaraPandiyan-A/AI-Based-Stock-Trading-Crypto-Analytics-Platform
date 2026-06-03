import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';

// Components
import Sidebar from './components/Sidebar';
import Header from './components/Header';

// Pages
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Portfolio from './pages/Portfolio';
import Prediction from './pages/Prediction';
import Signals from './pages/Signals';
import Bots from './pages/Bots';
import Risk from './pages/Risk';
import News from './pages/News';
import Wallet from './pages/Wallet';
import Admin from './pages/Admin';

const WorkspaceWrapper = ({ children, currentPage, setCurrentPage }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-darkbg select-none">
      
      {/*Collapsible left navigation bar */}
      <Sidebar 
        currentPage={currentPage} 
        setCurrentPage={setCurrentPage} 
        sidebarOpen={sidebarOpen} 
        setSidebarOpen={setSidebarOpen} 
      />

      {/* Main viewport block */}
      <div className="flex flex-col flex-1 h-full overflow-hidden">
        
        {/* Top marquee header */}
        <Header />

        {/* Scrollable page body */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>

    </div>
  );
};

const NavigationRouter = () => {
  const { isAuthenticated, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('landing');
React.useEffect(() => {

  // Wait until auth check finishes
  if (loading) return;

  // User logged in
  if (isAuthenticated) {
    setCurrentPage('dashboard');
  }

  // User logged out
  else {
    setCurrentPage('landing');
  }

}, [isAuthenticated, loading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-darkbg flex items-center justify-center font-mono text-xs text-neoncyan select-none">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-neoncyan mx-auto"></div>
          <span>SYNCHRONISING TRADING DESK SYSTEM...</span>
        </div>
      </div>
    );
  }

  // Handle unauthenticated redirects to Auth
  const navigateToPage = (page) => {

  // Prevent redirects while auth is checking
  if (loading) return;

  // Protected pages
  const protectedPages = [
    'dashboard',
    'portfolio',
    'prediction',
    'signals',
    'bots',
    'risk',
    'news',
    'wallet',
    'admin'
  ];

  // Redirect unauthenticated users
  if (!isAuthenticated && protectedPages.includes(page)) {
    setCurrentPage('auth');
    return;
  }

  // Allow navigation
  setCurrentPage(page);
};

  // Render Page mount based on selection
  const renderPage = () => {
    switch (currentPage) {
      case 'landing':
        return <Landing setCurrentPage={navigateToPage} />;
      case 'auth':
        return <Auth setCurrentPage={navigateToPage} />;
      case 'dashboard':
        return (
          <WorkspaceWrapper currentPage={currentPage} setCurrentPage={navigateToPage}>
            <Dashboard />
          </WorkspaceWrapper>
        );
      case 'portfolio':
        return (
          <WorkspaceWrapper currentPage={currentPage} setCurrentPage={navigateToPage}>
            <Portfolio />
          </WorkspaceWrapper>
        );
      case 'prediction':
        return (
          <WorkspaceWrapper currentPage={currentPage} setCurrentPage={navigateToPage}>
            <Prediction />
          </WorkspaceWrapper>
        );
      case 'signals':
        return (
          <WorkspaceWrapper currentPage={currentPage} setCurrentPage={navigateToPage}>
            <Signals />
          </WorkspaceWrapper>
        );
      case 'bots':
        return (
          <WorkspaceWrapper currentPage={currentPage} setCurrentPage={setCurrentPage}>
            <Bots />
          </WorkspaceWrapper>
        );
      case 'risk':
        return (
          <WorkspaceWrapper currentPage={currentPage} setCurrentPage={setCurrentPage}>
            <Risk />
          </WorkspaceWrapper>
        );
      case 'news':
        return (
          <WorkspaceWrapper currentPage={currentPage} setCurrentPage={setCurrentPage}>
            <News />
          </WorkspaceWrapper>
        );
      case 'wallet':
        return (
          <WorkspaceWrapper currentPage={currentPage} setCurrentPage={setCurrentPage}>
            <Wallet />
          </WorkspaceWrapper>
        );
      case 'admin':
        return (
          <WorkspaceWrapper currentPage={currentPage} setCurrentPage={setCurrentPage}>
            <Admin />
          </WorkspaceWrapper>
        );
      default:
        return <Landing setCurrentPage={navigateToPage} />;
    }
  };

  return <>{renderPage()}</>;
};

function App() {
  return (
    <AuthProvider>
      <NavigationRouter />
    </AuthProvider>
  );
}

export default App;
