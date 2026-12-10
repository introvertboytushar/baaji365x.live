# Agent Site (Vercel)

পাবলিক সাইট: `/`   |   অ্যাডমিন প্যানেল: `/admin`

## ডেপ্লয় (৫ ধাপ)
1. এই ফোল্ডারটি GitHub এ আপলোড করুন (বা `vercel` CLI দিয়ে ডেপ্লয় করুন)।
2. vercel.com → Add New → Project → রিপোজিটরি সিলেক্ট করে Deploy (Framework: Other)।
3. প্রজেক্টের **Storage** ট্যাবে গিয়ে **Upstash Redis** (Marketplace) যোগ করে প্রজেক্টের সাথে Connect করুন।
   এতে `KV_REST_API_URL` ও `KV_REST_API_TOKEN` অটো বসে যাবে।
4. **Settings → Environment Variables** এ দুটি যোগ করুন:
   - `ADMIN_PASSWORD` = আপনার নতুন শক্ত পাসওয়ার্ড (চ্যাটে দেওয়া পাসওয়ার্ড ব্যবহার করবেন না)
   - `SESSION_SECRET` = `openssl rand -hex 32` দিয়ে বানানো র‍্যান্ডম স্ট্রিং
5. **Redeploy** করুন। তারপর `https://আপনার-সাইট.vercel.app/admin` এ লগইন করুন।

## নিরাপত্তা
- পাসওয়ার্ড কোডে নেই, শুধু Vercel এর Environment Variable এ থাকে।
- এজেন্ট যোগ/এডিট/মুছা শুধু সার্ভার (`/api/agents` PUT) করতে পারে, লগইন সেশন ছাড়া নয়।
- ভুল পাসওয়ার্ড ৮ বার দিলে ১৫ মিনিট ব্লক। সেশন ৮ ঘণ্টা।
- অভিযোগ যায় `public/app.js` এর `WA` নম্বরে (বদলাতে সেখানে এডিট করুন)।
