import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AccessibilityProvider } from "./context/AccessibilityContext";
import StartTest from "./pages/StartTest";
import TestPage from "./pages/TestPage";
import Results from "./pages/Results";
import AccessibilityToolbar from "./components/AccessibilityToolbar";
import FocusTileOverlay from "./components/FocusTileOverlay";
import "./App.css";

function App() {
  return (
    <AccessibilityProvider>
      <BrowserRouter>
        <AccessibilityToolbar />
        <FocusTileOverlay />
        <Routes>
          <Route path="/" element={<StartTest />} />
          <Route path="/test" element={<TestPage />} />
          <Route path="/results" element={<Results />} />
        </Routes>
      </BrowserRouter>
    </AccessibilityProvider>
  );
}

export default App;