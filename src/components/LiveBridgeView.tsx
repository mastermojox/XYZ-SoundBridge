import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bluetooth,
  Cable,
  Headphones,
  Monitor,
  Pause,
  Play,
  Smartphone,
  Speaker,
  Upload,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { SoundBridgeWebAudio, TestSourceType } from '../utils/audioEngine';

export type TransportMode = 'usb' | 'wifi';
export type OutputRoute = 'speaker' | 'wired' | 'airpods';

interface LiveBridgeViewProps {
  onOpenCode: () => void;
}

const ROUTE_META: Record<
  OutputRoute,
  {
    label: string;
    detail: string;
    codec: string;
    recommendedFrames: number;
    dacOverheadMs: number;
  }
> = {
  speaker: {
    label: 'بلندگوی گوشی',
    detail: 'AAudio Low-Latency',
    codec: 'PCM 16-bit مستقیم',
    recommendedFrames: 192,
    dacOverheadMs: 2.5,
  },
  wired: {
    label: 'هندزفری سیمی',
    detail: '۳.۵ میلی‌متری یا USB-C',
    codec: 'PCM 16-bit بدون تأخیر بی‌سیم',
    recommendedFrames: 128,
    dacOverheadMs: 1.5,
  },
  airpods: {
    label: 'ایرپاد و بلوتوث',
    detail: 'A2DP / LE Audio (بدون افت HFP)',
    codec: 'استریو کامل ۴۸kHz',
    recommendedFrames: 512,
    dacOverheadMs: 38,
  },
};

