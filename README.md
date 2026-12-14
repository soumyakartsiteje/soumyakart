# Sunrise Public School website

Files: `index.html` (website), `api/` (login, students, staff, documents, applications), `server.js` (same API ko Node par chalata hai), `package.json`.

## Kaun kya kar sakta hai
- **Admin:** principal aur teachers ke account banata/hatata hai, students ke login banata hai, admission applications dekhta hai, sab documents upload/delete karta hai.
- **Principal:** students ke login banata hai, kisi bhi student ka document upload ya delete karta hai.
- **Teacher:** students ki list dekhta hai, documents upload karta hai, sirf apne upload kiye documents delete karta hai.
- **Student:** sirf apne documents (marksheet, admit card, report card, fee receipt, certificate) dekhta aur download karta hai.

Staff login: floating "Staff login" button. Upload limit: har file PDF, JPG ya PNG, 500 KB tak.

## Vercel par host karna (index.html + api folder)
1. Poora folder upload karein.
2. Environment Variables: `ADMIN_USER`, `ADMIN_PASS`, `SECRET` (SECRET koi lamba random text).
3. Storage mein Upstash Redis banakar project se jodein. Iske bina data permanent save nahi hota, aur documents thodi der baad mit jaate hain.
4. Redeploy karein. Check: `https://aapki-site.vercel.app/api/health` par `{"ok":true}` aana chahiye.

## Render / Railway / apne server par
Node 18+. Start command `node server.js`. Environment variables: `ADMIN_USER`, `ADMIN_PASS`, `SECRET`.
Data `data.json` mein save hota hai (documents bhi). Free hosts par ye file restart par mit sakti hai, isliye persistent disk lagayein aur `DATA_FILE=/disk/data.json` set karein.

Windows par local test:
    $env:ADMIN_USER="rohitsingh"; $env:ADMIN_PASS="apna-password"; $env:SECRET="koi-lamba-random-text"; node server.js
Phir http://localhost:3000 kholein.

## Website alag, API alag
API wali service par `ALLOWED_ORIGIN=https://aapki-website.com` set karein, aur `index.html` mein `var API=''` ko API ke address se badlein.

## Demo mode
Bina API ke (double-click, preview, static host) page Demo mode mein chalta hai, upar laal patti dikhti hai. Sab data sirf usi browser mein rehta hai, school ko kuch nahi pahunchta. Pehla admin login hi us browser ka admin ban jaata hai.
