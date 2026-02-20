import { createContext, useContext, useEffect, useState } from "react";

// Read any user-selected theme, NOT system default
const getSavedTheme = () => localStorage.getItem("theme"); 

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  // Track if user has manually changed theme
  const [userSelectedTheme, setUserSelectedTheme] = useState(getSavedTheme());

  // Active theme shown in the UI
  const [theme, setTheme] = useState(() => {
    const saved = getSavedTheme();
    if (saved) return saved;

    // User has never toggled -> use system preference
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    return prefersDark ? "dark" : "light";
  });

  // Apply theme to HTML
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // If system theme changes AND user never picked manually, update theme
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const handleSystemChange = () => {
      if (!getSavedTheme()) {
        setTheme(media.matches ? "dark" : "light");
      }
    };

    media.addEventListener("change", handleSystemChange);
    return () => media.removeEventListener("change", handleSystemChange);
  }, []);

  // User manually toggles theme
  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === "dark" ? "light" : "dark";

      // Mark that the user explicitly changed the theme
      localStorage.setItem("theme", next);
      setUserSelectedTheme(next);

      window.dispatchEvent(new Event("themeChanged"));
      return next;
    });
  };


  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
