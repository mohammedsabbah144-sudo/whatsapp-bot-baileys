const express = require("express");
const router = express.Router();
const { setOTP, verifyOTP } = require("./otpStore");
const { sendMessage } = require("./whatsapp");

// ─── تطبيع رقم الجوال ────────────────────────────────────────────
function normalizePhone(raw) {
  const digits = raw.replace(/\D/g, "");
  // أرقام فلسطين 059xxx أو 056xxx
  if (digits.length === 10 && (digits.startsWith("059") || digits.startsWith("056"))) {
    return "970" + digits.slice(1);
  }
  if (digits.length === 9 && (digits.startsWith("59") || digits.startsWith("56"))) {
    return "970" + digits;
  }
  // رقم دولي مع + → نشيل الـ +
  if (raw.startsWith("+")) return digits;
  return digits;
}

// ─── POST /api/send-otp — تسجيل الدخول ───────────────────────────
router.post("/send-otp", async (req, res) => {
  const rawPhone = (req.body.phone || "").trim().replace(/\s/g, "");
  if (!rawPhone) return res.status(400).json({ success: false, error: "Phone required" });

  const phone = normalizePhone(rawPhone);
  const code = setOTP(phone);

  const msg =
    `🔐 *Uptown Restaurants* — رمز التحقق\n\n` +
    `مرحباً بك في مطاعم أبتاون!\n\n` +
    `رمز التحقق الخاص بك هو:\n\n` +
    `*${code}*\n\n` +
    `هذا الرمز صالح لمدة 5 دقائق فقط.\n\n` +
    `شكراً لاختيارك أبتاون! 🍔🔥`;

  try {
    await sendMessage(phone, msg);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/reset-otp — نسيت كلمة السر ───────────────────────
router.post("/reset-otp", async (req, res) => {
  const rawPhone = (req.body.phone || "").trim().replace(/\s/g, "");
  if (!rawPhone) return res.status(400).json({ success: false, error: "Phone required" });

  const phone = normalizePhone(rawPhone);
  const code = setOTP(phone);

  const msg =
    `🔐 *Uptown Restaurants* — إعادة تعيين كلمة السر\n\n` +
    `لقد طلبت إعادة تعيين كلمة السر لحسابك في أبتاون.\n\n` +
    `رمز التحقق الخاص بك هو:\n\n` +
    `*${code}*\n\n` +
    `هذا الرمز صالح لمدة 5 دقائق فقط.\n\n` +
    `إذا لم تكن قد طلبت ذلك، يرجى تجاهل هذه الرسالة.\n\n` +
    `شكراً! 🍔🔥`;

  try {
    await sendMessage(phone, msg);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/send-invoice — فاتورة (فيزا فقط) ──────────────────
router.post("/send-invoice", async (req, res) => {
  const { phone, orderId, total, items, paymentMethod } = req.body;
  if (!phone) return res.status(400).json({ success: false, error: "Phone required" });

  if (paymentMethod !== "Card" && paymentMethod !== "Visa") {
    return res.json({ success: false, skipped: true, reason: "Not a Visa payment" });
  }

  const normalized = normalizePhone(String(phone).trim().replace(/\s/g, ""));
  const itemsList = (items || [])
    .map(i => `• ${i.quantity}x ${i.nameAr || i.name} — ${i.price || 0} ₪`)
    .join("\n");

  const msg =
    `🧾 *Uptown Restaurants* — فاتورة الدفع\n\n` +
    `شكراً لطلبك من مطاعم أبتاون!\n\n` +
    `📋 *رقم الطلب:* #${orderId}\n` +
    `💳 *طريقة الدفع:* فيزا — تم بنجاح ✅\n` +
    `💰 *الإجمالي:* ${total || 0} ₪\n\n` +
    `*المنتجات:*\n${itemsList || "(قائمة المنتجات)"}\n\n` +
    `سيتم تجهيز طلبك فوراً. شكراً لاختيارك أبتاون! 🍔🔥`;

  try {
    await sendMessage(normalized, msg);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/verify-otp — التحقق من الكود (اختياري) ────────────
router.post("/verify-otp", (req, res) => {
  const { phone, code } = req.body;
  if (!phone || !code) return res.status(400).json({ success: false, error: "phone and code required" });
  const normalized = normalizePhone(String(phone).trim());
  const valid = verifyOTP(normalized, String(code).trim());
  res.json({ success: valid });
});

module.exports = router;
