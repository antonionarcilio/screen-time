import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { applyLanguageOverride } from '@/platform/translate';
import { loadSettings, onSettingsChanged } from '@/storage/settings-repository';
import { applyTheme } from '@/ui/lib/apply-theme';

// A settings read that fails must not leave the page blank: fall back to browser language + system theme.
async function applyStoredPreferences(): Promise<{ language: string; stopTheme: () => void }> {
  const settings = await loadSettings().catch(() => null);
  const language = settings?.language ?? 'browser';
  applyLanguageOverride(language);
  return { language, stopTheme: applyTheme(settings?.theme ?? 'system') };
}

// Re-applies on every settings change; the theme listener of the previous application is stopped first.
function startApplyingPreferences(onApplied: (language: string) => void): () => void {
  let active = true;
  let stopTheme = () => {};
  const apply = async () => {
    const applied = await applyStoredPreferences();
    stopTheme();
    stopTheme = applied.stopTheme;
    if (active) onApplied(applied.language);
  };
  void apply();
  const stopListening = onSettingsChanged(apply);
  return () => {
    active = false;
    stopListening();
    stopTheme();
  };
}

function useAppliedLanguage(): string | null {
  const [appliedLanguage, setAppliedLanguage] = useState<string | null>(null);
  useEffect(() => startApplyingPreferences(setAppliedLanguage), []);
  return appliedLanguage;
}

/**
 * Applies the stored language and theme to the page and keeps them live. Children render only
 * after the first application, so the page never flashes the wrong language, and are remounted
 * (keyed by language) when the language changes because `translate()` is not reactive.
 *
 * @example mountPage wraps every entrypoint: <PreferencesBoundary><PopupPage /></PreferencesBoundary>
 */
export function PreferencesBoundary({ children }: { children: ReactNode }) {
  const appliedLanguage = useAppliedLanguage();
  if (appliedLanguage === null) return null;
  return <Fragment key={appliedLanguage}>{children}</Fragment>;
}
