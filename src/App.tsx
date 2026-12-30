/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import JSZip from 'jszip';
import { Download } from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { LiveBridgeView } from './components/LiveBridgeView';
import { ArchitectureView } from './components/ArchitectureView';
import { CodeExplorerView } from './components/CodeExplorerView';
import { SetupGuideView } from './components/SetupGuideView';
import { NATIVE_PROJECT_FILES } from './data/nativeProject';

type TabId = 'bridge' | 'architecture' | 'code' | 'setup';

const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: 'bridge', label: 'شبیه‌ساز زنده' },
  { id: 'architecture', label: 'معماری فوق‌سبک' },
  { id: 'code', label: 'سورس‌کد واقعی' },
  { id: 'setup', label: 'راهنمای اتصال' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('bridge');
  const [downloadingZip, setDownloadingZip] = useState(false);

  const handleDownloadSource = async () => {
    setDownloadingZip(true);
    try {
      const zip = new JSZip();
      const root = zip.folder('XYZ-SoundBridge');
      if (root) {
        for (const file of NATIVE_PROJECT_FILES) {
          root.file(file.path, file.code);
        }
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'XYZ-SoundBridge-Source.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#F4F5F7] text-[#111827] flex flex-col">
      {/* Three-zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E3E6EB] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand wordmark + red SB mark */}
          <button
            type="button"
            onClick={() => setActiveTab('bridge')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandLogo size={32} />
            <span dir="ltr" className="text-base font-extrabold tracking-tight text-[#111827]">
              XYZ SoundBridge
            </span>
          </button>

          {/* Zone 2: Clean single-line text navigation */}
          <nav className="hidden md:flex items-center gap-6" aria-label="منوی اصلی">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#111827]' : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#DC2626]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadSource}
              disabled={downloadingZip}
              className="flex items-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloadingZip ? 'در حال آماده‌سازی...' : 'دانلود سورس'}</span>
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row */}
        <nav
          className="flex items-center gap-4 overflow-x-auto border-t border-[#F0F2F5] px-4 md:hidden"
          aria-label="منوی موبایل"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative shrink-0 whitespace-nowrap py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active ? 'text-[#DC2626]' : 'text-[#5B6472]'
                }`}
              >
                {item.label}
                {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#DC2626]" />}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {activeTab === 'bridge' && (
          <LiveBridgeView onOpenCode={() => setActiveTab('code')} />
        )}
        {activeTab === 'architecture' && <ArchitectureView />}
        {activeTab === 'code' && <CodeExplorerView />}
        {activeTab === 'setup' && <SetupGuideView />}
      </main>

      {/* Minimal Quiet Footer */}
      <footer className="border-t border-[#E3E6EB] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-[#5B6472] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <BrandLogo size={18} />
            <span dir="ltr" className="font-semibold text-[#111827]">
              XYZ SoundBridge
            </span>
          </div>
          <div>
            پروتکل مستقیم PCM باینری · ویندوز (WASAPI C++20) و اندروید (AAudio NDK)
          </div>
        </div>
      </footer>
    </div>
  );
}
