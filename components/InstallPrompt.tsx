'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { track } from '@/lib/shared/track';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISSED_KEY = 'meqe-install-dismissed';

export default function InstallPrompt() {
  const pathname = usePathname();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (localStorage.getItem(DISMISSED_KEY) === '1') return;
    const handler = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    const installed = () => track('pwa_install');
    window.addEventListener('appinstalled', installed);
    return () => window.removeEventListener('appinstalled', installed);
  }, []);

  // Durante a compra o aviso fixo cobriria a barra fixa de assentos no celular.
  if (!deferred || pathname.startsWith('/sessao')) return null;

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'dismissed') localStorage.setItem(DISMISSED_KEY, '1');
    setDeferred(null);
  }

  return (
    <div className="install-banner" role="region" aria-label="Instalar aplicativo">
      <span>Instale o Meqe Cine no seu aparelho:</span>
      <div className="install-actions">
        <button className="btn" type="button" onClick={() => void install()}>Instalar app</button>
        <button className="link-button" type="button" onClick={() => { localStorage.setItem(DISMISSED_KEY, '1'); setDeferred(null); }}>Agora não</button>
      </div>
    </div>
  );
}
