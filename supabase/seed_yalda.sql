-- ============================================================================
-- Yalda Night Content Bank (97 items across Games 1-6)
-- Idempotent: skips items that already exist with the same primary text.
-- ============================================================================

WITH data(game_type, category, difficulty, content) AS (
  VALUES
  -- Game 1: Multiple Choice (12 items)
  (1, 'math', 'easy', '{"question":"پدر سارا ۵ تا دختر دارد: نانا، ننه، نینی، نونو. اسم دختر پنجم چیست؟","options":["ننه‌جان","نینا","سارا","نونو ۲"],"correct_index":2,"duration_sec":25}'::JSONB),
  (1, 'math', 'medium', '{"question":"اگر ۳ گربه در ۳ دقیقه بتوانند ۳ موش بگیرند، ۱۰۰ گربه در چند دقیقه ۱۰۰ موش می‌گیرند؟","options":["۱۰۰ دقیقه","۳ دقیقه","۳۰ دقیقه","۱ دقیقه"],"correct_index":1,"duration_sec":25}'::JSONB),
  (1, 'math', 'medium', '{"question":"مجموع سن علی و برادرش ۲۴ سال است. علی ۴ سال از برادرش بزرگ‌تر است. علی چند ساله است؟","options":["۱۲ سال","۱۶ سال","۱۴ سال","۱۰ سال"],"correct_index":2,"duration_sec":25}'::JSONB),
  (1, 'math', 'easy', '{"question":"اگر الان دقیقاً ساعت ۳ بعدازظهر باشد، ۲۵ ساعت دیگر ساعت چند خواهد بود؟","options":["۴ بعدازظهر","۴ صبح","۲ بعدازظهر","۵ بعدازظهر"],"correct_index":0,"duration_sec":25}'::JSONB),
  (1, 'proverb', 'easy', '{"question":"این ایموجی‌ها به کدام ضرب‌المثل اشاره دارند؟  🐱 ✋ 🥩","options":["گربه برای رضای خدا موش نمی‌گیرد","گربه دستش به گوشت نمی‌رسه، میگه پیف پیف بو میده","آشپز که دو تا شد آش یا شور میشه یا بی‌نمک","مار گزیده از ریسمان سیاه و سفید می‌ترسد"],"correct_index":1,"duration_sec":25}'::JSONB),
  (1, 'proverb', 'easy', '{"question":"این ایموجی‌ها به کدام ضرب‌المثل اشاره دارند؟  🍉 🍉 ✋","options":["هندوانه زیر بغل کسی گذاشتن","با یک دست دو هندوانه برداشتن","هندوانه سربسته بودن","از آب کره گرفتن"],"correct_index":1,"duration_sec":25}'::JSONB),
  (1, 'proverb', 'medium', '{"question":"این ایموجی‌ها به کدام ضرب‌المثل اشاره دارند؟  🐪 😴 ☁️","options":["شتر دیدی ندیدی","شتر در خواب بیند پنبه‌دانه","شترسواری دولادولا نمیشه","بار کج به منزل نمی‌رسد"],"correct_index":1,"duration_sec":25}'::JSONB),
  (1, 'proverb', 'easy', '{"question":"این ایموجی‌ها به کدام سریال معروف ایرانی اشاره دارند؟  🚚 🏔️ 🐻 😂","options":["پایتخت","متهم گریخت","خانه به دوش","لیسانسه‌ها"],"correct_index":0,"duration_sec":25}'::JSONB),
  (1, 'nostalgia', 'easy', '{"question":"کدام شهر ایران به «شهر بادگیرها» معروف است؟","options":["کاشان","کرمان","یزد","اصفهان"],"correct_index":2,"duration_sec":25}'::JSONB),
  (1, 'nostalgia', 'easy', '{"question":"در سریال «پایتخت»، اسم دوقلوهای نقی معمولی چیست؟","options":["مینا و مونا","سارا و نیکا","نازنین و نگین","فاطمه و زهرا"],"correct_index":1,"duration_sec":25}'::JSONB),
  (1, 'nostalgia', 'medium', '{"question":"معنای اصلی کلمه‌ی «یلدا» در زبان سریانی چیست؟","options":["تاریکی مطلق","تولد و زایش","آغاز سرما","طولانی‌ترین شب"],"correct_index":1,"duration_sec":25}'::JSONB),
  (1, 'nostalgia', 'medium', '{"question":"در سریال خاطره‌انگیز «آرایشگاه زیبا» یا «همسران»، کدام بازیگر نقش اصلی نبود؟","options":["فردوس کاویانی","مهرانه مهین‌ترابی","بهرام رادان","بیژن بنفشه‌خواه"],"correct_index":2,"duration_sec":25}'::JSONB),

  -- Game 2: Closest Guess (10 items)
  (2, 'general', 'medium', '{"question":"یک هندوانه‌ی معمولی حدوداً چند درصدش آب است؟","correct_number":92,"unit":"درصد","duration_sec":25}'::JSONB),
  (2, 'general', 'medium', '{"question":"فاصله‌ی زمینی تهران تا مشهد (از مسیر جاده‌ی اصلی) تقریباً چند کیلومتر است؟","correct_number":900,"unit":"کیلومتر","duration_sec":25}'::JSONB),
  (2, 'general', 'medium', '{"question":"اولین فصل سریال «پایتخت» در کدام سال شمسی از تلویزیون پخش شد؟","correct_number":1390,"unit":"سال","duration_sec":25}'::JSONB),
  (2, 'general', 'medium', '{"question":"سریال «مختارنامه» در مجموع چند قسمت بود؟","correct_number":40,"unit":"قسمت","duration_sec":25}'::JSONB),
  (2, 'general', 'medium', '{"question":"ارتفاع قله‌ی دماوند تقریباً چند متر است؟","correct_number":5610,"unit":"متر","duration_sec":25}'::JSONB),
  (2, 'general', 'medium', '{"question":"دیوان حافظ (در نسخه‌ی معروف قزوینی-غنی) چند غزل دارد؟","correct_number":495,"unit":"غزل","duration_sec":25}'::JSONB),
  (2, 'general', 'medium', '{"question":"یک انسان بالغ چند استخوان در بدنش دارد؟","correct_number":206,"unit":"استخوان","duration_sec":25}'::JSONB),
  (2, 'general', 'medium', '{"question":"ایران در مجموع چند استان دارد؟","correct_number":31,"unit":"استان","duration_sec":25}'::JSONB),
  (2, 'general', 'medium', '{"question":"برج میلاد تهران در چه سال شمسی رسماً افتتاح شد؟","correct_number":1387,"unit":"سال","duration_sec":25}'::JSONB),
  (2, 'general', 'medium', '{"question":"شب یلدا در تهران تقریباً چند دقیقه تاریکی (از غروب تا طلوع آفتاب) دارد؟","correct_number":855,"unit":"دقیقه","duration_sec":25}'::JSONB),

  -- Game 3: Pantomime (30 items: 10 easy, 10 medium, 10 hard)
  (3, 'yalda', 'easy', '{"word":"انار دون کردن"}'::JSONB),
  (3, 'yalda', 'easy', '{"word":"کرسی"}'::JSONB),
  (3, 'yalda', 'easy', '{"word":"هندوانه قاچ کردن"}'::JSONB),
  (3, 'yalda', 'easy', '{"word":"تخمه شکستن"}'::JSONB),
  (3, 'yalda', 'easy', '{"word":"چای ریختن"}'::JSONB),
  (3, 'yalda', 'easy', '{"word":"آدم‌برفی"}'::JSONB),
  (3, 'yalda', 'easy', '{"word":"فال حافظ گرفتن"}'::JSONB),
  (3, 'yalda', 'easy', '{"word":"جاروبرقی کشیدن"}'::JSONB),
  (3, 'yalda', 'easy', '{"word":"عیدی گرفتن"}'::JSONB),
  (3, 'yalda', 'easy', '{"word":"سلفی خانوادگی"}'::JSONB),

  (3, 'yalda', 'medium', '{"word":"صف نانوایی بربری"}'::JSONB),
  (3, 'yalda', 'medium', '{"word":"چانه زدن در بازار"}'::JSONB),
  (3, 'yalda', 'medium', '{"word":"گم کردن کنترل تلویزیون"}'::JSONB),
  (3, 'yalda', 'medium', '{"word":"مهمان ناخوانده"}'::JSONB),
  (3, 'yalda', 'medium', '{"word":"پنچر شدن ماشین"}'::JSONB),
  (3, 'yalda', 'medium', '{"word":"ترافیک سنگین"}'::JSONB),
  (3, 'yalda', 'medium', '{"word":"گیر کردن در آسانسور"}'::JSONB),
  (3, 'yalda', 'medium', '{"word":"تعارف کردن سرِ حساب"}'::JSONB),
  (3, 'yalda', 'medium', '{"word":"امتحان ریاضی"}'::JSONB),
  (3, 'yalda', 'medium', '{"word":"برق رفتن وسط شام"}'::JSONB),

  (3, 'yalda', 'hard', '{"word":"آب در هاون کوبیدن"}'::JSONB),
  (3, 'yalda', 'hard', '{"word":"مرغ همسایه غازه"}'::JSONB),
  (3, 'yalda', 'hard', '{"word":"از کاه کوه ساختن"}'::JSONB),
  (3, 'yalda', 'hard', '{"word":"تعارف شاه‌عبدالعظیمی"}'::JSONB),
  (3, 'yalda', 'hard', '{"word":"هندوانه زیر بغل گذاشتن"}'::JSONB),
  (3, 'yalda', 'hard', '{"word":"خواب ماندن سر قرار"}'::JSONB),
  (3, 'yalda', 'hard', '{"word":"قرض گرفتن از فامیل"}'::JSONB),
  (3, 'yalda', 'hard', '{"word":"آنتن ندادن موبایل"}'::JSONB),
  (3, 'yalda', 'hard', '{"word":"دزدیدن آجیلِ یواشکی"}'::JSONB),
  (3, 'yalda', 'hard', '{"word":"پیدا کردن رگِ خواب"}'::JSONB),

  -- Game 4: Name-Family Bomb (15 items)
  (4, 'esm_famil', 'easy', '{"letter":"ق","category":"غذای ایرانی","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"ش","category":"شهر ایران","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"الف","category":"میوه","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"م","category":"اسم پسر","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"س","category":"اسم دختر","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"ق","category":"وسیله‌ی توی آشپزخانه","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"الف","category":"کشور","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"گ","category":"حیوان","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"پ","category":"شغل","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"ب","category":"خوراکی یا شیرینی","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"م","category":"فیلم یا سریال ایرانی","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"س","category":"رنگ","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"د","category":"عضو بدن","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"ت","category":"شهر ایران","required_count":3}'::JSONB),
  (4, 'esm_famil', 'easy', '{"letter":"پ","category":"چیزهایی که همین الان توی این خونه پیدا میشه","required_count":3}'::JSONB),

  -- Game 5: Family Jokes (15 items)
  (5, 'joke', 'easy', '{"title":"هندوانه‌ی شب یلدا","joke_text":"بابام رفت هندونه بخره، هرچی بهش تق‌تق زد فروشنده گفت: «حاج‌آقا این به شرط چاقو قرمزه!» بابام گفت: «من به شرط چاقو نمی‌خوام، به شرط آبرو توی فامیل می‌خوام!»"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"قانون مهمانی ایرانی","joke_text":"در فرهنگ ما، از لحظه‌ای که مهمون میگه «دیگه کم‌کم رفع زحمت کنیم» تا لحظه‌ای که واقعاً کفشاشو بپوشه، دقیقاً یه فیلم سینمایی دو ساعته با دو تا چایی تازه و یه دور میوه جا میشه!"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"حالت پروازِ باباها","joke_text":"به بابام گفتم: «بابا گوشیت رو بذار رو حالت پرواز که زنگ نخوره.» پنج دقیقه بعد دیدم گوشیش رو گذاشته رو میز، داره چپ‌چپ نگاش می‌کنه؛ میگه: «این که هنوز رو میزه، پس کی بلند میشه؟»"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"رژیم بعد از یلدا","joke_text":"قانون اول رژیم غذایی توی ایران اینه که رژیم همیشه از «شنبه‌ی هفته‌ی بعد» شروع میشه؛ مگر اینکه وسط هفته مهمونی باشه، که در اون صورت میفته برای «بعد از عید»!"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"کارآگاهِ یخچال","joke_text":"تنها کسی که می‌تونه توی سه ثانیه از روی صدای باز و بسته شدن درِ یخچال بفهمه کی رفته سرِ دیسِ ژله، مادرِ خانواده‌ست؛ حتی اگه دو طبقه اون‌ورتر خواب باشه!"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"هندوانه‌ی سفید","joke_text":"یه بار شب یلدا هندونه خریدیم، قاچ زدیم دیدیم مثل برف سفیده! داییم که نمی‌خواست کم بیاره، یه گاز زد و خیلی جدی گفت: «به به! عجب خیارِ درشتی خریدید، عالیه!»"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"چایِ داغِ تابستون و زمستون","joke_text":"دمای هوا منفی ۱۰ درجه‌ست؟ چایی بریز گرم شیم! دمای هوا مثبت ۴۵ درجه‌ست؟ چایی بریز عطش رو می‌بره! خوشبختانه توی خونه‌ی ما چایی برای هر دمایی یه توجیه علمی داره."}'::JSONB),
  (5, 'joke', 'easy', '{"title":"کنترل تلویزیون","joke_text":"پدرها یه قدرت ماوراءالطبیعه دارن: می‌تونن رو مبل کاملاً خواب باشن و خروپف کنن، ولی به محض اینکه کانال تلویزیون رو عوض کنی چشمشون رو باز می‌کنن میگن: «اِ! دست نزن، داشتم می‌دیدم!»"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"انار و لباس سفید","joke_text":"قانون فیزیکِ اثبات‌شده در شب یلدا: اگه کل جمع لباس مشکی پوشیده باشن و فقط یه نفر پیرهن سفید تنش باشه، آبِ انار از فاصله‌ی ۵ متری مسیرش رو کج می‌کنه و می‌پاشه روی همون یه نفر!"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"سوالِ تکراریِ مامان‌ها","joke_text":"مامانم زنگ زده میگه: «کجایی؟» میگم: «تو راهم، دارم میام.» میگه: «خب کی می‌رسی؟» میگم: «ده دقیقه‌ی دیگه.» میگه: «باشه، حالا کجایی؟» یعنی کل مکالمه یه حلقه‌ی بی‌نهایته!"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"جنگِ آجیل","joke_text":"توی هر کاسه‌ی آجیلِ شب یلدا، پسته و بادوم هندی در ده دقیقه‌ی اول به‌طور مرموزی ناپدید میشن و نخودچی و کشمش تا سیزده‌به‌در با قدرت به بقای خودشون ادامه میدن!"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"تعارفِ خرید","joke_text":"ما ایرانی‌ها وقتی می‌خوایم بریم مغازه حساب کنیم، یه نبردِ تمام‌عیار جلوی کارت‌خوان راه می‌ندازیم؛ ولی ته دلمون دعا می‌کنیم طرف سریع‌تر رمزش رو بزنه!"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"شارژرِ مشترک","joke_text":"مهم‌ترین عامل اختلافات خانوادگی در قرن بیست و یکم نه ارث و میراثه نه سیاست؛ اینه که کی شارژرِ فست‌شارژ رو از پریز کنار مبل برداشته و جاش شارژرِ خراب گذاشته!"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"عکس خانوادگی","joke_text":"برای گرفتن یه عکس دسته‌جمعی خوب در شب یلدا، باید ۲۷ تا عکس بگیریم؛ چون توی ۲۶ تای اول یا یکی چشمش بسته‌ست، یا یکی داره تخمه می‌شکنه، یا یکی هنوز داره میگه «وایسا شالم رو درست کنم!»"}'::JSONB),
  (5, 'joke', 'easy', '{"title":"قولِ ۵ دقیقه دیگه","joke_text":"توی لغت‌نامه‌ی خانوادگی ما، جمله‌ی «من حاضرم، فقط ۵ دقیقه دیگه میام پایین» به زبان فارسی معیار یعنی: «هنوز نرفتم سراغ کمد ببینم چی بپوشم!»"}'::JSONB),

  -- Game 6: Who in Group (15 items)
  (6, 'finale', 'easy', '{"question":"کی توی این جمع اگه چاییش یکم ولرم بشه، دیگه لب بهش نمی‌زنه؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"اگه فردا همگی قرار باشه بریم سفر، کی دیرتر از همه آماده میشه؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع بیشتر از همه پسته و بادومِ آجیل رو شکار می‌کنه؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی گوشیش همیشه رو سایلنته و دیرتر از همه جواب تماس و پیام میده؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی از همه بهتر توی بازار چونه می‌زنه و تخفیف می‌گیره؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی همیشه خوش‌قول‌ترین و منظم‌ترین آدمِ این جمعه؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع بیشتر از همه به فکر گرفتنِ عکس و فیلمِ یادگاریه؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی از همه بهتر جوک تعریف می‌کنه و جمع رو می‌خندونه؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی توی مهمونی‌ها همیشه تا آخرین لحظه سرِ میزِ غذا و میوه می‌مونه؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"اگه برق بره و همه‌جا تاریک بشه، کی از همه زودتر یه راه‌حل پیدا می‌کنه؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع از همه بیشتر میگه «من که هیچی نخوردم»؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی دستپختش توی کل فامیل حرف اول رو می‌زنه؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع همیشه شارژ گوشیش زیر ۱۵ درصده و دنبال شارژر می‌گرده؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"اگه توی یه مسابقه تلویزیونی شرکت کنیم، کی از همه بهتر به سوال‌های اطلاعات عمومی جواب میده؟","duration_sec":25}'::JSONB),
  (6, 'finale', 'easy', '{"question":"کی بیشتر از همه عاشقِ هوای سرد و بارون و برفِ زمستونه؟","duration_sec":25}'::JSONB)
)
INSERT INTO public.game_items (game_type, category, difficulty, content, is_active)
SELECT d.game_type, d.category, d.difficulty, d.content, TRUE
FROM data d
WHERE NOT EXISTS (
  SELECT 1 FROM public.game_items g
  WHERE g.game_type = d.game_type
    AND (
      (d.game_type IN (1, 2, 6) AND g.content->>'question' = d.content->>'question')
      OR (d.game_type = 3 AND g.content->>'word' = d.content->>'word')
      OR (d.game_type = 4 AND g.content->>'letter' = d.content->>'letter' AND g.content->>'category' = d.content->>'category')
      OR (d.game_type = 5 AND g.content->>'joke_text' = d.content->>'joke_text')
    )
);
