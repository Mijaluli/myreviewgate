# myReviewGate — CLAUDE.md

## מה הפרויקט
SaaS לניהול ביקורות Google Business. עסקים מחברים את חשבון Google Business שלהם, מקבלים התראות על ביקורות חדשות, ומגיבים עם AI בלחיצה אחת.

## Stack
- Next.js 14 App Router
- Supabase (Auth + DB) — `@supabase/auth-helpers-nextjs`
- Tailwind CSS
- Google Business Profile API
- Vercel (פרסום)

## אבטחה — חשוב מאוד
- `.env` מכיל credentials אמיתיים — לעולם לא ל-commit
- `SUPABASE_SERVICE_ROLE_KEY` — רק בצד שרת (API routes), לעולם לא client-side
- `svc()` מ-`lib/google.js` = supabase עם service role — רק בשרת

## ארכיטקטורה — טבלאות מרכזיות
- `stores` — חנויות (עסקים). `status: 'approved'` = פעיל. `type: 'chain'` = ריבוי סניפים
- `google_oauth_tokens` — טוקנים של Google Business לחנות פעילה
- `pending_google_tokens` — טוקן זמני לפני שנוצרה החנות (refresh_token nullable)
- `profiles` — משתמשים. `role: 'super_admin'` | `location_id` למנהל סניף

## זרימת הרשמה (Google בלבד)
1. ניווט "הירשם" → `/register` → counter בחירת סניפים → Google OAuth
2. CTA מהמחשבון → `/register?from=pricing` → ישר Google OAuth (branches כבר ב-localStorage)
3. לאחר OAuth → `/auth/callback` → שמירת טוקן ב-`pending_google_tokens` → `/register?google=1`
4. בחירת עסק מרשימת Google API → שלב סגנון (טון + חתימה) → יצירת store (status: approved)

## Google API
- `lib/google.js` — `listAllLocations(accessToken)` — readMask כולל `metadata` לקבלת `newReviewUri`
- Google שולח `refresh_token` רק בהסכמה ראשונה — `pending_google_tokens.refresh_token` הוא nullable

## תמחור
- 1-2 עסקים: ₪130/עסק/חודש
- 3+ עסקים: ₪99/עסק/חודש
- אין ימי ניסיון — ביטול בכל עת

## כללי עבודה
- **פירוק למשימות תמיד** — לפני כל עבודה לפרק למשימות ממוספרות ולהציג למשתמש
- **אישור לפני העלאה** — לעולם לא לעשות git push בלי שהמשתמש ראה ואישר
- **הצגה לפני ביצוע** — לפני שינויים משמעותיים לתאר מה עומד לקרות
- לא לשנות קבצים שלא התבקשו
- לא להוסיף comments מיותרים לקוד
- כשמשהו לא עובד — לבדוק logs לפני שמנחשים
- לרוץ מחדש את הסרבר המקומי בעצמי כשצריך — לא לבקש מהמשתמש
