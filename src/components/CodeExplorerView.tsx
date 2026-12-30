import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { NATIVE_PROJECT_FILES, ProjectPlatform } from '../data/nativeProject';

type Filter = 'all' | ProjectPlatform;

const FILTER_LABELS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'همه فایل‌ها' },
  { id: 'protocol', label: 'پروتکل مشترک' },
  { id: 'windows', label: 'ویندوز (C++20)' },
  { id: 'android', label: 'اندروید (Kotlin / NDK)' },
  { id: 'docs', label: 'مستندات' },
];

export const CodeExplorerView: React.FC = () => {
  const [filter, setFilter] = useState<Filter>('all');
  const [selectedPath, setSelectedPath] = useState<string>(NATIVE_PROJECT_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const visibleFiles = useMemo(() => {
    if (filter === 'all') return NATIVE_PROJECT_FILES;
    return NATIVE_PROJECT_FILES.filter((f) => f.platform === filter);
  }, [filter]);

  const activeFile = useMemo(() => {
    return (
      visibleFiles.find((f) => f.path === selectedPath) ??
      visibleFiles[0] ??
      NATIVE_PROJECT_FILES[0]
    );
  }, [visibleFiles, selectedPath]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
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
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 border-b border-[#E3E6EB] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
            سورس‌کد واقعی ویندوز و اندروید
          </h1>
          <p className="text-sm leading-7 text-[#5B6472]">
            کل پروژه آماده کامپایل بدون وابستگی اضافه؛ شامل کپچر WASAPI، انتقال WinSock2، بافر حلقوی
            بدون قفل، موتور AAudio NDK و مدیریت هوشمند هندزفری و ایرپاد.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloading}
          className="flex items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>{downloading ? 'در حال ساخت ZIP...' : 'دانلود پروژه کامل (ZIP)'}</span>
        </button>
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E9ECEF] p-1 w-fit">
        {FILTER_LABELS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === item.id
                ? 'bg-white text-[#111827] shadow-sm'
                : 'text-[#5B6472] hover:text-[#111827]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Split Explorer */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        {/* File List */}
        <aside className="rounded-xl border border-[#E3E6EB] bg-white p-2 lg:col-span-4">
          <div className="divide-y divide-[#F3F4F6]">
            {visibleFiles.map((file) => {
              const active = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-right transition-colors cursor-pointer ${
                    active ? 'bg-[#FEF2F2] text-[#991B1B]' : 'text-[#111827] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <FileCode2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      active ? 'text-[#DC2626]' : 'text-[#6B7280]'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div dir="ltr" className="truncate text-left font-mono text-xs font-semibold">
                      {file.path}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-5 text-[#5B6472]">
                      {file.summary}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Code Viewer */}
        <div className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#0F172A] lg:col-span-8">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="min-w-0">
              <div dir="ltr" className="truncate text-left font-mono text-xs font-semibold text-white">
                {activeFile.path}
              </div>
              <div className="mt-0.5 text-[11px] text-[#94A3B8]">
                {activeFile.language} · {activeFile.code.split('\n').length} خط
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'کپی شد' : 'کپی کد'}</span>
            </button>
          </div>
          <pre
            dir="ltr"
            className="sb-scroll-dark max-h-[600px] overflow-auto p-5 text-left font-mono text-[12px] leading-6 text-[#E2E8F0] tabular-nums"
          >
            <code>{activeFile.code}</code>
          </pre>
        </div>
      </section>
    </div>
  );
};
