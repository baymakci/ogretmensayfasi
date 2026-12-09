import React, { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

export interface AuthDomainHelpInfo {
  hostname: string;
  settingsUrl: string;
}

interface UnauthorizedDomainNoticeProps {
  info: AuthDomainHelpInfo;
}

export const UnauthorizedDomainNotice: React.FC<UnauthorizedDomainNoticeProps> = ({
  info,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(info.hostname);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="mt-2 pt-2 border-t border-red-200 space-y-2">
      <div className="flex items-center justify-between gap-2 bg-white border border-red-200 rounded-md px-2.5 py-1.5">
        <code className="text-[11px] font-mono text-slate-900 truncate">
          {info.hostname}
        </code>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-600" />
              <span>Kopyalandı</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Kopyala</span>
            </>
          )}
        </button>
      </div>
      <a
        href={info.settingsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-800 hover:text-red-950 underline"
      >
        <span>Firebase Yetkili Alan Adları Ayarını Aç</span>
        <ExternalLink className="w-3 h-3 shrink-0" />
      </a>
    </div>
  );
};
