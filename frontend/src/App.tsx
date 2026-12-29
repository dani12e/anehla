import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import ScrollManager from "./components/ScrollManager/ScrollManager";
import HomePage from "./pages/HomePage/HomePage";
import AboutPage from "./pages/AboutPage/AboutPage";
import PrivacyPage from "./pages/PrivacyPage/PrivacyPage";


function App() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <Routes>
        <Route path="/" element={<HomePage />} />
        {/* Pages of the previous site, now part of the homepage. */}
        <Route path="/products" element={<Navigate to="/#building" replace />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/how-it-works" element={<Navigate to="/#approach" replace />} />
        <Route path="/privacy" element={<PrivacyPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
