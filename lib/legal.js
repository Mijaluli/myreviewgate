import { BUSINESS as B } from '@/lib/business'

// Default legal texts, used when the admin hasn't saved their own in site settings.
// shortcut: a drafted starting point, not legal advice; have a lawyer review before relying on it.

export const PRIVACY_HE = `מסמך זה מסביר איזה מידע ${B.brand} (להלן "השירות"), המופעל על ידי ${B.legalName}, ${B.companyId} (להלן "אנחנו"), אוסף, למה, למי הוא מועבר, ומה הזכויות שלכם. המסמך כתוב בלשון רבים ופונה לכל המגדרים.

1. מי אנחנו
${B.legalName}, ${B.address}. לפניות בנושאי פרטיות: ${B.email}.

2. התפקיד שלנו
לגבי לקוחות של העסק (מי שסורק QR, שולח פנייה או כותב ביקורת), העסק הוא בעל המידע ואנחנו מעבדים אותו עבורו.

3. מידע שאנחנו אוספים
• פרטי חשבון: שם, אימייל וטלפון של בעל העסק והמשתמשים שהוא מזמין.
• פרטי העסק והסניפים: שם, כתובת, לוגו וקישורי ביקורת.
• נתוני Google Business Profile, רק אחרי שבעל העסק חיבר את חשבון Google שלו: רשימת הסניפים, הביקורות על הסניפים (כולל השם ותמונת הפרופיל של כותב הביקורת כפי שהם מופיעים ב-Google), ותגובות בעל העסק.
• פניות פרטיות שלקוחות שולחים דרך דף ה-QR: הטקסט, הדירוג, ואימייל או טלפון אם הלקוח בחר למסור.
• פניות דרך טופס יצירת הקשר: שם, אימייל, טלפון ותוכן הפנייה.
• נתוני שימוש: סריקות של קוד ה-QR, לחיצות בדף, ועוגיות (cookies) שנדרשות להתחברות לחשבון. איננו משתמשים בעוגיות פרסום.
אין חובה חוקית למסור לנו מידע. בלי פרטי חשבון לא ניתן להשתמש בדשבורד, ובלי חיבור ל-Google לא ניתן לראות ביקורות Google ולענות עליהן.

4. למה אנחנו משתמשים במידע
להפעלת השירות ולתמיכה בו, להצגת הביקורות והפניות לבעל העסק, לשליחת תגובת בעל העסק ללקוח שהשאיר אימייל, לשליחת הודעות שירות, לאבטחה ולמניעת שימוש לרעה, ולעמידה בדרישות החוק.

5. מידע מ-Google
אנחנו משתמשים בהרשאה business.manage רק כדי להציג לבעל העסק את הביקורות על הסניפים שהוא מנהל, ולפרסם תגובה של בעל העסק לביקורת, רק אחרי שבעל העסק אישר אותה.
השימוש וההעברה של מידע שמתקבל מ-Google APIs עומדים ב-Google API Services User Data Policy, כולל דרישות ה-Limited Use.
אנחנו לא מוכרים מידע מ-Google, לא משתמשים בו לפרסום או לבניית פרופילים, לא משתמשים בו לאימון מודלים של בינה מלאכותית, ולא מעבירים אותו לצד שלישי, למעט הספקים שבסעיף 7 ולצורך הפעלת השירות בלבד.
עובדים שלנו לא קוראים את המידע הזה, אלא בהסכמת בעל העסק (למשל בפניית תמיכה), לצורכי אבטחה, או כשהחוק מחייב.
ביקורות מ-Google נשמרות אצלנו לכל היותר 30 יום ומתעדכנות מ-Google באופן קבוע.

6. טיוטות תגובה בעזרת AI
כשבעל העסק מבקש "הצע תגובה עם AI", טקסט הביקורת, הדירוג, שם העסק והשם הפרטי של כותב הביקורת נשלחים ל-${B.aiProvider} כדי לנסח טיוטה. לפי תנאי הספק, מידע שנשלח דרך ה-API שלו אינו משמש לאימון מודלים.
הטיוטה מוצגת לבעל העסק בלבד, ושום תגובה לא מתפרסמת בלי אישור של אדם. טיוטות AI עלולות להכיל טעויות, ובעל העסק אחראי לבדוק אותן.

7. ספקים שמעבדים מידע עבורנו
אחסון ומסד נתונים (Supabase), אירוח האתר (Vercel), שליחת אימייל, וספק ה-AI שבסעיף 6. הספקים מקבלים רק את המידע שנדרש לשירות שהם נותנים.
חלק מהספקים מאחסנים מידע בשרתים מחוץ לישראל, כולל בארצות הברית ובאיחוד האירופי. ההעברה נעשית בהתאם לתקנות הגנת הפרטיות (העברת מידע אל מאגרי מידע שמחוץ לגבולות המדינה).
נמסור מידע לרשויות רק כשהחוק מחייב.

8. שמירה ומחיקה
• ביקורות Google: עד 30 יום, ונמחקות מיד כשמנתקים את חשבון Google.
• ניתוק Google מהדשבורד מבטל את ההרשאה גם אצל Google. אפשר גם לבטל אותה בכל רגע ב-myaccount.google.com/permissions.
• פרטי חשבון, פניות פרטיות ונתוני שימוש: כל עוד החשבון פעיל, ועד 90 יום אחרי סגירתו, אלא אם החוק מחייב לשמור יותר.
• למחיקת החשבון וכל המידע שלו פנו אל ${B.email}.

9. הזכויות שלכם
לפי חוק הגנת הפרטיות, התשמ"א-1981, אפשר לבקש לעיין במידע עליכם, לתקן אותו או למחוק אותו, ולבקש להסיר אתכם מרשימת דיוור. פנו אל ${B.email} ונענה תוך 30 יום.
אם לא קיבלתם מענה מספק, אפשר לפנות לרשות להגנת הפרטיות.

10. אבטחה
אנחנו נוקטים אמצעים סבירים לאבטחת המידע, לפי תקנות הגנת הפרטיות (אבטחת מידע). הגישה למידע מוגבלת לבעל העסק ולמשתמשים שהוא הרשה. ההתחברות ל-Google נעשית דרך OAuth, ואנחנו לא רואים את סיסמת Google שלכם.`

