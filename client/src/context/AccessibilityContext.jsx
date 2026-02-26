import { createContext, useContext, useState, useEffect } from "react";

const AccessibilityContext = createContext();

export function AccessibilityProvider({ children }) {
  const [highContrast, setHighContrast] = useState(false);
  const [dyslexiaFont, setDyslexiaFont] = useState(false);
  const [adhdFocus, setAdhdFocus] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  // Apply classes to body based on active modes
  useEffect(() => {
    const body = document.body;
    body.classList.toggle("high-contrast", highContrast);
    body.classList.toggle("dyslexia-font", dyslexiaFont);
    body.classList.toggle("adhd-focus", adhdFocus);
    body.classList.toggle("dark-mode", darkMode);
  }, [highContrast, dyslexiaFont, adhdFocus, darkMode]);

  return (
    <AccessibilityContext.Provider value={{
      highContrast, setHighContrast,
      dyslexiaFont, setDyslexiaFont,
      adhdFocus, setAdhdFocus,
      darkMode, setDarkMode,
    }}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  return useContext(AccessibilityContext);
}