import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import CameraSummaryModal from './components/CameraSummaryModal';
import Dashboard from './pages/Dashboard';
import Registros from './pages/Registros';
import Relatorios from './pages/Relatorios';
import Maps from './pages/Maps';
import ErrorNotice, { errorMessage } from './components/ErrorNotice';
import { getCameras, getInfractions } from './lib/db';
import type { Camera } from './lib/supabase';
import type { CameraSummary } from './components/CameraSummaryModal';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'registros' | 'relatorios' | 'maps'>('dashboard');
  const [selectedCameraId, setSelectedCameraId] = useState<string | undefined>();
  const [showCameraSummary, setShowCameraSummary] = useState(false);
  const [selectedCameraForSummary, setSelectedCameraForSummary] = useState<string | undefined>();
  const [cameraSummary, setCameraSummary] = useState<CameraSummary | null>(null);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('Admin User');
  const [userRole, setUserRole] = useState('Operador');

  useEffect(() => {
    const storedName = localStorage.getItem('app_user_name');
    const storedRole = localStorage.getItem('app_user_role');
    if (storedName) setUserName(storedName);
    if (storedRole) setUserRole(storedRole);

    const loadData = async () => {
      setLoading(true);
      try {
        setCameras(await getCameras());
        setLoadError(null);
      } catch (err) {
        console.error('Failed to load cameras:', err);
        setLoadError(errorMessage(err));
      }
      setLoading(false);
    };
    loadData();
  }, []);

  const handleCameraClick = async (cameraId: string) => {
    const camera = cameras.find((c) => c.id === cameraId);
    if (!camera) return;

    setSelectedCameraForSummary(cameraId);
    setCameraSummary({ id: cameraId, name: camera.name, location: camera.location, total: 0, processed: 0, pending: 0, inReview: 0 });
    setShowCameraSummary(true);

    try {
      const list = await getInfractions({ cameraId, limit: 5000 });
      setCameraSummary({
        id: cameraId,
        name: camera.name,
        location: camera.location,
        total: list.length,
        processed: list.filter((i) => i.processed).length,
        pending: list.filter((i) => !i.processed).length,
        inReview: list.filter((i) => i.review?.toUpperCase() === 'PENDENTE').length,
      });
    } catch (err) {
      console.error('Failed to load camera infractions:', err);
    }
  };

  const handleNavigateToRegistros = () => {
    if (selectedCameraForSummary) {
      setSelectedCameraId(selectedCameraForSummary);
      setShowCameraSummary(false);
      setCurrentPage('registros');
    }
  };

  const handleProfileChange = (name: string, role: string) => {
    setUserName(name);
    setUserRole(role);
    localStorage.setItem('app_user_name', name);
    localStorage.setItem('app_user_role', role);
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'registros':
        return <Registros initialCameraId={selectedCameraId} />;
      case 'relatorios':
        return <Relatorios />;
      case 'maps':
        return (
          <Maps
            cameras={cameras}
            onCameraClick={handleCameraClick}
            onCameraAdded={(camera) => setCameras((prev) => [...prev, camera])}
          />
        );
      default:
        return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-neutral-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-neutral-900"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-neutral-50">
      <Sidebar isOpen={sidebarOpen} onNavigate={setCurrentPage} currentPage={currentPage} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          userName={userName}
          userRole={userRole}
          onUserChange={handleProfileChange}
        />
        <main className="flex-1 overflow-auto">
          {loadError && <div className="px-8 pt-6"><ErrorNotice message={loadError} /></div>}
          {renderPage()}
        </main>
      </div>
      <CameraSummaryModal
        camera={cameraSummary}
        isOpen={showCameraSummary}
        onClose={() => setShowCameraSummary(false)}
        onViewDetections={handleNavigateToRegistros}
      />
    </div>
  );
}

export default App;