export const PRIVACY_EN = `${B.brand} is operated by ${B.legalName} (${B.companyId}), ${B.address}. Privacy contact: ${B.email}.

Our role: for the business's customers (people who scan the QR code, send feedback, or write reviews) the business is the owner of the data and we process it on its behalf.

What we collect: account details of the business owner and invited users; business and branch details; Google Business Profile data, only after the owner connects their Google account (locations, reviews including the reviewer's public name and photo, and owner replies); private feedback customers send through the QR page; contact form messages; QR scans, clicks, and the cookies needed for sign-in. We do not use advertising cookies.

Google user data: we use the business.manage scope only to show owners the reviews of the locations they manage and to post an owner's reply after the owner approves it. ${B.brand}'s use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements. We do not sell Google user data, use it for advertising or profiling, or use it to train AI models, and we do not transfer it to third parties except the processors listed below, as needed to provide the service. Our staff do not read this data unless the owner agrees (for example in a support request), for security purposes, or where the law requires it. Google review content is stored for no more than 30 days and refreshed from Google.

AI drafts: when an owner asks for an AI draft, the review text, rating, business name and the reviewer's first name are sent to ${B.aiProvider} to write a draft. Under the provider's terms, data sent through its API is not used to train models. No reply is posted without a person approving it.

Processors: Supabase (database), Vercel (hosting), an email provider, and the AI provider above. Some of them store data outside Israel, including in the United States and the European Union.

Retention and deletion: Google reviews are kept for up to 30 days and deleted as soon as Google is disconnected; disconnecting also revokes our access at Google, and access can be revoked at any time at myaccount.google.com/permissions. Account data is kept while the account is active and up to 90 days after it closes, unless the law requires longer. To access, correct or delete your data, email ${B.email}; we respond within 30 days.`

