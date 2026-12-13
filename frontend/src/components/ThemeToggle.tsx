import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type SchemeOverride = 'light' | 'dark' | null;

function readSystemPref(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredOverride(): SchemeOverride {
  try {
    const val = localStorage.getItem('color-scheme');
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

export function ThemeToggle() {
  const [override, setOverride] = useState<SchemeOverride>(readStoredOverride);
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(readSystemPref);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemScheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', override ?? 'light dark');
    }
  }, [override]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        setOverride(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const activeScheme = override ?? systemScheme;

  const handleToggle = () => {
    const target: 'light' | 'dark' = activeScheme === 'dark' ? 'light' : 'dark';
    if (target === systemScheme) {
      setOverride(null);
      try {
        localStorage.removeItem('color-scheme');
      } catch {
        // Ignore storage write restriction
      }
    } else {
      setOverride(target);
      try {
        localStorage.setItem('color-scheme', target);
      } catch {
        // Ignore storage write restriction
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={activeScheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      className="inline-flex h-10 w-10 items-center justify-center rounded-xl surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
    >
      {activeScheme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
}
