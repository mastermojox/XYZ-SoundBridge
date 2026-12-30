import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CommandBlockProps {
  title: string;
  command: string;
}

const CommandBlock: React.FC<CommandBlockProps> = ({ title, command }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-[#111827]">{title}</div>
      <div className="flex items-center justify-between gap-3 rounded-lg border border-[#1E293B] bg-[#0F172A] px-3.5 py-2.5">
        <code dir="ltr" className="overflow-x-auto text-left font-mono text-xs text-[#E2E8F0]">
          {command}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="کپی دستور"
          className="shrink-0 rounded p-1.5 text-[#94A3B8] hover:bg-white/10 hover:text-white cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
};

export const SetupGuideView: React.FC = () => {
  return (
    <div className="space-y-8">
      <section className="max-w-3xl space-y-2 border-b border-[#E3E6EB] pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
          راهنمای راه‌اندازی، اتصال و بیلد نهایی
        </h1>
        <p className="text-sm leading-7 text-[#5B6472] sm:text-[15px]">
          پس از دانلود فایل ZIP پروژه از بخش سورس‌کد، می‌توانید یا به‌صورت ابری و خودکار با{' '}
          <strong className="font-semibold text-[#111827]">GitHub Actions</strong> هر دو فایل{' '}
          <code className="font-mono text-xs text-[#111827]">.exe</code> و{' '}
          <code className="font-mono text-xs text-[#111827]">.apk</code> را بسازید یا دستی روی
          سیستم خودتان کامپایل کنید.
        </p>
      </section>

      <section className="rounded-xl border border-[#DC2626]/25 bg-[#FEF2F2] p-6 space-y-3">
        <h2 className="text-base font-bold text-[#991B1B]">
          سریع‌ترین راه ساخت EXE و APK (بدون نصب Visual Studio یا Android Studio)
        </h2>
        <p className="text-xs leading-6 text-[#7F1D1D]">
          فایل آماده <code className="font-mono text-[11px]">.github/workflows/build.yml</code>{' '}
          داخل فایل ZIP پروژه قرار داده شده است:
        </p>
        <ol className="list-inside list-decimal space-y-1.5 text-xs leading-6 text-[#7F1D1D]">
          <li>روی دکمه «دانلود سورس» بزنید و فایل ZIP را استخراج کنید.</li>
          <li>فایل‌ها را روی یک ریپازیتوری جدید در GitHub آپلود (Push) کنید.</li>
          <li>وارد تب <strong>Actions</strong> شوید و پس از اتمام ساخت، دو فایل آماده نصب <strong>XYZSoundBridge.exe</strong> و <strong>app-debug.apk</strong> را مستقیم دانلود کنید.</li>
        </ol>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* USB Setup */}
        <article className="space-y-4 rounded-xl border border-[#E3E6EB] bg-white p-6">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#111827]">
              ۱. اتصال با کابل USB (کمترین تأخیر)
            </h2>
            <p className="text-xs leading-6 text-[#5B6472]">
              برای بازی، تدوین ویدیو و فیلم‌دیدن بدون هیچ نویز یا نوسان شبکه، کابل USB بهترین گزینه
              است و تأخیر را به حدود ۶ تا ۹ میلی‌ثانیه می‌رساند.
            </p>
          </div>
          <ol className="list-inside list-decimal space-y-2 text-xs leading-6 text-[#374151]">
            <li>گزینه USB Debugging را در تنظیمات توسعه‌دهنده گوشی فعال کنید.</li>
            <li>گوشی را با کابل به کامپیوتر وصل کنید و پیام اعتماد را تایید نمایید.</li>
            <li>دستور زیر را یک‌بار در PowerShell اجرا کنید تا پورت صوتی مستقیم تونل شود.</li>
            <li>تیک USB را در برنامه ویندوز بزنید و در هر دو دستگاه دکمه «اتصال» را فشار دهید.</li>
          </ol>
          <CommandBlock
            title="دستور فوروارد پورت USB"
            command="adb reverse tcp:48120 tcp:48120"
          />
        </article>

        {/* Wi-Fi Setup */}
        <article className="space-y-4 rounded-xl border border-[#E3E6EB] bg-white p-6">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#111827]">
              ۲. اتصال بی‌سیم از طریق شبکه Wi-Fi
            </h2>
            <p className="text-xs leading-6 text-[#5B6472]">
              گوشی و کامپیوتر باید به یک مودم متصل باشند. استفاده از باند 5GHz تأخیر را زیر ۱۰ تا ۱۵
              میلی‌ثانیه نگه می‌دارد و پایداری بسته‌های UDP را بالا می‌برد.
            </p>
          </div>
          <ol className="list-inside list-decimal space-y-2 text-xs leading-6 text-[#374151]">
            <li>پورت 48120/UDP را با دستور زیر در فایروال ویندوز باز کنید.</li>
            <li>آدرس IP گوشی (مانند 192.168.1.42) را در کادر برنامه ویندوز وارد کنید.</li>
            <li>دکمه «اتصال» را روی ویندوز بزنید و سپس روی گوشی هم دکمه «اتصال» را لمس کنید.</li>
            <li>اگر گوشی روی شبکه 2.4GHz بود، در تنظیمات وای‌فای گوشی قابلیت صرفه‌جویی باتری را خاموش بگذارید.</li>
          </ol>
          <CommandBlock
            title="باز کردن پورت در فایروال ویندوز (Administrator)"
            command='netsh advfirewall firewall add rule name="XYZ SoundBridge" dir=in action=allow protocol=UDP localport=48120'
          />
        </article>

        {/* Build Windows */}
        <article className="space-y-4 rounded-xl border border-[#E3E6EB] bg-white p-6">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#111827]">۳. ساخت فایل اجرایی ویندوز</h2>
            <p className="text-xs leading-6 text-[#5B6472]">
              خروجی به‌صورت تک‌فایل استاتیک (حوالی ۱۸۰ کیلوبایت) بدون نیاز به نصب هیچ‌گونه Runtime
              اضافه تولید می‌شود.
            </p>
          </div>
          <CommandBlock
            title="پیکربندی و بیلد Release با CMake / MSVC"
            command="cd windows && cmake -B build -DCMAKE_BUILD_TYPE=Release && cmake --build build --config Release"
          />
        </article>

        {/* Build Android */}
        <article className="space-y-4 rounded-xl border border-[#E3E6EB] bg-white p-6">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#111827]">۴. ساخت APK کم‌حجم اندروید</h2>
            <p className="text-xs leading-6 text-[#5B6472]">
              پوشه android را در Android Studio (همراه با NDK نسخه ۲۵ یا بالاتر) باز کنید یا از
              خط فرمان خروجی بگیرید.
            </p>
          </div>
          <CommandBlock
            title="بیلد Release با کوچک‌سازی خودکار"
            command="cd android && ./gradlew assembleRelease"
          />
        </article>
      </div>

      {/* AirPods & Wired Headphones Tips */}
      <section className="rounded-xl border border-[#E3E6EB] bg-white p-6 space-y-3">
        <h2 className="text-base font-bold text-[#111827]">
          نکات مهم برای ایرپاد و هندزفری سیمی
        </h2>
        <div className="grid grid-cols-1 gap-4 text-xs leading-6 text-[#4B5563] md:grid-cols-3">
          <div>
            <div className="font-semibold text-[#111827]">هندزفری سیمی (۳.۵mm و USB-C)</div>
            <p className="mt-1">
              هیچ کدک بی‌سیمی در مسیر وجود ندارد؛ اندازه فریم را روی ۶۴ یا ۱۲۸ نمونه بگذارید تا
              نزدیک‌ترین حالت به صدای مستقیم کارت صدا را تجربه کنید.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#111827]">ایرپاد و هدفون بلوتوث</div>
            <p className="mt-1">
              اپ به‌طور خودکار حالت رسانه (A2DP / LE Audio) را فعال نگه می‌دارد تا کیفیت استریو
              کامل بماند. حدود ۳۰ تا ۶۰ میلی‌ثانیه تأخیر ذاتی مربوط به پروتکل خود بلوتوث است.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#111827]">تعویض خودکار هنگام وصل شدن</div>
            <p className="mt-1">
              با اتصال یا جدا کردن ایرپاد یا هندزفری، کلاس{' '}
              <code className="font-mono text-[11px] text-[#111827]">AudioRouteManager</code> مسیر
              جدید را بدون قطع شدن ارتباط با ویندوز تشخیص داده و بافر را بازتنظیم می‌کند.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