export const LiveBridgeView: React.FC<LiveBridgeViewProps> = ({ onOpenCode }) => {
  const [transport, setTransport] = useState<TransportMode>('usb');
  const [route, setRoute] = useState<OutputRoute>('airpods');
  const [winReady, setWinReady] = useState(false);
  const [androidReady, setAndroidReady] = useState(false);
  const [sampleRate, setSampleRate] = useState<44100 | 48000>(48000);
  const [frameSize, setFrameSize] = useState<64 | 128 | 256 | 512>(128);
  const [volume, setVolume] = useState(65);
  const [muted, setMuted] = useState(false);
  const [pan, setPan] = useState(0);
  const [sourceType, setSourceType] = useState<TestSourceType>('chord');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [peerIp, setPeerIp] = useState('192.168.1.42');
  const [wifiBand, setWifiBand] = useState<'5ghz' | '2.4ghz'>('5ghz');

  const engineRef = useRef<SoundBridgeWebAudio | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const meterRef = useRef<number>(0);
  const [meterLevel, setMeterLevel] = useState(0);

  const isConnected = winReady && androidReady;

  // Deterministic engineering latency calculation (no fake random numbers)
  const latency = useMemo(() => {
    const packetMs = (frameSize / sampleRate) * 1000;
    const captureMs = transport === 'usb' ? 2.6 : 4.0;
    const linkMs = transport === 'usb' ? 0.8 : wifiBand === '5ghz' ? 3.2 : 9.5;
    const ringBufferMs =
      transport === 'usb' ? Math.max(packetMs * 1.5, 2.7) : Math.max(packetMs * 2.5, 6.0);
    const routeMs = ROUTE_META[route].dacOverheadMs;
    const totalMs = captureMs + packetMs + linkMs + ringBufferMs + routeMs;
    const bitrateMbps = (sampleRate * 2 * 16) / 1_000_000;
    const packetBytes = 8 + frameSize * 2 * 2;
    const packetsPerSec = Math.round(sampleRate / frameSize);
    return {
      packetMs,
      captureMs,
      linkMs,
      ringBufferMs,
      routeMs,
      totalMs,
      bitrateMbps,
      packetBytes,
      packetsPerSec,
    };
  }, [frameSize, sampleRate, transport, wifiBand, route]);

  useEffect(() => {
    engineRef.current = new SoundBridgeWebAudio();
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setVolume(volume / 100);
  }, [volume]);

  useEffect(() => {
    engineRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    engineRef.current?.setPan(pan);
  }, [pan]);

  useEffect(() => {
    // Keep preview audible delay capped cleanly so audio stays pleasant to test
    const simDelay = Math.min(latency.totalMs, 160);
    engineRef.current?.setLatencyMs(simDelay);
  }, [latency.totalMs]);

  useEffect(() => {
    if (!isConnected && audioPlaying) {
      engineRef.current?.stop();
      setAudioPlaying(false);
    }
  }, [isConnected, audioPlaying]);

  useEffect(() => {
    if (audioPlaying && isConnected) {
      engineRef.current?.start(sourceType, selectedFile);
    }
  }, [sourceType, selectedFile, audioPlaying, isConnected]);

  // Waveform animation loop on compositor canvas
  useEffect(() => {
    let raf = 0;
    const samples = new Uint8Array(new ArrayBuffer(512));
    let frameTick = 0;

    const render = () => {
      const canvas = canvasRef.current;
      const engine = engineRef.current;
      if (canvas && engine) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(120, Math.floor(rect.width * dpr));
        const h = Math.max(48, Math.floor(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, w, h);

          // Center reference line
          ctx.strokeStyle = '#E3E6EB';
          ctx.lineWidth = Math.max(1, dpr);
          ctx.beginPath();
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
          ctx.stroke();

          const rms = isConnected && audioPlaying ? engine.getWaveform(samples) : 0;
          meterRef.current = rms;

          ctx.strokeStyle = isConnected && audioPlaying ? '#DC2626' : '#9CA3AF';
          ctx.lineWidth = 2 * dpr;
          ctx.lineJoin = 'round';
          ctx.beginPath();

          const slice = w / samples.length;
          for (let i = 0; i < samples.length; i++) {
            const v = (samples[i] - 128) / 128;
            const y = h / 2 + v * (h * 0.42);
            const x = i * slice;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      frameTick++;
      if (frameTick % 6 === 0) {
        setMeterLevel(meterRef.current);
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [isConnected, audioPlaying]);

  const handleTogglePlayback = () => {
    if (!isConnected) return;
    if (audioPlaying) {
      engineRef.current?.stop();
      setAudioPlaying(false);
    } else {
      if (sourceType === 'file' && !selectedFile) {
        fileInputRef.current?.click();
        return;
      }
      engineRef.current?.start(sourceType, selectedFile);
      setAudioPlaying(true);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setSourceType('file');
    if (isConnected) {
      engineRef.current?.start('file', file);
      setAudioPlaying(true);
    }
  };

  const handleDisconnectAll = () => {
    engineRef.current?.stop();
    setAudioPlaying(false);
    setWinReady(false);
    setAndroidReady(false);
  };

  const handleQuickConnectBoth = () => {
    setWinReady(true);
    setAndroidReady(true);
  };

  const handleRouteSelect = (nextRoute: OutputRoute) => {
    setRoute(nextRoute);
    if (nextRoute === 'wired') setFrameSize(128);
    else if (nextRoute === 'speaker') setFrameSize(256);
    else setFrameSize(512);
  };

  const winStatusText = isConnected
    ? 'متصل — در حال ارسال استریو'
    : winReady
      ? 'در انتظار زدن «اتصال» روی گوشی'
      : androidReady
        ? 'گوشی آماده است — دکمه اتصال را بزنید'
        : 'آماده برقراری پل صوتی';

  const androidStatusText = isConnected
    ? `متصل — خروجی روی ${ROUTE_META[route].label}`
    : androidReady
      ? 'در انتظار زدن «اتصال» روی ویندوز'
      : winReady
        ? 'ویندوز آماده است — دکمه اتصال را بزنید'
        : 'آماده دریافت صدا از کامپیوتر';

  return (
    <div className="space-y-8">
      {/* Intro & Mode Bar */}
      <section className="flex flex-col gap-5 border-b border-[#E3E6EB] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2">
          <h1
            className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            پل صوتی فوق‌سبک بین کامپیوتر ویندوز و گوشی اندروید
          </h1>
          <p className="text-sm leading-7 text-[#5B6472] sm:text-[15px]">
            روی هر دو دستگاه دکمه <strong className="font-semibold text-[#111827]">اتصال</strong> را
            بزنید تا دست‌دهی دوطرفه انجام شود. از کابل USB یا شبکه Wi-Fi استفاده کنید و صدا را روی
            بلندگو، هندزفری سیمی یا ایرپاد با تأخیر حداقلی بشنوید.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="flex items-center gap-1 rounded-lg bg-[#E9ECEF] p-1"
            role="group"
            aria-label="روش اتصال"
          >
            <button
              type="button"
              onClick={() => setTransport('usb')}
              className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                transport === 'usb'
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              <Cable className="h-3.5 w-3.5" />
              <span>کابل USB</span>
            </button>
            <button
              type="button"
              onClick={() => setTransport('wifi')}
              className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                transport === 'wifi'
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              <Wifi className="h-3.5 w-3.5" />
              <span>شبکه Wi-Fi</span>
            </button>
          </div>

          {!isConnected ? (
            <button
              type="button"
              onClick={handleQuickConnectBoth}
              className="rounded-lg bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1F2937] whitespace-nowrap shrink-0 cursor-pointer"
            >
              اتصال هم‌زمان هر دو
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDisconnectAll}
              className="rounded-lg border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F3F4F6] whitespace-nowrap shrink-0 cursor-pointer"
            >
              قطع اتصال
            </button>
          )}
        </div>
      </section>

      {/* Dual Device Interactive Stage */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Windows Desktop Client */}
        <article className="flex flex-col rounded-xl border border-[#E3E6EB] bg-white lg:col-span-5">
          {/* Native-style minimal Win32 titlebar */}
          <div className="flex items-center justify-between border-b border-[#E3E6EB] px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo size={26} />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-bold text-[#111827] whitespace-nowrap">
                  <Monitor className="h-3.5 w-3.5 text-[#5B6472]" />
                  <span>اپ دسکتاپ ویندوز</span>
                </div>
                <div className="text-[11px] text-[#5B6472]">
                  WASAPI Loopback · C++20 · حدود ۴MB رم
                </div>
              </div>
            </div>
            <span className="text-[11px] font-medium text-[#5B6472] whitespace-nowrap shrink-0">
              {winReady ? (isConnected ? 'متصل' : 'منتظر گوشی') : 'آفلاین'}
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-6 p-5">
            <div className="space-y-4">
              {/* Target Connection Input */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#111827]">
                  {transport === 'usb' ? 'تونل مستقیم USB' : 'آدرس IP گوشی در شبکه Wi-Fi'}
                </label>
                {transport === 'usb' ? (
                  <div className="flex items-center justify-between rounded-lg border border-[#E3E6EB] bg-[#F8F9FA] px-3 py-2.5 text-xs">
                    <span className="text-[#5B6472]">پورت محلی ADB Reverse</span>
                    <span dir="ltr" className="font-mono font-medium text-[#111827] tabular-nums">
                      127.0.0.1:48120
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={peerIp}
                      onChange={(e) => setPeerIp(e.target.value)}
                      placeholder="192.168.1.42"
                      className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 font-mono text-xs text-[#111827] tabular-nums focus:border-[#DC2626] focus:outline-none"
                    />
                    <div className="flex shrink-0 items-center rounded-lg bg-[#F1F3F5] p-0.5">
                      <button
                        type="button"
                        onClick={() => setWifiBand('5ghz')}
                        className={`rounded-md px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                          wifiBand === '5ghz'
                            ? 'bg-white text-[#111827] shadow-sm'
                            : 'text-[#5B6472]'
                        }`}
                      >
                        5GHz
                      </button>
                      <button
                        type="button"
                        onClick={() => setWifiBand('2.4ghz')}
                        className={`rounded-md px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                          wifiBand === '2.4ghz'
                            ? 'bg-white text-[#111827] shadow-sm'
                            : 'text-[#5B6472]'
                        }`}
                      >
                        2.4
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Audio Source Selector for Live Demo */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111827]">منبع صدای آزمایشی</span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1 text-[11px] font-medium text-[#DC2626] hover:underline cursor-pointer"
                  >
                    <Upload className="h-3 w-3" />
                    <span>انتخاب فایل صوتی</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['chord', 'آکورد تست بلندگو'],
                      ['sweep', 'چپ و راست استریو'],
                      ['sine', 'موج ۴۴۰ هرتز'],
                      ['pink', 'نویز صورتی'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSourceType(id)}
                      className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        sourceType === id
                          ? 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                          : 'border-[#E3E6EB] bg-white text-[#4B5563] hover:bg-[#F8F9FA]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {sourceType === 'file' && selectedFile && (
                  <p className="truncate text-[11px] text-[#5B6472]">
                    فایل فعال: <span className="font-medium text-[#111827]">{selectedFile.name}</span>
                  </p>
                )}
              </div>

              {/* Status Text */}
              <div className="border-t border-[#F0F2F5] pt-4 text-xs text-[#5B6472]">
                {winStatusText}
              </div>
            </div>

            {/* Windows Primary Connect Action */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setWinReady((prev) => !prev)}
                className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                  winReady
                    ? 'border border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                    : 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                }`}
              >
                <span>{winReady ? 'قطع اتصال ویندوز' : 'اتصال'}</span>
              </button>
              <button
                type="button"
                onClick={handleTogglePlayback}
                disabled={!isConnected}
                className={`flex h-10 w-full items-center justify-center gap-2 rounded-lg border text-xs font-semibold transition-colors ${
                  isConnected
                    ? 'border-[#D1D5DB] bg-white text-[#111827] hover:bg-[#F8F9FA] cursor-pointer'
                    : 'border-[#E3E6EB] bg-[#F4F5F7] text-[#9CA3AF] cursor-not-allowed'
                }`}
              >
                {audioPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>
                  {isConnected
                    ? audioPlaying
                      ? 'توقف پخش صدای تست'
                      : 'پخش صدای زنده از کامپیوتر به گوشی'
                    : 'ابتدا در هر دو دستگاه «اتصال» را بزنید'}
                </span>
              </button>
            </div>
          </div>
        </article>

        {/* Center Wire Bridge Visualizer */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E3E6EB] bg-white p-5 lg:col-span-2">
          <div className="space-y-1 text-center">
            <div className="text-xs font-semibold text-[#111827]">
              {transport === 'usb' ? 'کابل USB' : 'شبکه Wi-Fi'}
            </div>
            <div className="text-[11px] text-[#5B6472]">
              {isConnected ? 'لینک فعال' : 'منتظر دست‌دهی'}
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 py-2">
            <div className="font-mono text-2xl font-bold tracking-tight text-[#111827] tabular-nums">
              {latency.totalMs.toFixed(1)}
              <span className="mr-1 text-xs font-medium text-[#5B6472]">ms</span>
            </div>
            <span className="text-[11px] text-[#5B6472]">تأخیر تخمینی کل</span>

            <canvas
              ref={canvasRef}
              className="h-16 w-full rounded-lg border border-[#E3E6EB] bg-[#F8F9FA]"
              aria-label="نمودار زنده موج صوتی"
            />
          </div>

          <div className="space-y-2 border-t border-[#E3E6EB] pt-3 text-[11px] text-[#5B6472]">
            <div className="flex items-center justify-between">
              <span>بسته صوتی</span>
              <span className="font-mono font-medium text-[#111827] tabular-nums">
                {latency.packetBytes} B
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>نرخ ارسال</span>
              <span className="font-mono font-medium text-[#111827] tabular-nums">
                {latency.packetsPerSec}/s
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>پهنای باند</span>
              <span className="font-mono font-medium text-[#111827] tabular-nums">
                {latency.bitrateMbps.toFixed(2)} Mb/s
              </span>
            </div>
          </div>
        </div>

        {/* Android Mobile Client */}
        <article className="flex flex-col rounded-xl border border-[#E3E6EB] bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E3E6EB] px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo size={26} />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-bold text-[#111827] whitespace-nowrap">
                  <Smartphone className="h-3.5 w-3.5 text-[#5B6472]" />
                  <span>اپ اندروید</span>
                </div>
                <div className="text-[11px] text-[#5B6472]">
                  Kotlin · NDK AAudio · حدود ۱۲MB رم
                </div>
              </div>
            </div>
            <span className="text-[11px] font-medium text-[#5B6472] whitespace-nowrap shrink-0">
              {androidReady ? (isConnected ? 'متصل' : 'منتظر ویندوز') : 'آفلاین'}
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-6 p-5">
            <div className="space-y-4">
              {/* Audio Output Routing (Speaker / Wired / AirPods) */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#111827]">
                  مسیر خروجی صدا روی گوشی
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['speaker', Speaker, 'بلندگو'],
                      ['wired', Headphones, 'هندزفری'],
                      ['airpods', Bluetooth, 'ایرپاد'],
                    ] as const
                  ).map(([id, Icon, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleRouteSelect(id)}
                      className={`flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                        route === id
                          ? 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                          : 'border-[#E3E6EB] bg-white text-[#4B5563] hover:bg-[#F8F9FA]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="whitespace-nowrap">{label}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#5B6472]">
                  {ROUTE_META[route].detail} · {ROUTE_META[route].codec}
                </p>
              </div>

              {/* Volume, Mute & Stereo Balance */}
              <div className="space-y-3 border-t border-[#F0F2F5] pt-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#111827]">بلندی صدا</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[#5B6472] tabular-nums">
                        {muted ? '۰٪' : `${volume}%`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMuted((m) => !m)}
                        aria-label={muted ? 'لغو بی‌صدا' : 'بی‌صدا'}
                        className="rounded p-1 text-[#5B6472] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
                      >
                        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      setMuted(false);
                      setVolume(Number(e.target.value));
                    }}
                    className="sb-slider w-full"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#111827]">بالانس استریو (چپ / راست)</span>
                    <span className="font-mono text-[11px] text-[#5B6472] tabular-nums">
                      {pan === 0 ? 'مرکز' : pan < 0 ? `چپ ${Math.round(-pan * 100)}%` : `راست ${Math.round(pan * 100)}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={Math.round(pan * 100)}
                    onChange={(e) => setPan(Number(e.target.value) / 100)}
                    className="sb-slider w-full"
                  />
                </div>
              </div>

              {/* Clean Live Output Level Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#5B6472]">
                  <span>{androidStatusText}</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(meterLevel * 100)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEF2]">
                  <div
                    className="h-full rounded-full bg-[#DC2626] transition-[width] duration-75"
                    style={{ width: `${Math.min(100, Math.round(meterLevel * 100))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Android Primary Connect Action */}
            <button
              type="button"
              onClick={() => setAndroidReady((prev) => !prev)}
              className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                androidReady
                  ? 'border border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                  : 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
              }`}
            >
              <span>{androidReady ? 'قطع اتصال گوشی' : 'اتصال'}</span>
            </button>
          </div>
        </article>
      </section>

      {/* Low-Latency Tuning Strip */}
      <section className="rounded-xl border border-[#E3E6EB] bg-white p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-[#111827]">تنظیمات دقیق تأخیر و بافر</h2>
            <p className="text-xs text-[#5B6472]">
              مقادیر بر اساس فرمول واقعی نمونه صوتی، بافر حلقوی SPSC و مسیر خروجی محاسبه می‌شوند.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#5B6472]">نرخ نمونه‌برداری:</span>
              <div className="flex rounded-lg bg-[#F1F3F5] p-0.5">
                {([44100, 48000] as const).map((sr) => (
                  <button
                    key={sr}
                    type="button"
                    onClick={() => setSampleRate(sr)}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors tabular-nums cursor-pointer ${
                      sampleRate === sr ? 'bg-white text-[#111827] shadow-sm' : 'text-[#5B6472]'
                    }`}
                  >
                    {sr / 1000 === 48 ? '48 kHz' : '44.1 kHz'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[#5B6472]">اندازه فریم:</span>
              <div className="flex rounded-lg bg-[#F1F3F5] p-0.5">
                {([64, 128, 256, 512] as const).map((fs) => (
                  <button
                    key={fs}
                    type="button"
                    onClick={() => setFrameSize(fs)}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors tabular-nums cursor-pointer ${
                      frameSize === fs ? 'bg-white text-[#111827] shadow-sm' : 'text-[#5B6472]'
                    }`}
                  >
                    {fs}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenCode}
              className="text-xs font-semibold text-[#DC2626] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              مشاهده کد واقعی C++ و Kotlin
            </button>
          </div>
        </div>

        {/* Clean 4-column breakdown below */}
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#E3E6EB] pt-4 sm:grid-cols-4">
          <div>
            <div className="text-[11px] text-[#5B6472]">کپچر WASAPI</div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#111827] tabular-nums">
              {latency.captureMs.toFixed(1)} ms
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#5B6472]">فریم‌سازی ({frameSize} نمونه)</div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#111827] tabular-nums">
              {latency.packetMs.toFixed(1)} ms
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#5B6472]">
              انتقال ({transport === 'usb' ? 'USB' : `Wi-Fi ${wifiBand}`}) + بافر
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#111827] tabular-nums">
              {(latency.linkMs + latency.ringBufferMs).toFixed(1)} ms
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#5B6472]">خروجی ({ROUTE_META[route].label})</div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#111827] tabular-nums">
              {latency.routeMs.toFixed(1)} ms
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
