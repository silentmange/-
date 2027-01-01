export const passwordMinimum=6

export function screen(res,mode='email',error='',status=200){
 const enter=mode==='code',setup=mode==='setup',request=mode==='request'
 const title=request?'პირველი შესვლა ან პაროლის აღდგენა':enter?'შეამოწმე ელფოსტა':setup?'პაროლის დაყენება':mode==='logout'?'პანელიდან გამოხვედი':'პანელში შესვლა'
 const intro=request?'შეიყვანე მოწვევის ელფოსტა. გამოგიგზავნით კოდს, რომლითაც პირად პაროლს დააყენებ.':enter?'მოწვევის ელფოსტაზე მოსული რვანიშნა კოდი შეიყვანე 10 წუთში.':setup?`პაროლი უნდა შეიცავდეს მინიმუმ ${passwordMinimum} სიმბოლოს. გამოიყენე გრძელი და უნიკალური პაროლი. პაროლის შეცვლისას სხვა მოწყობილობებზე სესია დასრულდება.`:'თუ პირველად შემოდიხარ, ქვემოთ აირჩიე „პირველი შესვლა ან პაროლის აღდგენა“.'
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Referrer-Policy','same-origin')
 res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 res.status(status).end(`<!doctype html>
<html lang="ka"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Moarge Workflow</title><meta name="apple-mobile-web-app-title" content="Moarge Workflow">
<meta name="application-name" content="Moarge Workflow"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#0D1726">
<link rel="icon" type="image/png" sizes="64x64" href="/admin/moarge-workflow-64.png"><link rel="apple-touch-icon" sizes="180x180" href="/admin/moarge-admin-180.png">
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
.remember{display:flex;align-items:center;gap:10px;margin-bottom:16px;cursor:pointer}.remember input{accent-color:#1954ed;width:20px;height:20px;min-height:20px;margin:0;flex:none}.alternate{display:grid;gap:10px;border-top:1px solid #e1e7f2;margin-top:22px;padding-top:16px}summary{color:#1749cd;cursor:pointer;font-weight:650;line-height:1.6;padding:7px 0}.alternate p{font-size:14px;margin:8px 0 12px}details button{background:#e9efff;color:#133fbc}details button:hover{color:white}button{line-height:1.5}h1{margin-top:22px}main{min-width:0}input{min-width:0}/* MOARGE WHITE */body{background:#F5F7F9;color:#0D192B;--blue:#0D1726;--soft:#FFF8D6;--line:#DEE4EA;--muted:#465569}button.primary,.btn.primary,.primary{background:#FFDA17!important;color:#0D1726!important;border-color:#FFDA17!important}nav .active{background:#0D1726;color:white}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #645500;outline-offset:2px}</style></head><body><main>
<header><img alt="" width="56" height="56" src="/admin/moarge-admin-180.png">Moarge Workflow</header>
<h1>${title}</h1><p>${intro}</p>
${error?'<div role="alert">'+error+'</div>':''}
${request?`<form action="/admin/send-code" method="post"><label for="reset-address">ელფოსტა</label><input type="email" inputmode="email" name="email" id="reset-address" autocomplete="email" required maxlength="254" autocapitalize="none" spellcheck="false"><button>კოდის მიღება</button></form><aside><a href="/admin/login">პაროლით შესვლა</a></aside>`:enter?`<form action="/admin/verify-code" method="post"><input type="hidden" name="setup" value="yes"><label for="pin">ერთჯერადი კოდი</label><input autofocus required id="pin" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{8}" maxlength="8" placeholder="00000000"><button>დადასტურება</button></form>
<aside>კოდი არ მიგიღია? შეამოწმე არასასურველი წერილების საქაღალდე. ერთი წუთის შემდეგ შეგიძლია <a href="/admin/register">ახალი კოდის მოთხოვნა</a>.</aside>`:
`<form action="/admin/${setup?'set-password':'password'}" method="post">
${setup?'':'<label for="address">ელფოსტა</label><input required id="address" type="email" name="email" autocomplete="username" inputmode="email" maxlength="254" autocapitalize="none" spellcheck="false">'}
<label for="password">${setup?'ახალი პაროლი':'პაროლი'}</label><input required id="password" type="password" name="password" autocomplete="${setup?'new':'current'}-password" minlength="${passwordMinimum}" maxlength="256">
${setup?`<label for="repeat">გაიმეორე ახალი პაროლი</label><input required id="repeat" type="password" name="repeat" autocomplete="new-password" minlength="${passwordMinimum}" maxlength="256">`:''}
<label class="remember"><input type="checkbox" name="remember" value="yes">დამიმახსოვრე ამ მოწყობილობაზე 30 დღით</label>
<button type="submit">${setup?'შენახვა და შესვლა':'შესვლა'}</button></form>
${setup?'<aside><a href="/admin">ახლა პაროლის გარეშე გაგრძელება</a></aside>':`<details class="alternate" id="reset" ${request?'open':''}><summary>პირველი შესვლა ან პაროლის აღდგენა</summary><p>მიუთითე მოწვევის ელფოსტა. გამოგიგზავნით ერთჯერად კოდს, შემდეგ კი პაროლს დააყენებ.</p>
<form action="/admin/send-code" method="post"><label for="reset-address">ელფოსტა</label><input type="email" inputmode="email" name="email" id="reset-address" autocomplete="email" required maxlength="254" autocapitalize="none" spellcheck="false"><button>კოდის მიღება</button></form></details>`}`}
</main></body></html>`)
}
