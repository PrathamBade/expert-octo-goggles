import { BrowserRouter, Routes, Route } from "react-router-dom";
import StartTest from "./pages/StartTest";
import TestPage from "./pages/TestPage";
import Results from "./pages/Results";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StartTest />} />
        <Route path="/test" element={<TestPage />} />
        <Route path="/results" element={<Results />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;