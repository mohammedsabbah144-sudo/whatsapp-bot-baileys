const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} = require("@whiskeysockets/baileys");
const pino = require("pino");
const QRCode = require("qrcode");
const fs = require("fs");
const path = require("path");

// ─── الحالة الداخلية ───────────────────────────────────────────────
let sock = null;
let isReady = false;
let currentQRString = null;    // نص QR الخام
let currentQRImage = null;     // QR كـ base64 PNG (للصفحة)
let reconnectTimer = null;

const AUTH_FOLDER = path.join(__dirname, "auth_info_baileys");

// ─── تحويل QR نص → صورة base64 ────────────────────────────────────
async function generateQRImage(qrString) {
  try {
    const dataUrl = await QRCode.toDataURL(qrString, { width: 400, margin: 2 });
    return dataUrl; // "data:image/png;base64,..."
  } catch {
    return null;
  }
}

// ─── إنشاء الاتصال ─────────────────────────────────────────────────
async function initClient() {
  if (!fs.existsSync(AUTH_FOLDER)) fs.mkdirSync(AUTH_FOLDER, { recursive: true });

  const { state, saveCreds } = await useMultiFileAuthState(AUTH_FOLDER);
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: "silent" }), // لا نريد logs فوضوية
    printQRInTerminal: false,           // نتحكم نحن بعرض QR
    browser: ["Uptown Bot", "Chrome", "1.0"],
  });

  // ─── QR ───────────────────────────────────────────────────────────
  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      currentQRString = qr;
      currentQRImage = await generateQRImage(qr);
      isReady = false;
      console.log("\n📱 QR جاهز! افتح المتصفح على: http://localhost:" + (process.env.PORT || 4000) + "/qr\n");
    }

    if (connection === "open") {
      isReady = true;
      currentQRString = null;
      currentQRImage = null;
      console.log("✅ واتساب متصل بنجاح!");
    }

    if (connection === "close") {
      isReady = false;
      const code = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;

      if (shouldReconnect) {
        console.log(`⚠️  الاتصال انقطع (${code}). إعادة الاتصال خلال 5 ثواني...`);
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(initClient, 5000);
      } else {
        console.log("🚪 تم تسجيل الخروج. احذف مجلد auth_info_baileys وأعد تشغيل البوت.");
        // امسح الجلسة حتى يظهر QR جديد
        fs.rmSync(AUTH_FOLDER, { recursive: true, force: true });
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(initClient, 3000);
      }
    }
  });

  // ─── حفظ الجلسة تلقائياً ─────────────────────────────────────────
  sock.ev.on("creds.update", saveCreds);
}

// ─── إرسال رسالة ──────────────────────────────────────────────────
async function sendMessage(phone, text) {
  if (!sock || !isReady) throw new Error("واتساب غير متصل. امسح QR أولاً.");

  // تأكد من الصيغة الصحيحة: 970591234567@s.whatsapp.net
  const digits = String(phone).replace(/\D/g, "");
  const jid = digits.includes("@") ? digits : digits + "@s.whatsapp.net";

  await sock.sendMessage(jid, { text });
}

// ─── بيانات للـ API ────────────────────────────────────────────────
function getQRString() { return currentQRString; }
function getQRImage()  { return currentQRImage; }
function getStatus()   { return { connected: isReady, hasQR: !!currentQRString }; }

module.exports = { initClient, sendMessage, getQRString, getQRImage, getStatus };
