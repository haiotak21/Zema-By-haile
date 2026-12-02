import React, { createContext, useContext, useState, useEffect } from 'react';
import { Language } from '../types';
import { getTranslation } from '../utils/i18n';
import { setTrLanguage } from '../utils/tr';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // English by default. People choose another language in the welcome window or the language menu.
  const [language, setLanguageState] = useState<Language>(() => {
    // One-time reset: Amharic used to be pre-selected for everyone, so earlier visitors may have it
    // without having chosen it. Start them in English once; their choices are kept from then on.
    if (!localStorage.getItem('zema_lang_default_en')) {
      localStorage.setItem('zema_lang_default_en', '1');
      localStorage.setItem('zema_lang', 'en');
    }
    return (localStorage.getItem('zema_lang') as Language) || 'en';
  });

  setTrLanguage(language); // before the children render, so tr() uses it

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('zema_lang', lang);
  };

  const t = (key: string) => getTranslation(language, key);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
};
