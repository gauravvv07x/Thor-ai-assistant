export type LanguageOption = {
  code: string;
  label: string;
  native: string;
};

export const LANGUAGES: LanguageOption[] = [
  { code: "en-IN", label: "English (India)", native: "English" },
  { code: "hi-IN", label: "Hindi", native: "हिन्दी" },
  { code: "en-US", label: "English (US)", native: "English" },
  { code: "bn-IN", label: "Bengali", native: "বাংলা" },
  { code: "ta-IN", label: "Tamil", native: "தமிழ்" },
  { code: "te-IN", label: "Telugu", native: "తెలుగు" },
  { code: "mr-IN", label: "Marathi", native: "मराठी" },
  { code: "gu-IN", label: "Gujarati", native: "ગુજરાતી" },
  { code: "kn-IN", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml-IN", label: "Malayalam", native: "മലയാളം" },
  { code: "pa-IN", label: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "ur-IN", label: "Urdu", native: "اردو" },
  { code: "es-ES", label: "Spanish", native: "Español" },
  { code: "fr-FR", label: "French", native: "Français" },
  { code: "de-DE", label: "German", native: "Deutsch" },
  { code: "ar-SA", label: "Arabic", native: "العربية" },
  { code: "ja-JP", label: "Japanese", native: "日本語" },
];

export function languageLabel(code: string) {
  return LANGUAGES.find((l) => l.code === code)?.label ?? code;
}

export function languageName(code: string) {
  return LANGUAGES.find((l) => l.code === code)?.label ?? "English";
}
