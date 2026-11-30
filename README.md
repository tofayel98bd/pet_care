# পেটস কেয়ার হাসপাতাল (Pets Care Hospital)

বাংলাদেশজুড়ে **২৪/৭ জরুরি প্রাণী উদ্ধার, ভেটেরিনারি চিকিৎসা, এআই লক্ষণ যাচাই (AI Triage), ক্লিনিক অ্যাপয়েন্টমেন্ট, ভেটেরিনারি পেট শপ, শেল্টার দত্তক কেন্দ্র এবং স্বচ্ছ অনুদান ব্যবস্থাপনার** জন্য তৈরি একটি পূর্ণাঙ্গ ফুল-স্ট্যাক ওয়েব অ্যাপ্লিকেশন ও PWA (Progressive Web App)।

---

## সূচিপত্র
1. [পুরো ওয়েবঅ্যাপ কীভাবে কাজ করে (Architecture)](#১-পুরো-ওয়েবঅ্যাপ-কীভাবে-কাজ-করে)
2. [সকল ফিচারের তালিকা](#২-সকল-ফিচারের-তালিকা)
3. [কীভাবে ব্যবহার করবেন (User Guide ও Role Portals)](#৩-কীভাবে-ব্যবহার-করবেন)
4. [ডেমো অ্যাকাউন্ট ও প্রথমবার Admin সেটআপ](#৪-ডেমো-অ্যাকাউন্ট-ও-প্রথমবার-admin-সেটআপ)
5. [নিজের পিসিতে Docker দিয়ে রান করার উপায়](#৫-নিজের-পিসিতে-docker-দিয়ে-রান-করার-উপায়)
6. [Docker ছাড়া সরাসরি Node.js দিয়ে রান করা](#৬-docker-ছাড়া-সরাসরি-nodejs-দিয়ে-রান-করা)
7. [Vercel (Frontend) ও Railway (Backend) ডিপ্লয়মেন্ট গাইড](#৭-vercel-frontend-ও-railway-backend-ডিপ্লয়মেন্ট-গাইড)
8. [সাধারণ সমস্যার সমাধান (Troubleshooting)](#৮-সাধারণ-সমস্যার-সমাধান)

---

## ১. পুরো ওয়েবঅ্যাপ কীভাবে কাজ করে

অ্যাপ্লিকেশনটি আধুনিক **Client-Server + PostgreSQL** আর্কিটেকচারে তৈরি:

- **ফ্রন্টএন্ড (Frontend SPA + PWA):** `React 19 + TypeScript + Vite + Tailwind CSS v4` দিয়ে তৈরি। এতে `vite-plugin-pwa` যুক্ত আছে, ফলে মোবাইল বা ডেস্কটপ থেকে অ্যাপ হিসেবে ইনস্টল করা যায় এবং অফলাইনেও ক্যাশ করা পেজ দেখা যায়।
- **ব্যাকএন্ড (Backend API Server):** `Node.js 22 + Express` (`server.ts`)। এটি একই সাথে ফ্রন্টএন্ডের বিল্ড (`dist/`) এবং সমস্ত `/api/*` এন্ডপয়েন্ট সার্ভ করে।
- **ডাটাবেস (PostgreSQL + Drizzle ORM):** সকল তথ্য (ব্যবহারকারী, জরুরি কেস, চিকিৎসা রেকর্ড, অ্যাপয়েন্টমেন্ট, পোষা প্রাণী ও টিকার হিসাব, শপ পণ্য, অর্ডার, দত্তক ও অনুদান) **PostgreSQL**-এর ১৩টি টেবিলে (`src/db/schema.ts`) স্থায়ীভাবে সংরক্ষিত হয়। প্রথমবার চালু হলেই ডেমো ডাটা স্বয়ংক্রিয়ভাবে (lazy seed) ডাটাবেসে যুক্ত হয়ে যায়।
- **নিরাপত্তা ও অথেনটিকেশন (Auth & RBAC):**
  - পাসওয়ার্ড `scrypt` দিয়ে নিরাপদভাবে হ্যাশ করা হয়।
  - সেশনের জন্য স্বল্পমেয়াদী HMAC Access Token এবং ঘূর্ণায়মান `HttpOnly` Refresh Cookie ব্যবহার করা হয়।
  - **Google Sign-In** (Firebase Authentication) সমর্থিত।
  - প্রতিটি API এবং ড্যাশবোর্ডে সার্ভার-সাইড Role-Based Access Control (`CUSTOMER`, `DOCTOR`, `RESCUE`, `EMPLOYEE`, `ADMIN`) কার্যকর থাকে।
- **এআই ভেটেরিনারি ট্রায়াজ (AI Triage):** ব্যাকএন্ডের `/api/v1/triage` রুট থেকে নিরাপদভাবে সার্ভার-সাইড `GEMINI_API_KEY` ব্যবহার করে প্রাণীর লক্ষণ ও ছবি বিশ্লেষণ করা হয় (API কী কখনো ব্রাউজারে প্রকাশ হয় না)।

### জরুরি উদ্ধার থেকে দত্তক — সম্পূর্ণ ওয়ার্কফ্লো
```
১. ব্যবহারকারী জরুরি আবেদন জমা দেন (/emergency) — ছবি, জেলা ও ঠিকানাসহ
      ↓
২. সিস্টেম স্বয়ংক্রিয়ভাবে ওই জেলার নিকটতম সক্রিয় Rescue Unit এবং
   সংশ্লিষ্ট প্রজাতির (Dog/Cat/Bird) বিশেষজ্ঞ Doctor নির্ধারণ করে
      ↓
৩. Rescue Unit (/rescue) প্রাণীটিকে উদ্ধার করে হাসপাতালে পৌঁছে দিয়ে
   "Mark Rescued & Hand Off to Doctor" ক্লিক করে
      ↓
৪. Doctor (/doctor) রোগীর ছবি ও বিবরণ দেখে ওষুধ (Medicine) ও ক্লিনিক্যাল নোট
   যুক্ত করেন এবং সুস্থ হলে "Mark Recovered" চিহ্নিত করেন
      ↓
৫. আবেদনকারী পুরো সময় জুড়ে (/track) কেস আইডি দিয়ে ৫ ধাপের লাইভ আপডেট দেখেন
      ↓
৬. Admin (/admin) সুস্থ হওয়া পথপ্রাণীকে এক ক্লিকে Adoption Center (/adoption)-এ যুক্ত করেন
```

---

## ২. সকল ফিচারের তালিকা

### সাধারণ ও পাবলিক ফিচার
- **বাংলা / English ভাষা টগল:** হেডারের `EN | বাংলা` বাটনে ক্লিক করে সাথে সাথে পুরো অ্যাপের ভাষা পরিবর্তন করা যায় (ব্রাউজারে সেভ থাকে)।
- **Bright / Dark মোড টগল:** হেডারের `Bright | Dark` বাটনে ক্লিক করে দিন ও রাতের উপযোগী থিম বদলানো যায়।
- **২৪/৭ জরুরি প্রাণী উদ্ধার (`/emergency`):** ছবি (সর্বোচ্চ ৪ MB), জেলা, ঠিকানা ও আঘাতের বিবরণসহ আবেদন। সাথে সাথে নির্ধারিত রেসকিউ টিম ও ডাক্তারের ফোন নম্বর দেখায়।
- **রিয়েল-টাইম কেস ট্র্যাকার (`/track`):** কেস আইডি (যেমন `#1`, `#2`) বা নাম ও ফোন নম্বর দিয়ে ৫ ধাপের (Emergency Submitted → Rescue Assigned → Awaiting Doctor → Under Treatment → Completed) লাইভ স্ট্যাটাস ও ১৫ সেকেন্ড পরপর অটো-রিফ্রেশ।
- **এআই ভেটেরিনারি ট্রায়াজ (`/triage`):** লক্ষণ লিখে বা ছবি আপলোড করে জরুরি মাত্রা (`CRITICAL`, `URGENT`, `MODERATE`, `LOW`), নিরাপদ প্রাথমিক পরিচর্যার ধাপ, বিপদচিহ্ন (Red Flags) এবং এক ক্লিকে জরুরি রেসকিউতে তথ্য পাঠানোর সুবিধা।
- **ভেটেরিনারি অ্যাপয়েন্টমেন্ট বুকিং (`/appointments`):** নিয়মিত চেকআপ, টিকাদান, ডেন্টাল বা সার্জারি পরামর্শের জন্য পছন্দের ডাক্তার, তারিখ ও সময় নির্বাচন।
- **পেট শপ ও ভেটেরিনারি ফার্মেসি (`/shop`):** ক্যাটাগরি ফিল্টার, সার্চ, কার্ট ম্যানেজমেন্ট, সার্ভার-সাইড স্টক ও মূল্য যাচাই, এবং **Cash on Delivery (COD)** বা **SSLCommerz** চেকআউট।
- **শেল্টার দত্তক কেন্দ্র (`/adoption`):** সুস্থ ও টিকাপ্রাপ্ত প্রাণীদের তালিকা দেখা এবং অনলাইনে দত্তকের আবেদন জমা দেওয়া।
- **রেসকিউ ফান্ডে অনুদান (`/donate`):** জরুরি অপারেশন, ভ্যাকসিন বা খাবারের খাতে অনুদান প্রদান ও যাচাইকৃত অনুদানের স্বচ্ছ লেজার।
- **PWA ও পুশ নোটিফিকেশন:** অ্যাপ ইনস্টল বাটন, অফলাইন ইন্ডিকেটর এবং ফুটার/ড্যাশবোর্ড থেকে পুশ অ্যালার্ট সাবস্ক্রিপশন।

### রোল-ভিত্তিক ড্যাশবোর্ড
1. **কাস্টমার পোর্টাল (`/dashboard`):** পোষা প্রাণী নিবন্ধন, ভ্যাকসিনেশন নোট ও পরবর্তী টিকার তারিখ (Next Vaccine Due Date) আপডেট, অ্যাপয়েন্টমেন্ট তালিকা/বাতিল, শপ অর্ডার ও জরুরি কেসের ইতিহাস।
2. **ডাক্তার পোর্টাল (`/doctor`):** নিজের নির্ধারিত রোগীর তালিকা (ঘটনাস্থলের ছবিসহ), অনির্ধারিত জরুরি কেস ক্লেইম করা, ওষুধ প্রেসক্রাইব ও ক্লিনিক্যাল নোট সংরক্ষণ, রোগী সুস্থ ঘোষণা, রেসকিউ ডিসপ্যাচ অনুরোধ এবং ক্লিনিক অ্যাপয়েন্টমেন্ট Confirm/Complete করা।
3. **রেসকিউ ইউনিট পোর্টাল (`/rescue`):** নিজের জেলার নির্ধারিত উদ্ধার মিশন (ছবি, ঠিকানা ও আবেদনকারীর ফোনসহ) দেখা এবং উদ্ধার শেষে ডাক্তারের কাছে হস্তান্তর করা।
4. **স্টাফ / অর্ডার ফুলফিলমেন্ট ডেস্ক (`/admin` - `EMPLOYEE` রোল):** শুধুমাত্র শপ অর্ডার প্রসেসিং (`Dispatch`, `Delivered`, `Reject`)।
5. **হাসপাতাল অ্যাডমিন কনসোল (`/admin` - `ADMIN` রোল):** লাইভ KPI পরিসংখ্যান, চিকিৎসা থেকে দত্তক কেন্দ্রে স্থানান্তর, অ্যাপয়েন্টমেন্ট নিয়ন্ত্রণ, শপ অর্ডার ব্যবস্থাপনা, পণ্যের মূল্য ও স্টক ইনলাইন এডিট/যোগ/ডিলিট, ডাক্তার ও রেসকিউ টিম নিয়োগ/অপসারণ, দত্তক আবেদন অনুমোদন/বাতিল, অনুদান লেজার এবং SSLCommerz গেটওয়ে সেটিংস।

---

## ৩. কীভাবে ব্যবহার করবেন

1. **হোমপেজ (`/`)** থেকে সরাসরি **Request Emergency Rescue** অথবা **Run AI Triage** শুরু করতে পারবেন (লগইন ছাড়াই)।
2. **ভাষা ও থিম পরিবর্তন:** উপরের নেভিগেশন বারের ডানদিকে থাকা **`EN | বাংলা`** বাটন দিয়ে ভাষা এবং **`Bright | Dark`** বাটন দিয়ে ডার্ক/ব্রাইট মোড বেছে নিন।
3. **জরুরি উদ্ধার অনুরোধ:**
   - `/emergency` পেজে গিয়ে নাম, ফোন, প্রাণীর ধরন, জেলা, ঠিকানা, বিবরণ ও (ঐচ্ছিক) ছবি দিয়ে **Dispatch Emergency Rescue** চাপুন।
   - প্রাপ্ত **Case ID** (যেমন `#5`) সংরক্ষণ করে `/track` পেজে গিয়ে যেকোনো সময় লাইভ অগ্রগতি দেখুন।
4. **অ্যাকাউন্টে সাইন ইন (`/auth`):**
   - **Continue with Google** দিয়ে এক ক্লিকে কাস্টমার হিসেবে সাইন ইন করতে পারবেন।
   - অথবা **Register Customer** ট্যাব থেকে নতুন কাস্টমার অ্যাকাউন্ট খুলতে পারবেন।
   - স্টাফ/ডাক্তার/রেসকিউ/অ্যাডমিন পোর্টাল পরীক্ষা করতে ডানপাশের **Quick Demo Portal Access** থেকে যেকোনো রোলের **Fill** বাটনে ক্লিক করে সাইন ইন করুন।
5. **অ্যাপয়েন্টমেন্ট ও টিকা ট্র্যাকিং:** সাইন ইন করার পর `/appointments` থেকে ডাক্তারের ভিজিট বুক করুন এবং `/dashboard` থেকে আপনার পোষা প্রাণীর টিকার নোট ও পরবর্তী তারিখ আপডেট রাখুন।

---

## ৪. ডেমো অ্যাকাউন্ট ও প্রথমবার Admin সেটআপ

অ্যাপ প্রথমবার চালু হলেই নিচের ডেমো অ্যাকাউন্টগুলো স্বয়ংক্রিয়ভাবে ডাটাবেসে তৈরি হয়:

| রোল (Role) | ইউজারনেম (Username) | পাসওয়ার্ড (Password) | পোর্টাল লিংক |
| :--- | :--- | :--- | :--- |
| **Veterinary Doctor** | `rupa` | `1234` | `/doctor` |
| **Rescue Dispatch Unit** | `rescue1` | `1234` | `/rescue` |
| **Hospital Order Staff** | `emp16` | `pass123` | `/admin` (শুধু অর্ডার) |
| **Customer** | `customer1` | `1234` | `/dashboard` |

### Admin (`admin`) অ্যাকাউন্ট চালু করার নিয়ম
নিরাপত্তার জন্য কোডে কোনো স্থায়ী ডিফল্ট অ্যাডমিন পাসওয়ার্ড রাখা হয়নি। দুটি উপায়ে `admin` চালু করা যায়:
1. **এনভায়রনমেন্ট ভ্যারিয়েবলের মাধ্যমে (প্রস্তাবিত):** `.env` ফাইলে `ADMIN_PASSWORD=আপনার_শক্তিশালী_পাসওয়ার্ড` সেট করে সার্ভার চালু করুন।
2. **প্রথমবার UI থেকে সেটআপ:** `ADMIN_PASSWORD` ফাঁকা থাকলে `/auth` পেজে **First-Run Admin Setup** ট্যাব দেখাবে — সেখান থেকে কমপক্ষে ৮ অক্ষরের নতুন পাসওয়ার্ড সেট করে সরাসরি অ্যাডমিন হিসেবে সাইন ইন করতে পারবেন।

---

## ৫. নিজের পিসিতে Docker দিয়ে রান করার উপায়

নিজের পিসিতে (Windows, macOS বা Linux) সবচেয়ে সহজে সম্পূর্ণ অ্যাপ + PostgreSQL ডাটাবেস একসাথে চালাতে **Docker Compose** ব্যবহার করুন।

### প্রয়োজনীয় সফটওয়্যার
- পিসিতে **Docker Desktop** (Windows/Mac) অথবা **Docker Engine + Docker Compose** (Linux) ইনস্টল ও চালু থাকতে হবে।
- যাচাই করতে টার্মিনালে লিখুন:
  ```bash
  docker --version
  docker compose version
  ```

### ধাপ ১: প্রজেক্ট ফোল্ডারে যান
GitHub থেকে ক্লোন বা ZIP এক্সট্র্যাক্ট করা ফোল্ডারটি টার্মিনাল/PowerShell-এ খুলুন:
```bash
cd pets-care-hospital
```

### ধাপ ২: `.env` ফাইল তৈরি করুন
`.env.example` কপি করে `.env` বানান:

**Linux / macOS / Git Bash:**
```bash
cp .env.example .env
```
**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
```

এরপর `.env` ফাইলটি খুলে নিচের জরুরি মানগুলো বসিয়ে সেভ করুন:
```env
PORT=3000

# কমপক্ষে ৩২ অক্ষরের যেকোনো র‍্যান্ডম গোপন স্ট্রিং দিন
JWT_SECRET=my_super_secret_random_string_at_least_32_chars_long

# আপনার পছন্দের অ্যাডমিন পাসওয়ার্ড (ঐচ্ছিক; ফাঁকা রাখলে UI থেকে সেট করা যাবে)
ADMIN_PASSWORD=AdminStrongPass123!

# AI Veterinary Triage চালু করতে আপনার Gemini API Key দিন (ঐচ্ছিক)
GEMINI_API_KEY=your_gemini_api_key_here

# লোকাল Docker PostgreSQL ডাটাবেস সেটিংস
SQL_USER=petscare
SQL_PASSWORD=petscare_local_pass
SQL_DB_NAME=petscare
```

### ধাপ ৩: Docker Compose দিয়ে বিল্ড ও রান করুন
নিচের একটি কমান্ড দিলেই PostgreSQL চালু হবে, সব ১৩টি ডাটাবেস টেবিল স্বয়ংক্রিয়ভাবে তৈরি হবে (`drizzle-kit push`), এবং ওয়েবঅ্যাপ বিল্ড হয়ে চালু হয়ে যাবে:
```bash
docker compose up --build
```
*(ব্যাকগ্রাউন্ডে চালাতে চাইলে লিখুন: `docker compose up --build -d`)*

### ধাপ ৪: ব্রাউজারে অ্যাপ খুলুন
লগে `Server running on port 3000` দেখালে ব্রাউজারে যান:
- **ওয়েবঅ্যাপ:** `http://localhost:3000`
- **হেলথ চেক:** `http://localhost:3000/api/v1/health`

### দরকারি Docker কমান্ডসমূহ
```bash
# লাইভ লগ দেখতে
docker compose logs -f app

# অ্যাপ ও ডাটাবেস বন্ধ করতে (ডাটা সেভ থাকবে)
docker compose down

# অ্যাপ বন্ধ করে ডাটাবেসের সব ডাটা রিসেট করতে চাইলে
docker compose down -v
```

### (বিকল্প) বাইরে থাকা PostgreSQL-এর সাথে শুধু একক Dockerfile বিল্ড ও রান করা
আপনার যদি আগে থেকেই Cloud SQL, Railway বা লোকাল PostgreSQL থাকে, তবে সরাসরি `Dockerfile` ব্যবহার করেও রান করতে পারেন:
```bash
docker build -t petscare-app .

docker run -d \
  --name petscare-app \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e SQL_HOST=host.docker.internal \
  -e SQL_PORT=5432 \
  -e SQL_USER=petscare \
  -e SQL_PASSWORD=petscare_local_pass \
  -e SQL_DB_NAME=petscare \
  -e JWT_SECRET=your_strong_32_char_secret \
  -e ADMIN_PASSWORD=AdminStrongPass123! \
  -e GEMINI_API_KEY=your_gemini_api_key \
  petscare-app
```

---

## ৬. Docker ছাড়া সরাসরি Node.js দিয়ে রান করা

আপনার পিসিতে **Node.js 22+** এবং একটি চালু **PostgreSQL** সার্ভার থাকলে:

```bash
# ১. প্যাকেজ ইনস্টল করুন
npm install

# ২. .env ফাইলে SQL_HOST, SQL_PORT, SQL_USER, SQL_PASSWORD, SQL_ADMIN_USER, SQL_ADMIN_PASSWORD, SQL_DB_NAME, JWT_SECRET সেট করুন

# ৩. ডাটাবেস স্কিমা পুশ করুন
npx drizzle-kit push --config=src/db/drizzle.config.ts

# ৪. ডেভেলপমেন্ট সার্ভার চালু করুন
npm run dev
```
ব্রাউজারে `http://localhost:3000` খুলুন।

---

## ৭. Vercel (Frontend) ও Railway (Backend) ডিপ্লয়মেন্ট গাইড

### ব্যাকএন্ড — Railway
1. প্রজেক্টটি GitHub রিপোজিটরিতে পুশ করুন।
2. Railway-তে **New Project → Deploy from GitHub repo** বেছে নিন (স্বয়ংক্রিয়ভাবে `railway.json` ও `Dockerfile` শনাক্ত করবে)।
3. Railway প্রজেক্টে একটি **PostgreSQL** সার্ভিস যুক্ত করুন এবং Environment Variables সেট করুন:
   - `NODE_ENV=production`
   - `SQL_HOST`, `SQL_PORT`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` (PostgreSQL সার্ভিস থেকে)
   - `JWT_SECRET=<৩২+ অক্ষরের র‍্যান্ডম স্ট্রিং>`
   - `ADMIN_PASSWORD=<শক্তিশালী পাসওয়ার্ড>`
   - `GEMINI_API_KEY=<আপনার Gemini API Key>`
   - `APP_CORS_ALLOWED_ORIGINS=https://<your-app>.vercel.app`
4. ডিপ্লয়ের পর `https://<your-railway-domain>.up.railway.app/api/v1/health` ভিজিট করে যাচাই করুন।

### ফ্রন্টএন্ড — Vercel
1. Vercel-এ **Add New Project** থেকে একই GitHub রিপো ইম্পোর্ট করুন (`vercel.json` স্বয়ংক্রিয়ভাবে শনাক্ত হবে)।
2. Environment Variable-এ সেট করুন:
   - `VITE_API_BASE_URL=https://<your-railway-domain>.up.railway.app`
3. Deploy দিন এবং লাইভ Vercel URL-টি Railway-এর `APP_CORS_ALLOWED_ORIGINS`-এ যুক্ত করে Railway রি-ডিপ্লয় করুন।

---

## ৮. সাধারণ সমস্যার সমাধান

- **পোর্ট ৩০০০ আগে থেকেই ব্যবহৃত (`port is already allocated`):**
  `.env` ফাইলে `PORT=3001` দিন এবং `docker compose up --build` চালান। এরপর `http://localhost:3001` খুলুন।
- **AI Triage কাজ করছে না:**
  `.env` ফাইলে সঠিক `GEMINI_API_KEY` বসানো আছে কিনা নিশ্চিত করুন এবং `docker compose restart app` চালান।
- **Docker বিল্ড করার পর কোড পরিবর্তন দেখাচ্ছে না:**
  নতুন পরিবর্তন প্রয়োগ করতে `docker compose up --build` কমান্ডটি আবার চালান।
- **Google Sign-In লোকালহোস্টে ব্লক হলে:**
  Firebase Console → Authentication → Settings → Authorized domains-এ `localhost` যুক্ত আছে কিনা যাচাই করুন।
