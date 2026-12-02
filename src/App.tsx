import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './layouts/Navbar';
import { Footer } from './layouts/Footer';
import { HomePage } from './pages/HomePage';
import { AdminWorkspace } from './pages/AdminWorkspace';
import { DocsPage } from './pages/DocsPage';
import { ToastContainer } from './components/common/ToastContainer';
import { api, setAuthToken } from './services/api';
import type {
  AdminModuleId,
  AppPage,
  PublicServerStatus,
  SafeConnectionInfo,
  ServerSummary,
  ToastItem,
} from './types/mysql';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [activeModule, setActiveModule] = useState<AdminModuleId>('connection');

  const [publicStatus, setPublicStatus] = useState<PublicServerStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  const [connectionInfo, setConnectionInfo] = useState<SafeConnectionInfo | null>(null);
  const [summary, setSummary] = useState<ServerSummary | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: 'success' | 'error' | 'info', title: string, message?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 5000);
    },
    [dismissToast]
  );

  const loadPublicStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await api.getPublicStatus();
      setPublicStatus(res);
    } catch {
      setPublicStatus(null);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublicStatus();
  }, [loadPublicStatus]);

  const refreshSummary = useCallback(async () => {
    try {
      const res = await api.getSummary();
      setConnectionInfo(res.connectionInfo);
      setSummary(res.summary);
    } catch (err) {
      pushToast(
        'error',
        'Күйді жаңарту қатесі',
        err instanceof Error ? err.message : undefined
      );
    }
  }, [pushToast]);

  const handleAuthenticated = useCallback(
    async (token: string, info: SafeConnectionInfo) => {
      setAuthToken(token);
      setConnectionInfo(info);
      try {
        const res = await api.getSummary();
        setSummary(res.summary);
      } catch {
        setSummary(null);
      }
      loadPublicStatus();
    },
    [loadPublicStatus]
  );

  const handleDisconnect = useCallback(async () => {
    try {
      await api.disconnect();
    } catch {
      // Ignore disconnect errors if session already expired
    } finally {
      setAuthToken(null);
      setConnectionInfo(null);
      setSummary(null);
      pushToast('info', 'Байланыс үзілді', 'MySQL серверімен сессия жабылды.');
    }
  }, [pushToast]);

  const handleNavigate = useCallback((page: AppPage, module?: AdminModuleId) => {
    setCurrentPage(page);
    if (module) {
      setActiveModule(module);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#050505] text-[#F5F5F5]">
      <Navbar
        currentPage={currentPage}
        activeModule={activeModule}
        onNavigate={handleNavigate}
      />

      <div className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            status={publicStatus}
            statusLoading={statusLoading}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'admin' && (
          <AdminWorkspace
            activeModule={activeModule}
            onSelectModule={setActiveModule}
            onGoHome={() => handleNavigate('home')}
            connectionInfo={connectionInfo}
            summary={summary}
            publicStatus={publicStatus}
            onAuthenticated={handleAuthenticated}
            onDisconnect={handleDisconnect}
            onRefreshSummary={refreshSummary}
            onToast={pushToast}
          />
        )}

        {currentPage === 'docs' && <DocsPage onNavigate={handleNavigate} />}
      </div>

      <Footer onNavigate={(page) => handleNavigate(page)} />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
