# يلا برمجة — نشر بضغطة

الشكل والمميزات زي ما هي. **GitHub للكود، Firebase App Hosting لتشغيل الموقع، وCloud Firestore للبيانات** — من غير Vercel أو Supabase. اختار **App Hosting**، مش GitHub Pages أو Firebase Hosting العادي: الموقع فيه تسجيل دخول ودفع ولوحة إدارة بتحتاج خادم.

## أول مرة فقط — من المتصفح

1. ارفع ملفات المشروع على GitHub في فرع `main` (بما فيها `.github` و`package-lock.json`). ما ترفعش `.env` أو أي مفاتيح أو بيانات عملاء.
2. في [Firebase Console](https://console.firebase.google.com/) اعمل مشروع على خطة **Blaze**. من **Firestore Database → Create database** اختار **Standard**، القاعدة `(default)`، و**Production mode**. مش محتاج تعمل جداول أو تشغّل أوامر؛ الخادم بينشئ البيانات الابتدائية تلقائياً. لو عندك بيانات قديمة محتاج تنقلها، اعمل النقل قبل أول زيارة للموقع (التفاصيل تحت).
3. افتح **App Hosting → Create backend**. اختار مستودع GitHub، فرع `main`، وجذر `/`، و**Node.js 24**، وسمّي الـbackend `yalla-bramaga`. اضغط **Finish & deploy**. رابط الموقع الدائم هيظهر في Firebase بعد نجاح النشر.

لتشغيل `/admin`: ضيف **Secret** باسم `ADMIN_PIN` في إعدادات **Configure your backend → Secrets** أو بعد النشر من **Settings → Environment → Add new → Secret**. اختار السر من Cloud Secret Manager (أنشئه هناك لو مش موجود)، وبعدها **Save and deploy**. لو كان عندك السر من الإعداد القديم، اربط نفس السر بدل ما تغيّره. من غيره الموقع يفتح، لكن دخول الإدارة يفضل مقفول. ما تحطّش كلمة السر في GitHub أو `.env` المرفوع.

## بعد كده: اختار طريقة النشر

| لو عايز | تعمل إيه |
| --- | --- |
| **التحديث ينزل بعد رفع الملفات على GitHub** | خليك مفعّل **Automatic rollouts** في App Hosting. كل تحديث على `main` بيتنشر تلقائياً بدون Secrets نشر في GitHub. |
| **زر من Firebase** | **App Hosting → Create rollout → GitHub → Deploy**. لو عايز النشر يدوي بس اقفل Automatic rollouts. |
| **رفع ZIP مباشرة على Firebase** | ارفع `yalla-firebase.zip` في **App Hosting → Create backend** أو **Create rollout → Upload a zip**، خَلّي جذر المشروع `/`، واضغط **Deploy**. الـZIP بيتجهّز تلقائياً في **GitHub → Actions → Verify and prepare Firebase ZIP → Artifacts**. حمّله وارفعه زي ما هو. |
| **زر من GitHub** | بعد تصريح النشر مرة واحدة (تحت): **Actions → Deploy to Firebase → Run workflow** من `main`. لو اسم الـbackend الافتراضي صح سيب الحقل فاضي. رابط الموقع هتلاقيه في **Summary**. |

<details>
<summary>تشغيل زر GitHub اليدوي (اختياري — مش مطلوب للنشر التلقائي أو من Firebase)</summary>

- اربط الـbackend **بنفس مستودع GitHub** من App Hosting، ويفضّل إيقاف **Automatic rollouts** لو عايز الزر هو اللي ينشر.
- في Google Cloud اعمل حساب خدمة مخصّص للنشر في نفس المشروع، وامنحه **Firebase App Hosting Developer** (`roles/firebaseapphosting.developer`)، و**Developer Connect Read Token Accessor** (`roles/developerconnect.readTokenAccessor`) لقراءة المستودع المرتبط، و**Service Usage Consumer** (`roles/serviceusage.serviceUsageConsumer`) لفحص خدمات المشروع. ما تستخدمش مفتاح حساب الإدارة أو حساب عنده صلاحية Owner.
- في **GitHub → Settings → Environments** أنشئ `firebase-production`. قيّد النشر على `main`، وضيف **Environment secret** باسم `FIREBASE_DEPLOY_CREDENTIALS` بقيمة JSON الخاصة بحساب خدمة النشر. ما ترفعش ملف المفتاح للمستودع. الزر بيقرأ معرف المشروع من التصريح، وينشر نسخة `main` المحددة ويتأكد من `/api/health`.
- لو سياسة مؤسستك بتمنع مفاتيح حسابات الخدمة، استخدم النشر التلقائي أو زر **Create rollout** في Firebase من غير مفاتيح GitHub.

</details>

<details>
<summary>نقل البيانات القديمة (اختياري — تجاهله لو هتبدأ بقاعدة جديدة)</summary>

معاينة المشروع القديمة بتستخدم PostgreSQL محلي عبر Drizzle. بياناتها **مش** جزء من ملفات GitHub أو ZIP. للنقل، خُد نسخة احتياطية خاصة، ووقّف الكتابة على المصدر لحد ما النقل يخلص. جهّز Google ADC بحساب عنده صلاحية كتابة Firestore في المشروع الهدف (`gcloud auth application-default login`). بعد `npm ci`، حط `MIGRATION_DATABASE_URL` محلياً وشغّل:

```sh
# معاينة الأعداد فقط بدون كتابة:
node --env-file-if-exists=.env --import tsx scripts/migrate-to-firestore.ts --project YOUR_PROJECT_ID
# النسخ الفعلي والتحقق:
node --env-file-if-exists=.env --import tsx scripts/migrate-to-firestore.ts --project YOUR_PROJECT_ID --apply
```

الأداة تنقل الحسابات والحظر والكتالوج والتقدّم والطلبات وإثباتات الدفع والرسائل وتحافظ على المعرّفات وأرقام الفواتير. لو المصدر أو الهدف فيه اختلاف عن نسخة سابقة، الأداة لا تستبدل السجلات الموجودة. بعد تغيير الدومين المستخدم يسجّل الدخول مرة تانية بنفس بياناته. ألغِ `FIRESTORE_EMULATOR_HOST` قبل النقل إلى مشروع حقيقي.

</details>

<details>
<summary>الفحص والمشاكل الشائعة</summary>

- `/api/health` على رابط `*.hosted.app` لازم يرجّع `{"ok":true}`. لو لأ، اتأكد إن Firestore `(default)` اتعملت في نفس المشروع. لو الـbackend بيستخدم إعداد IAM خاص، حساب تشغيله محتاج **Cloud Datastore User** (`roles/datastore.user`). `e2b.app` رابط معاينة فقط.
- **Production mode** يكفي للبدء: هو بيمنع الوصول المباشر من المتصفح. لو بتستخدم قاعدة كانت في Test mode، انشر محتوى `firestore.rules` من تبويب **Rules** الأول. الفهارس الأساسية الافتراضية كفاية للتشغيل؛ `firestore.indexes.json` فيه تحسين اختياري لتخزين صور الدفع. التطبيق لا يحتاج مفتاح Firebase أو PostgreSQL في App Hosting.
- لو هتعمل ZIP على جهازك: `python3 scripts/package-firebase.py` يطلع `release/yalla-firebase.zip`. الملف ما فيهش `.env` أو نسخ بيانات أو اعتمادات مثبتة.
- GitHub Actions بيفحص الأنواع والبناء ويجرب التسجيل والمتجر والدفع والفواتير ضد محاكي Firestore محلي. للتطوير انسخ `.env.example` إلى `.env.local`، وشغّل `npx firebase-tools emulators:start --only firestore --project demo-yalla` و`npm run dev` باستخدام Node.js 24 وJava 21. المعاينة القديمة تقدر تستمر على PostgreSQL باستخدام `DATA_BACKEND=postgres` و`DATABASE_URL`؛ `npx drizzle-kit push` يهيئ جداولها. لمعاينة لوحة الإدارة بلا كلمة مرور على جهاز التطوير فقط، أضف `ADMIN_PREVIEW_NO_PASSWORD=true` إلى `.env.local`; المتغير ده مش موجود في إعداد App Hosting، وما يفتحش إدارة Firebase.
- اختياري: عرّف `NEXT_PUBLIC_SITE_URL` برابط الموقع النهائي من App Hosting لتحديث خريطة الموقع.

</details>

[طريقة ربط GitHub](https://firebase.google.com/docs/app-hosting/get-started) · [رفع ZIP من المتصفح](https://firebase.google.com/docs/app-hosting/alt-deploy) · [طريقة ضبط الأسرار](https://firebase.google.com/docs/app-hosting/configure#update-variables)
