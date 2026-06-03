const store = new Map();
const FIVE_MIN = 5 * 60 * 1000;

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function setOTP(phone) {
  const code = generateOTP();
  const expiresAt = Date.now() + FIVE_MIN;
  store.set(phone, { code, expiresAt });
  setTimeout(() => {
    if (store.get(phone)?.code === code) store.delete(phone);
  }, FIVE_MIN);
  return code;
}

function verifyOTP(phone, code) {
  const entry = store.get(phone);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) { store.delete(phone); return false; }
  if (entry.code !== code) return false;
  store.delete(phone);
  return true;
}

function getOTP(phone) {
  const entry = store.get(phone);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { store.delete(phone); return null; }
  return entry.code;
}

module.exports = { setOTP, verifyOTP, getOTP };
