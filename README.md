# خدمة بني موحلي

## 1. قاعدة البيانات (مجانية)
1. أنشئ حساباً في supabase.com ثم مشروعاً جديداً.
2. افتح SQL Editor، الصق محتوى setup.sql كاملاً، واضغط Run.
3. من Authentication > Users أضف مستخدماً (بريدك وكلمة سر قوية) مع تفعيل Auto Confirm.
4. في SQL Editor نفّذ هذا بعد وضع بريدك:

       insert into admins select id from auth.users where email = 'you@example.com';

5. انسخ رابط المشروع (Project URL) والمفتاح publishable وضعهما في config.js بين علامتي ' '.

## 2. النشر على GitHub Pages
1. أنشئ مستودعاً عاماً (Public).
2. Add file > Upload files، وارفع كل الملفات (ليس ملف zip).
3. Settings > Pages > Deploy from a branch > main ثم Save.
4. بعد دقائق يظهر رابط التطبيق.

## 3. الاستعمال
- لوحة المشرف: اضغط "المشرف" أسفل الصفحة.
- قبل قبول أي إعلان اتصل بصاحب الرقم للتأكد (لا يوجد تحقق آلي بالرسائل).
- المشروع المجاني في Supabase قد يتوقف مؤقتاً إذا بقي أسبوعاً دون نشاط، فأعد تشغيله من لوحته.
