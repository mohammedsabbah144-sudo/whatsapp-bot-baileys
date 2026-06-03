# 🤖 WhatsApp Bot — Uptown Restaurants

بوت واتساب لإرسال OTP والفواتير، مبني بـ **Baileys** (بدون Chromium).

---

## 📁 البنية

```
whatsapp-bot/
├── server.js          ← السيرفر الرئيسي
├── whatsapp.js        ← اتصال واتساب (Baileys)
├── otpRoutes.js       ← الـ APIs
├── otpStore.js        ← تخزين OTP
├── Dockerfile         ← للرفع على Koyeb
├── package.json
└── auth_info_baileys/ ← الجلسة (تتولد تلقائياً)
```

---

## 🚀 الرفع على Koyeb (مجاناً)

### الخطوة 1 — ارفع الكود على GitHub
```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/username/whatsapp-bot.git
git push -u origin main
```

### الخطوة 2 — اعمل حساب Koyeb
- اذهب لـ [koyeb.com](https://koyeb.com)
- سجّل بإيميل — **بدون بطاقة**

### الخطوة 3 — أنشئ Service جديد
1. اضغط **Create Service**
2. اختر **GitHub** → اختر الـ repository
3. Koyeb يكتشف الـ Dockerfile تلقائياً
4. اضغط **Deploy**

### الخطوة 4 — امسح QR لأول مرة
- بعد الـ Deploy، افتح:
  ```
  https://اسم-بوتك.koyeb.app/qr
  ```
- ستظهر صفحة فيها QR — امسحه من واتساب
- **مرة واحدة فقط!** الجلسة تتحفظ ولا تحتاج مسح مرة ثانية

---

## 🔌 الـ APIs

### POST /api/send-otp
```json
{ "phone": "0591234567" }
```

### POST /api/reset-otp
```json
{ "phone": "0591234567" }
```

### POST /api/send-invoice
```json
{
  "phone": "0591234567",
  "orderId": "1234",
  "total": 85,
  "paymentMethod": "Visa",
  "items": [
    { "quantity": 2, "nameAr": "برغر أبتاون", "price": 35 }
  ]
}
```

### POST /api/verify-otp
```json
{ "phone": "0591234567", "code": "123456" }
```

### GET /status
```json
{ "bot": "connected", "qr": "-" }
```

### GET /qr
صفحة HTML لمسح QR (تفتح في المتصفح)

---

## 💡 ملاحظات

- **مشكلة الجلسة على Koyeb**: إذا أعدت الـ Deploy، ممكن تحتاج مسح QR مرة ثانية لأن الملفات المؤقتة تُمسح.  
  الحل الدائم: استخدم **Koyeb Persistent Storage** أو احفظ الجلسة على قاعدة بيانات.
- أرقام الجوال المدعومة: فلسطين (059/056) والدولي (+XXX)
