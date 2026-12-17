'use client';

import { useEffect, useState } from 'react';

function detectInAppBrowser(): string | null {
  if (typeof window === 'undefined') return null;

  const win = window as unknown as Record<string, unknown>;
  const ua = navigator.userAgent || '';

  if (
    typeof win.TelegramWebview !== 'undefined' ||
    typeof win.TelegramWebviewProxy !== 'undefined' ||
    /Telegram/i.test(ua)
  ) {
    return 'Telegram';
  }

  if (/Twitter|X-App/i.test(ua)) return 'X (Twitter)';
  if (/Instagram/i.test(ua)) return 'Instagram';
  if (/FBAN|FBAV/i.test(ua)) return 'Facebook';
  if (/; wv\)/i.test(ua)) return 'navegador interno do app';

  return null;
}

export function InAppBrowserBanner() {
  const [appName, setAppName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setAppName(detectInAppBrowser());
  }, []);

  if (!appName || dismissed) return null;

  const handleCopy = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
    }
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="mb-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="leading-relaxed">
          <strong>⚠️ Você abriu pelo {appName}.</strong> O envio de prints costuma travar aqui.
          Toque nos <strong>3 pontinhos (⋮)</strong> e escolha <strong>Abrir no navegador</strong>{' '}
          (Chrome ou Safari) ou copie o link abaixo:
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Fechar aviso"
          className="shrink-0 text-amber-700 hover:text-amber-950"
        >
          ✕
        </button>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className="mt-2 w-full rounded-xl bg-amber-900 px-3 py-1.5 font-semibold text-white active:scale-[0.99]"
      >
        {copied ? '✅ Link copiado! Cole no Chrome ou Safari' : '📋 Copiar link do site'}
      </button>
    </div>
  );
}