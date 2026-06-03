const express = require("express");
const app = express();
const { initClient, getQRString, getQRImage, getStatus } = require("./whatsapp");
const otpRoutes = require("./otpRoutes");

app.use(express.json());

// ─── API Routes ────────────────────────────────────────────────────
app.use("/api", otpRoutes);

// ─── GET /status ───────────────────────────────────────────────────
app.get("/status", (req, res) => {
  const s = getStatus();
  res.json({
    bot: s.connected ? "connected" : "disconnected",
    qr: s.hasQR ? "scan QR at /qr" : s.connected ? "-" : "waiting...",
  });
});

// ─── GET /qr — صفحة HTML فيها صورة QR تتجدد تلقائياً ─────────────
app.get("/qr", (req, res) => {
  const status = getStatus();

  if (status.connected) {
    return res.send(`<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WhatsApp Bot — متصل</title>
  <style>
    body { font-family: Arial, sans-serif; display: flex; align-items: center; justify-content: center;
           min-height: 100vh; margin: 0; background: #f0fdf4; }
    .box { text-align: center; padding: 40px; background: white; border-radius: 16px;
           box-shadow: 0 4px 24px rgba(0,0,0,.1); }
    .icon { font-size: 64px; }
    h1 { color: #16a34a; margin: 16px 0 8px; }
    p { color: #555; }
  </style>
</head>
<body>
  <div class="box">
    <div class="icon">✅</div>
    <h1>واتساب متصل!</h1>
    <p>البوت يعمل بشكل طبيعي</p>
  </div>
</body>
</html>`);
  }

  const qrImage = getQRImage();

  if (!qrImage) {
    // لا يوجد QR بعد — الصفحة تعيد تحميل نفسها كل 3 ثواني
    return res.send(`<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="3">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WhatsApp Bot — انتظر</title>
  <style>
    body { font-family: Arial, sans-serif; display: flex; align-items: center; justify-content: center;
           min-height: 100vh; margin: 0; background: #fffbeb; }
    .box { text-align: center; padding: 40px; background: white; border-radius: 16px;
           box-shadow: 0 4px 24px rgba(0,0,0,.1); }
    .spinner { width: 50px; height: 50px; border: 5px solid #e5e7eb; border-top-color: #f59e0b;
               border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 20px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    h1 { color: #d97706; margin: 0 0 8px; }
    p { color: #777; font-size: 14px; }
  </style>
</head>
<body>
  <div class="box">
    <div class="spinner"></div>
    <h1>جاري تجهيز QR...</h1>
    <p>الصفحة ستتحدث تلقائياً</p>
  </div>
</body>
</html>`);
  }

  // يوجد QR — اعرضه + تحديث تلقائي كل 30 ثانية (QR يتغير كل دقيقة)
  res.send(`<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WhatsApp Bot — امسح QR</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, sans-serif; display: flex; align-items: center; justify-content: center;
           min-height: 100vh; margin: 0; background: #eff6ff; }
    .box { text-align: center; padding: 32px; background: white; border-radius: 16px;
           box-shadow: 0 4px 24px rgba(0,0,0,.12); max-width: 420px; width: 95%; }
    h1 { color: #1d4ed8; margin: 0 0 6px; font-size: 22px; }
    .sub { color: #666; font-size: 14px; margin-bottom: 20px; }
    img { width: 280px; height: 280px; border: 2px solid #e5e7eb; border-radius: 8px; }
    .steps { text-align: right; margin-top: 20px; background: #f8faff; border-radius: 8px; padding: 16px; }
    .steps p { margin: 6px 0; color: #444; font-size: 14px; }
    .steps strong { color: #1d4ed8; }
    #timer { color: #9ca3af; font-size: 13px; margin-top: 12px; }
  </style>
  <script>
    let seconds = 30;
    function tick() {
      document.getElementById('timer').textContent = 'يتجدد خلال ' + seconds + ' ثانية...';
      if (--seconds < 0) location.reload();
      else setTimeout(tick, 1000);
    }
    window.onload = tick;
  </script>
</head>
<body>
  <div class="box">
    <h1>📱 امسح QR لتفعيل البوت</h1>
    <p class="sub">افتح واتساب ← الأجهزة المرتبطة ← ربط جهاز</p>
    <img src="${qrImage}" alt="QR Code" />
    <div class="steps">
      <p>1️⃣  <strong>افتح واتساب</strong> على جوالك</p>
      <p>2️⃣  اضغط <strong>⋮ (القائمة)</strong> ← <strong>الأجهزة المرتبطة</strong></p>
      <p>3️⃣  اضغط <strong>ربط جهاز</strong></p>
      <p>4️⃣  <strong>وجّه الكاميرا</strong> نحو الكود أعلاه</p>
    </div>
    <p id="timer"></p>
  </div>
</body>
</html>`);
});

// ─── GET /qr-image — QR كـ base64 JSON (للاستخدام البرمجي) ────────
app.get("/qr-image", (req, res) => {
  const img = getQRImage();
  if (!img) return res.status(404).json({ error: "No QR available yet" });
  res.json({ image: img });
});

// ─── تشغيل السيرفر ────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;

initClient().catch(console.error);

app.listen(PORT, () => {
  console.log(`\n${"=".repeat(55)}`);
  console.log(`  🤖 WhatsApp Bot — يعمل على المنفذ ${PORT}`);
  console.log(`${"=".repeat(55)}`);
  console.log(`  Endpoints:`);
  console.log(`    POST /api/send-otp      — OTP تسجيل الدخول`);
  console.log(`    POST /api/reset-otp     — OTP نسيت كلمة السر`);
  console.log(`    POST /api/send-invoice  — فاتورة (فيزا فقط)`);
  console.log(`    POST /api/verify-otp    — التحقق من الكود`);
  console.log(`    GET  /status            — حالة البوت`);
  console.log(`    GET  /qr                — صفحة مسح QR`);
  console.log(`${"=".repeat(55)}`);
  console.log(`\n  ➡️  افتح المتصفح على: http://localhost:${PORT}/qr\n`);
});
