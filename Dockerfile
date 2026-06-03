FROM node:20-alpine

# تثبيت الأدوات الأساسية
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    git

WORKDIR /app

# نسخ ملفات المشروع
COPY package.json ./
RUN npm install --production

COPY . .

# إنشاء مجلد الجلسة
RUN mkdir -p auth_info_baileys

EXPOSE 4000

CMD ["node", "server.js"]
