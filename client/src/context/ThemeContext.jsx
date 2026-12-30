import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
export const useTheme = () => useContext(ThemeContext);

const read = (key, fallback) => localStorage.getItem(key) ?? fallback;

// Light or dark mode, and the helper character in the corner. Both are saved in the browser.
export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => read('laplearn_dark', window.matchMedia('(prefers-color-scheme: dark)').matches ? '1' : '0') === '1');
  const [buddy, setBuddy] = useState(() => read('laplearn_buddy', '1') === '1');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('laplearn_dark', dark ? '1' : '0');
  }, [dark]);
  useEffect(() => {
    localStorage.setItem('laplearn_buddy', buddy ? '1' : '0');
  }, [buddy]);

  return <ThemeContext.Provider value={{ dark, setDark, buddy, setBuddy }}>{children}</ThemeContext.Provider>;
}
