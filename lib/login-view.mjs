// A public sign-in screen only. All private responses are authorized by the original staff registry.
export function screen(res,mode='email',error='',status=200){
 const enter=mode==='code',logout=mode==='logout'
 const title=enter?'შეამოწმე ელფოსტა':logout?'პანელიდან გამოხვედი':'პანელში შესვლა'
 const intro=enter?'თუ ამ ელფოსტას აქვს წვდომა, მიიღებ რვანიშნა კოდს. კოდი მოქმედებს 10 წუთი.':'მიუთითე ელფოსტა, რომლითაც მართვის პანელზე წვდომა გაქვს.'
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Referrer-Policy','same-origin')
 res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 res.status(status).end(`<!doctype html>
<html lang="ka"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Moarge Admin</title><meta name="apple-mobile-web-app-title" content="Moarge Admin">
<meta name="application-name" content="Moarge Admin"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#101c33">
<link rel="icon" href="/admin/moarge-admin-180.png"><link rel="apple-touch-icon" sizes="180x180" href="/admin/moarge-admin-180.png">
<link rel="manifest" href="/admin/app.webmanifest">
<style>
*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;min-height:100svh;background:#eff4fc;color:#111f3a;font:15px/1.6 system-ui,sans-serif;padding:clamp(14px,4vw,36px)}
main{width:min(100%,436px);padding:clamp(22px,5.8vw,38px);background:white;box-shadow:0 18px 55px #1b407612;border:1px solid #dfe7f5;border-radius:26px}
header{display:flex;gap:14px;align-items:center;font-size:20px;font-weight:750;letter-spacing:-.45px}header img{border-radius:15px}
h1{margin:32px 0 8px;line-height:1.4;font-size:clamp(22px,4.8vw,26px)}p{color:#53627c;margin:0 0 24px}
input,button{display:block;width:100%;font:inherit;border-radius:14px;min-height:54px;padding:13px 15px}
label{font-size:14px;font-weight:650}input{background:#fafcff;margin:8px 0 16px;font-size:16px;border:1px solid #b4c4dc;color:inherit}
input[name=code]{text-align:center;font:600 23px/1.3 ui-monospace,monospace;letter-spacing:.24em}
:focus-visible{outline:3px solid #8fb6ff;outline-offset:3px}
button{color:white;background:#2056e9;font-weight:650;border:0;cursor:pointer}button:hover,button:active{background:#1545cb}
a{color:#1749cd;text-decoration:none;font-weight:650}a:hover{text-decoration:underline}
aside{border-top:1px solid #e8edf5;margin-top:22px;padding-top:18px;color:#5a6880;font-size:13px}aside a{display:inline-block;margin-top:6px;padding:6px 0}
[role=alert]{margin:0 0 18px;background:#fff1f1;border-radius:10px;padding:10px 14px;color:#9a2433;font-size:14px}
@media(max-height:600px){body{align-items:start}h1{margin-top:15px}}
</style></head><body><main>
<header><img alt="" width="56" height="56" src="/admin/moarge-admin-180.png">Moarge Admin</header>
<h1>${title}</h1><p>${intro}</p>
${error?'<div role="alert">'+error+'</div>':''}
<form action="/admin/${enter?'verify-code':'send-code'}" method="post">
${enter?'<label for="pin">ერთჯერადი კოდი</label><input autofocus required id="pin" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{8}" maxlength="8" placeholder="00000000">':'<label for="address">ელფოსტა</label><input required id="address" type="email" name="email" autocomplete="username" inputmode="email" maxlength="254" autocapitalize="none" spellcheck="false" placeholder="name@example.com">'}
<button type="submit">${enter?'შესვლა':'კოდის მიღება'}</button></form>
<aside>${enter?'წერილი არ ჩანს? შეამოწმე არასასურველი წერილების საქაღალდე. ახალი კოდის მოთხოვნა შეგიძლია ერთ წუთში.<br><a href="/admin/login">ელფოსტის შეცვლა ან ახალი კოდის მიღება</a>':'წვდომის მისაღებად მიმართე MOARGE-ის ადმინისტრატორს.'}</aside>
</main></body></html>`)
}
