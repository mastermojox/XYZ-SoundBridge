import React from 'react';

const PACKET_FIELDS = [
  { offset: '0 – 1', bytes: '2 B', field: 'magic', desc: 'شناسه ثابت بسته (0x5342 معادل حروف "SB") برای رد آنی بسته‌های نامرتبط' },
  { offset: '2', bytes: '1 B', field: 'version', desc: 'نسخه پروتکل (مقدار ۱) برای سازگاری رو‌به‌جلو' },
  { offset: '3', bytes: '1 B', field: 'type', desc: 'نوع بسته: صدای خام PCM16، درخواست اتصال، تایید اتصال، قطع یا Heartbeat' },
  { offset: '4 – 5', bytes: '2 B', field: 'seq', desc: 'شمارنده ترتیبی بسته جهت تشخیص گم‌شدن یا جابه‌جایی در شبکه Wi-Fi' },
  { offset: '6 – 7', bytes: '2 B', field: 'frames', desc: 'تعداد فریم‌های استریو در این بسته (مثلاً ۱۲۸ یا ۲۵۶ فریم)' },
  { offset: '8 – N', bytes: '512 – 1024 B', field: 'payload', desc: 'داده خام 48kHz Stereo S16LE بدون فشرده‌سازی و بدون تاخیر انکدر' },
];

const COMPARISON_ROWS = [
  {
    metric: 'حجم فایل اجرایی ویندوز',
    sb: '~۱۸۰ KB (C++20 / Win32)',
    typical: '۸۰ تا ۱۷۰ MB (Electron / Qt)',
  },
  {
    metric: 'مصرف رم در ویندوز',
    sb: '~۴ MB',
    typical: '۱۵۰ تا ۴۰۰ MB',
  },
  {
    metric: 'حجم نصب اندروید (APK)',
    sb: '~۱.۲ MB (Kotlin + NDK)',
    typical: '۲۰ تا ۵۰ MB (فریم‌ورک‌های سنگین)',
  },
  {
    metric: 'مصرف رم در اندروید',
    sb: '~۱۲ MB',
    typical: '۸۰ تا ۱۸۰ MB',
  },
  {
    metric: 'سربار هدر هر بسته صدا',
    sb: '۸ بایت باینری خام',
    typical: '۱۲۰ تا ۶۰۰ بایت (HTTP / WebRTC / JSON)',
  },
  {
    metric: 'قفل‌شدن ترد صوتی (Mutex)',
    sb: 'صفر (Lock-Free SPSC)',
    typical: 'معمولاً با Mutex و GC Pause',
  },
  {
    metric: 'تأخیر کابل USB تا هندزفری',
    sb: '~۶ تا ۹ ms',
    typical: '۴۰ تا ۱۲۰ ms',
  },
];

