import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const AppearanceContext = createContext(null);

const defaults = { theme: 'dark', boardColor: '#1c2130', sound: true, lobbySize: 5 };

export const AppearanceProvider = ({ children }) => {
  const { user } = useAuth();
  const [appearance, setAppearance] = useState(defaults);

  // Sync with user's saved preferences when they log in
  useEffect(() => {
    if (user?.appearance) setAppearance(user.appearance);
  }, [user]);

  // Apply theme to <html> element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', appearance.theme);
  }, [appearance.theme]);

  const updateAppearance = (key, value) => {
    setAppearance((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <AppearanceContext.Provider value={{ appearance, updateAppearance }}>
      {children}
    </AppearanceContext.Provider>
  );
};

export const useAppearance = () => useContext(AppearanceContext);
