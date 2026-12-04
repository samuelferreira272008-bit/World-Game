import React, { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        data-pwa-install="true"
        onClick={() => void install()}
        className="px-4 py-2 tf2-btn-amber font-display font-bold text-base tracking-wide uppercase transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
      >
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        Instalar App Offline
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-pwa-install-ios="true"
          onClick={() => setShowIOSGuide(true)}
          className="px-4 py-2 tf2-btn-taupe font-display font-bold text-base tracking-wide uppercase transition-colors cursor-pointer whitespace-nowrap"
        >
          Instalar no iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(22,19,16,0.86)] p-4">
            <div className="w-full max-w-sm tf2-panel p-5 space-y-3">
              <h3 className="font-display font-bold text-xl tracking-wide text-[#ece5d3]">
                INSTALAR NO IPHONE / IPAD
              </h3>
              <p className="text-xs text-[#d6cebc] leading-relaxed">
                1. Toque no botão <strong className="text-[#f4a261]">Compartilhar</strong> na barra do Safari.
                <br />
                2. Role para baixo e toque em <strong className="text-[#f4a261]">Adicionar à Tela de Início</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 tf2-btn-taupe text-xs font-bold uppercase cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      data-offline-indicator="true"
      className="fixed bottom-14 left-4 z-40 tf2-hud-plaque px-3 py-1.5 flex items-center gap-2 text-xs font-mono-num text-[#f4a261]"
    >
      <span className="h-2 w-2 rounded-full bg-[#88b566]" aria-hidden="true" />
      Modo Offline · Cache Local Ativo
    </div>
  );
};
