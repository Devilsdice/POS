import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useSyncStore } from './store/useSyncStore';
import Login from './pages/Login';
import POSRegister from './pages/POSRegister';

function App() {
  const { initNetworkListeners } = useSyncStore();

  useEffect(() => {
    initNetworkListeners();
  }, [initNetworkListeners]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/pos" element={<POSRegister />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