export const TERMS_HE = `תנאים אלה חלים על השימוש ב-${B.brand} (להלן "השירות"), המופעל על ידי ${B.legalName}, ${B.companyId} (להלן "אנחנו"). השירות מיועד לעסקים. שימוש בשירות מהווה הסכמה לתנאים אלה ולמדיניות הפרטיות.

1. השירות
השירות מרכז ביקורות על העסק והסניפים שלו, מאפשר לנסח תגובות בעזרת AI ולפרסם אותן אחרי אישור, ומספק דף QR/NFC שבו לקוחות יכולים לכתוב ביקורת או לפנות לעסק.

2. חשבון והרשאות
• בעל העסק מצהיר שהוא הבעלים או מנהל מורשה של פרופילי Google Business שהוא מחבר, ושיש לו הרשאה לענות לביקורות בשם העסק.
• בעל העסק אחראי למשתמשים שהוא מזמין, לשמירת פרטי ההתחברות, ולכל פעולה שנעשית בחשבון.
• השימוש בפלטפורמות צד שלישי (כמו Google) כפוף גם לתנאים של אותן פלטפורמות.

3. תגובות ותוכן
• בעל העסק אחראי לכל תגובה שהוא מאשר ומפרסם, כולל טיוטות שנוסחו בעזרת AI. טיוטות AI עלולות להיות לא מדויקות ויש לבדוק אותן לפני אישור.
• התגובות חייבות לעמוד בדין ובמדיניות התוכן של Google: בלי לשון הרע, בלי פרטים אישיים של לקוחות, ובלי תוכן פוגעני.
• התוכן של העסק שייך לעסק. העסק מרשה לנו להשתמש בו רק כדי להפעיל עבורו את השירות.

4. בקשת ביקורות
אסור להשתמש בשירות כדי לסנן לקוחות לפי שביעות רצון, להציע תמורה על ביקורת, לכתוב ביקורות מזויפות או להתחזות ללקוח. כל לקוח שסורק את קוד ה-QR רואה את אותן אפשרויות.

5. מידע על לקוחות העסק
לגבי מידע על לקוחות העסק, העסק הוא בעל המידע ואנחנו מעבדים אותו עבורו. העסק אחראי לכך שיש לו בסיס חוקי לאיסוף המידע. עסק שצריך הסכם עיבוד מידע מפורט יכול לבקש אותו מאיתנו.

6. תשלום
המחיר ותנאי התשלום נקבעים בהצעה שנשלחת לעסק. אפשר להפסיק את השירות בהודעה מראש של 30 יום.

7. השעיה וסיום
• העסק יכול לנתק את חשבון Google ולסגור את החשבון בכל רגע. נמחק את המידע לפי מדיניות הפרטיות.
• אנחנו רשאים להשעות או לסגור חשבון שמפר את התנאים, את הדין או את מדיניות Google, ובמקרה של אי-תשלום, אחרי התראה סבירה (אלא אם נדרשת פעולה מיידית למניעת נזק).

8. אחריות
• השירות ניתן כמות שהוא (AS IS). איננו מתחייבים שהשירות יפעל בלי הפסקות או תקלות.
• איננו אחראים לשינויים, להגבלות או להפסקות בשירותים של Google ושל פלטפורמות אחרות, או להחלטות שלהן לגבי ביקורות.
• ככל שהחוק מתיר, האחריות הכוללת שלנו מוגבלת לסכום ששולם לנו עבור השירות ב-12 החודשים שלפני האירוע, ואיננו אחראים לנזק עקיף או לאובדן רווחים.

9. דין ושיפוט
על תנאים אלה חל הדין הישראלי בלבד. סמכות השיפוט הבלעדית נתונה לבתי המשפט המוסמכים במחוז מרכז.

יצירת קשר: ${B.email}`
