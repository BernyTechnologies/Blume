import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './pages/admin/AdminLayout';
import { BotAdminPage } from './pages/admin/BotAdminPage';
import { ConfigAdminPage } from './pages/admin/ConfigAdminPage';
import { CoronasAdminPage } from './pages/admin/CoronasAdminPage';
import { DashboardPage } from './pages/admin/DashboardPage';
import { DifuntosAdminPage } from './pages/admin/DifuntosAdminPage';
import { DonacionesAdminPage } from './pages/admin/DonacionesAdminPage';
import { FunerariasAdminPage } from './pages/admin/FunerariasAdminPage';
import { LoginPage } from './pages/admin/LoginPage';
import { AltaDifuntoPage } from './pages/public/AltaDifuntoPage';
import { DonacionesPage } from './pages/public/DonacionesPage';
import { HomePage } from './pages/public/HomePage';
import { MemorialesPage } from './pages/public/MemorialesPage';
import { RegistroFunerariaPage } from './pages/public/RegistroFunerariaPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas Públicas */}
        <Route path="/" element={<HomePage />} />
        <Route path="/donaciones" element={<DonacionesPage />} />
        <Route path="/memoriales" element={<MemorialesPage />} />
        <Route path="/memoriales/:difuntoId" element={<MemorialesPage />} />
        <Route path="/registro-funerarias" element={<RegistroFunerariaPage />} />
        <Route path="/alta-difunto" element={<AltaDifuntoPage />} />

        {/* Compatibilidad con rutas .html antiguas */}
        <Route path="/index.html" element={<Navigate to="/" replace />} />
        <Route path="/donaciones.html" element={<Navigate to="/donaciones" replace />} />
        <Route path="/memoriales.html" element={<Navigate to="/memoriales" replace />} />
        <Route path="/registro-funerarias.html" element={<Navigate to="/registro-funerarias" replace />} />
        <Route path="/FormularioFuneraria.html" element={<Navigate to="/alta-difunto" replace />} />

        {/* Portal Admin */}
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="funerarias" element={<FunerariasAdminPage />} />
          <Route path="difuntos" element={<DifuntosAdminPage />} />
          <Route path="coronas" element={<CoronasAdminPage />} />
          <Route path="donaciones" element={<DonacionesAdminPage />} />
          <Route path="bot" element={<BotAdminPage />} />
          <Route path="config" element={<ConfigAdminPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;