export const ArchitectureView: React.FC = () => {
  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="max-w-3xl space-y-2 border-b border-[#E3E6EB] pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
          معماری فوق‌سبک با کمترین تأخیر ممکن
        </h1>
        <p className="text-sm leading-7 text-[#5B6472] sm:text-[15px]">
          برای رسیدن به حداکثر سبکی و حداقل تأخیر، هیچ فریم‌ورک سنگینی مثل Electron، Qt یا Jetpack
          Compose استفاده نشده است. هر دو سمت مستقیماً روی APIهای سطح‌سیستم (WASAPI در ویندوز و
          AAudio NDK در اندروید) و یک بافر حلقوی بدون قفل اجرا می‌شوند.
        </p>
      </section>

      {/* Signal Pipeline Diagram */}
      <section className="rounded-xl border border-[#E3E6EB] bg-white p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-[#111827]">مسیر جریان صدا از ویندوز تا گوشی</h2>
          <span className="text-xs text-[#5B6472]">Zero-Copy · ۴۸kHz · ۱۶ بیت استریو</span>
        </div>

        <div className="overflow-x-auto pb-2">
          <svg
            viewBox="0 0 980 210"
            className="w-full min-w-[760px]"
            role="img"
            aria-label="نمودار معماری جریان صدا از WASAPI ویندوز تا AAudio اندروید"
          >
            {/* Connectors (RTL flow right-to-left) */}
            <path d="M790 95 L745 95" stroke="#DC2626" strokeWidth="2.5" markerEnd="url(#arrowRed)" />
            <path d="M565 95 L520 95" stroke="#DC2626" strokeWidth="2.5" markerEnd="url(#arrowRed)" />
            <path d="M350 95 L305 95" stroke="#DC2626" strokeWidth="2.5" markerEnd="url(#arrowRed)" />
            <path d="M165 70 L118 46" stroke="#4B5563" strokeWidth="1.5" />
            <path d="M165 95 L118 95" stroke="#4B5563" strokeWidth="1.5" />
            <path d="M165 120 L118 144" stroke="#4B5563" strokeWidth="1.5" />

            <defs>
              <marker
                id="arrowRed"
                markerWidth="8"
                markerHeight="8"
                refX="1"
                refY="4"
                orient="auto"
              >
                <path d="M8,0 L0,4 L8,8 Z" fill="#DC2626" />
              </marker>
            </defs>

            {/* Stage 1: Windows Capture */}
            <rect x="790" y="38" width="170" height="114" rx="10" fill="#F8F9FA" stroke="#D1D5DB" />
            <text x="875" y="72" textAnchor="middle" fontSize="13" fontWeight="700" fill="#111827">
              ۱. کپچر ویندوز
            </text>
            <text x="875" y="96" textAnchor="middle" fontSize="11" fill="#5B6472">
              WASAPI Loopback
            </text>
            <text x="875" y="116" textAnchor="middle" fontSize="10.5" fill="#5B6472">
              MMCSS Pro Audio
            </text>
            <text x="875" y="135" textAnchor="middle" fontSize="10" fill="#DC2626" fontWeight="600">
              رویدادمحور · صفر درصد بیکاری CPU
            </text>

            {/* Stage 2: Transport */}
            <rect x="565" y="38" width="180" height="114" rx="10" fill="#FEF2F2" stroke="#DC2626" />
            <text x="655" y="72" textAnchor="middle" fontSize="13" fontWeight="700" fill="#991B1B">
              ۲. لایه انتقال مستقیم
            </text>
            <text x="655" y="96" textAnchor="middle" fontSize="11" fill="#7F1D1D">
              USB: adb reverse TCP_NODELAY
            </text>
            <text x="655" y="116" textAnchor="middle" fontSize="11" fill="#7F1D1D">
              Wi-Fi: UDP + QoS DSCP EF
            </text>
            <text x="655" y="135" textAnchor="middle" fontSize="10" fill="#991B1B" fontWeight="600">
              هدر ۸ بایتی · بدون تکه شدن MTU
            </text>

            {/* Stage 3: Ring Buffer */}
            <rect x="350" y="38" width="170" height="114" rx="10" fill="#F8F9FA" stroke="#D1D5DB" />
            <text x="435" y="72" textAnchor="middle" fontSize="13" fontWeight="700" fill="#111827">
              ۳. بافر حلقوی SPSC
            </text>
            <text x="435" y="96" textAnchor="middle" fontSize="11" fill="#5B6472">
              Lock-Free Atomic C++17
            </text>
            <text x="435" y="116" textAnchor="middle" fontSize="10.5" fill="#5B6472">
              تراز کش ۶۴ بایتی (alignas)
            </text>
            <text x="435" y="135" textAnchor="middle" fontSize="10" fill="#5B6472">
              حذف خودکار فریم کهنه (ضد دریفت)
            </text>

            {/* Stage 4: AAudio Engine */}
            <rect x="165" y="38" width="140" height="114" rx="10" fill="#F8F9FA" stroke="#D1D5DB" />
            <text x="235" y="72" textAnchor="middle" fontSize="13" fontWeight="700" fill="#111827">
              ۴. موتور AAudio
            </text>
            <text x="235" y="96" textAnchor="middle" fontSize="11" fill="#5B6472">
              LOW_LATENCY
            </text>
            <text x="235" y="116" textAnchor="middle" fontSize="10.5" fill="#5B6472">
              USAGE_MEDIA
            </text>
            <text x="235" y="135" textAnchor="middle" fontSize="10" fill="#5B6472">
              Kotlin → JNI C++
            </text>

            {/* Output targets */}
            <rect x="12" y="26" width="106" height="38" rx="8" fill="#FFFFFF" stroke="#D1D5DB" />
            <text x="65" y="49" textAnchor="middle" fontSize="11" fontWeight="600" fill="#111827">
              بلندگوی گوشی
            </text>
            <rect x="12" y="76" width="106" height="38" rx="8" fill="#FFFFFF" stroke="#D1D5DB" />
            <text x="65" y="99" textAnchor="middle" fontSize="11" fontWeight="600" fill="#111827">
              هندزفری سیمی
            </text>
            <rect x="12" y="126" width="106" height="38" rx="8" fill="#FFFFFF" stroke="#D1D5DB" />
            <text x="65" y="149" textAnchor="middle" fontSize="11" fontWeight="600" fill="#111827">
              ایرپاد / بلوتوث
            </text>

            {/* Bottom note */}
            <text x="490" y="188" textAnchor="middle" fontSize="11" fill="#5B6472">
              دست‌دهی دوطرفه: انتقال صدا تنها پس از فشردن دکمه «اتصال» روی هر دو دستگاه (PKT_CONNECT_REQ + PKT_CONNECT_ACK) آغاز می‌شود.
            </text>
          </svg>
        </div>
      </section>

      {/* Core Optimization Pillars */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-[#E3E6EB] bg-white p-5 space-y-2">
          <h3 className="text-sm font-bold text-[#111827]">۱. بدون انکدر، بدون تأخیر پردازشی</h3>
          <p className="text-xs leading-6 text-[#5B6472]">
            در شبکه محلی یا کابل USB پهنای باند ۱.۵ مگابیت بر ثانیه بسیار ناچیز است؛ بنابراین ارسال
            مستقیم PCM خام باعث می‌شود تأخیر فشرده‌سازی (مثلاً ۱۰ تا ۳۰ میلی‌ثانیه در Opus/AAC)
            کاملاً صفر شود و پردازنده گوشی اصلاً داغ نکند.
          </p>
        </div>

        <div className="rounded-xl border border-[#E3E6EB] bg-white p-5 space-y-2">
          <h3 className="text-sm font-bold text-[#111827]">۲. سازگاری بی‌نقص با ایرپاد</h3>
          <p className="text-xs leading-6 text-[#5B6472]">
            بسیاری از اپ‌های پخش صدا به‌اشتباه حالت تماس را فعال می‌کنند و ایرپاد روی پروفایل
            بی‌کیفیت ۱۶kHz مونو (HFP/SCO) می‌رود. XYZ SoundBridge همیشه{' '}
            <code className="font-mono text-[11px] text-[#111827]">AAUDIO_USAGE_MEDIA</code> و{' '}
            <code className="font-mono text-[11px] text-[#111827]">MODE_NORMAL</code> را قفل
            می‌کند تا کیفیت استریو کامل حفظ شود.
          </p>
        </div>

        <div className="rounded-xl border border-[#E3E6EB] bg-white p-5 space-y-2">
          <h3 className="text-sm font-bold text-[#111827]">۳. حذف دریفت کلاک در استفاده طولانی</h3>
          <p className="text-xs leading-6 text-[#5B6472]">
            کریستال صوتی کامپیوتر و گوشی اختلاف سرعت جزئی دارند. موتور AAudio به‌صورت مداوم پرشدگی
            بافر حلقوی را می‌سنجد و در صورت تجمع بیش‌ازحد فریم‌های قدیمی، بدون ایجاد صدای تق‌تق
            اضافات را حذف می‌کند تا تأخیر بعد از چند ساعت هم افزایش نیابد.
          </p>
        </div>
      </section>

      {/* Packet Structure Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-[#111827]">ساختار بسته باینری ۸ بایتی</h2>
          <span className="text-xs text-[#5B6472] font-mono">protocol/soundbridge_proto.h</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E3E6EB] bg-white">
          <table className="w-full min-w-[600px] text-right text-xs">
            <thead>
              <tr className="border-b border-[#E3E6EB] bg-[#F8F9FA] text-[#5B6472]">
                <th className="px-4 py-3 font-semibold">بایت‌ها</th>
                <th className="px-4 py-3 font-semibold">اندازه</th>
                <th className="px-4 py-3 font-semibold">نام فیلد</th>
                <th className="px-4 py-3 font-semibold">نقش در انتقال</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F2F5]">
              {PACKET_FIELDS.map((row) => (
                <tr key={row.field} className="hover:bg-[#FAFBFC]">
                  <td dir="ltr" className="px-4 py-3 font-mono text-right text-[#5B6472] tabular-nums">
                    {row.offset}
                  </td>
                  <td dir="ltr" className="px-4 py-3 font-mono text-right font-medium text-[#111827] tabular-nums">
                    {row.bytes}
                  </td>
                  <td dir="ltr" className="px-4 py-3 font-mono text-right font-semibold text-[#DC2626]">
                    {row.field}
                  </td>
                  <td className="px-4 py-3 text-[#374151]">{row.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Weight Comparison Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-[#111827]">مقایسه سبکی با معماری‌های رایج</h2>
          <span className="text-xs text-[#5B6472]">اعداد بر اساس بیلد Release</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E3E6EB] bg-white">
          <table className="w-full min-w-[540px] text-right text-xs">
            <thead>
              <tr className="border-b border-[#E3E6EB] bg-[#F8F9FA] text-[#5B6472]">
                <th className="px-4 py-3 font-semibold">شاخص</th>
                <th className="px-4 py-3 font-semibold text-[#DC2626]">XYZ SoundBridge</th>
                <th className="px-4 py-3 font-semibold">اپ‌های معمولی مشابه</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F2F5]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.metric} className="hover:bg-[#FAFBFC]">
                  <td className="px-4 py-3 font-medium text-[#111827]">{row.metric}</td>
                  <td className="px-4 py-3 font-semibold text-[#111827] tabular-nums">{row.sb}</td>
                  <td className="px-4 py-3 text-[#5B6472] tabular-nums">{row.typical}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
