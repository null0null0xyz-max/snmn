/**
 * nomoonlight — Cloudflare Worker
 * Одностраничный адаптивный сайт, обслуживаемый целиком из воркера.
 * Роуты:
 *   /        — главная страница
 *   /health  — JSON-статус для проверки
 *   /api/*   — простой JSON API (пример: /api/info)
 * Всё остальное — 404.
 */

const HTML = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>nomoonlight — нет лунного света</title>
<meta name="description" content="nomoonlight — сайт о темноте, звёздах и ночи без лунного света. Сервис работает на Cloudflare Workers.">
<style>
:root{
  --bg:#06070d;
  --bg2:#0b0d18;
  --card:#101322;
  --line:#1e2338;
  --txt:#e8eaf2;
  --muted:#9aa3bf;
  --acc:#7dd3fc;
  --acc2:#c4b5fd;
  --glow:rgba(125,211,252,.12);
}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{
  font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif;
  background:
    radial-gradient(1100px 500px at 80% -10%,rgba(196,181,253,.10),transparent 60%),
    radial-gradient(900px 420px at 10% 10%,rgba(125,211,252,.08),transparent 55%),
    var(--bg);
  color:var(--txt);
  line-height:1.65;
  min-height:100vh;
}
.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
a{color:var(--acc);text-decoration:none}
a:hover{text-decoration:underline}

/* ---------- шапка ---------- */
header{
  position:sticky;top:0;z-index:10;
  background:rgba(6,7,13,.8);
  backdrop-filter:blur(10px);
  border-bottom:1px solid var(--line);
}
.nav{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 0;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:1.15rem;letter-spacing:.02em;color:var(--txt)}
.brand .dot{
  width:12px;height:12px;border-radius:50%;
  background:var(--acc);
  box-shadow:0 0 14px 3px var(--glow),0 0 30px 8px rgba(125,211,252,.25);
  animation:pulse 3s ease-in-out infinite;
}
@keyframes pulse{0%,100%{opacity:.6;transform:scale(1)}50%{opacity:1;transform:scale(1.25)}}
.nav-links{display:flex;gap:8px;flex-wrap:wrap}
.nav-links a{color:var(--muted);font-size:.95rem;padding:6px 12px;border-radius:8px;transition:color .2s,background .2s}
.nav-links a:hover{color:var(--txt);background:var(--bg2);text-decoration:none}

/* ---------- герой ---------- */
.hero{padding:clamp(60px,12vw,130px) 0 clamp(40px,8vw,80px);text-align:center}
.hero h1{
  font-size:clamp(2.1rem,8vw,4.4rem);
  line-height:1.12;
  letter-spacing:-.02em;
  background:linear-gradient(120deg,var(--txt) 30%,var(--acc) 70%,var(--acc2));
  -webkit-background-clip:text;background-clip:text;color:transparent;
}
.hero p.lead{max-width:640px;margin:18px auto 0;color:var(--muted);font-size:clamp(1rem,2.5vw,1.15rem)}
.btns{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin-top:32px}
.btn{
  display:inline-block;padding:13px 26px;border-radius:12px;font-weight:600;
  transition:transform .15s,box-shadow .2s,background .2s;border:1px solid transparent;
}
.btn:hover{text-decoration:none;transform:translateY(-2px)}
.btn-primary{background:linear-gradient(120deg,var(--acc),var(--acc2));color:#0a0c16;box-shadow:0 6px 24px rgba(125,211,252,.25)}
.btn-ghost{border-color:var(--line);color:var(--txt);background:rgba(16,19,34,.6)}
.btn-ghost:hover{border-color:var(--acc)}

/* звёздное поле */
.stars{position:relative;overflow:hidden}
.stars::before,.stars::after{
  content:"";position:absolute;inset:0;pointer-events:none;
  background-image:
    radial-gradient(1.5px 1.5px at 12% 22%,#fff9,transparent 60%),
    radial-gradient(1px 1px at 35% 68%,#fff7,transparent 60%),
    radial-gradient(1.6px 1.6px at 58% 18%,#fff8,transparent 60%),
    radial-gradient(1px 1px at 72% 44%,#fff6,transparent 60%),
    radial-gradient(1.3px 1.3px at 88% 72%,#fff8,transparent 60%),
    radial-gradient(1px 1px at 24% 84%,#fff5,transparent 60%),
    radial-gradient(1.4px 1.4px at 66% 88%,#fff7,transparent 60%),
    radial-gradient(1px 1px at 45% 33%,#fff5,transparent 60%);
  animation:twinkle 5s ease-in-out infinite alternate;
}
.stars::after{
  background-image:
    radial-gradient(1px 1px at 8% 55%,#fff5,transparent 60%),
    radial-gradient(1.2px 1.2px at 92% 25%,#fff7,transparent 60%),
    radial-gradient(1px 1px at 80% 85%,#fff4,transparent 60%);
  animation-delay:2.5s;
}
@keyframes twinkle{from{opacity:.35}to{opacity:.9}}

/* ---------- секции ---------- */
section{padding:clamp(44px,8vw,80px) 0}
h2{font-size:clamp(1.5rem,4.5vw,2.2rem);letter-spacing:-.01em;margin-bottom:10px}
.sub{color:var(--muted);max-width:620px;margin-bottom:34px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}
.card{
  background:linear-gradient(160deg,var(--card),var(--bg2));
  border:1px solid var(--line);border-radius:16px;padding:24px;
  transition:border-color .2s,transform .2s;
}
.card:hover{border-color:var(--acc);transform:translateY(-3px)}
.card h3{font-size:1.08rem;margin-bottom:8px}
.card p{color:var(--muted);font-size:.95rem}
.card .ico{
  font-size:1.5rem;display:inline-block;margin-bottom:10px;
  width:44px;height:44px;line-height:44px;text-align:center;
  border-radius:12px;background:var(--bg2);border:1px solid var(--line);
}

/* таблица */
.table-box{overflow-x:auto;border:1px solid var(--line);border-radius:14px;background:var(--bg2)}
table{width:100%;border-collapse:collapse;font-size:.95rem;min-width:480px}
th,td{padding:12px 16px;text-align:left;border-bottom:1px solid var(--line);white-space:nowrap}
th{color:var(--muted);font-weight:600;background:var(--card)}
tbody tr:last-child td{border-bottom:none}
tbody tr:hover{background:rgba(125,211,252,.05)}

/* FAQ */
details{border:1px solid var(--line);border-radius:12px;background:var(--bg2);margin-bottom:12px;overflow:hidden}
summary{padding:16px 20px;cursor:pointer;font-weight:600;list-style:none;display:flex;justify-content:space-between;align-items:center}
summary::after{content:"+";color:var(--acc);font-size:1.2rem}
details[open] summary::after{content:"–"}
details .a{padding:0 20px 16px;color:var(--muted)}

/* CTA */
.cta{
  text-align:center;padding:clamp(40px,8vw,72px) 24px;
  background:linear-gradient(160deg,var(--card),var(--bg2));
  border:1px solid var(--line);border-radius:20px;
}

/* ---------- футер ---------- */
footer{border-top:1px solid var(--line);margin-top:40px;padding:28px 0;color:var(--muted);font-size:.9rem}
.foot{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap}
.status{display:inline-flex;align-items:center;gap:8px}
.status .lamp{width:9px;height:9px;border-radius:50%;background:#4ade80;box-shadow:0 0 8px 2px rgba(74,222,128,.4)}

@media (max-width:640px){
  .nav{flex-direction:column;align-items:flex-start}
  .table-box{border-radius:12px}
}
</style>
</head>
<body class="stars">

<header>
  <div class="wrap nav">
    <span class="brand"><span class="dot"></span>nomoonlight</span>
    <nav class="nav-links">
      <a href="#about">О проекте</a>
      <a href="#features">Возможности</a>
      <a href="#specs">Характеристики</a>
      <a href="#faq">FAQ</a>
      <a href="/health">Статус</a>
    </nav>
  </div>
</header>

<div class="wrap hero">
  <h1>Ночь без лунного света</h1>
  <p class="lead">nomoonlight — когда луна не светит, в дело вступают звёзды.
  Сайт целиком обслуживается Cloudflare Worker: миллисекунды отклика,
  edge-сеть по всему миру, ноль серверов и ноль зависимостей.</p>
  <div class="btns">
    <a class="btn btn-primary" href="#about">Узнать больше</a>
    <a class="btn btn-ghost" href="/api/info">API воркера</a>
  </div>
</div>

<section id="about" class="wrap">
  <h2>О проекте</h2>
  <p class="sub">Каждый ответ этого сайта формируется прямо на edge-ноде Cloudflare,
  ближайшей к посетителю. Никакого отдельного хостинга и билд-шага.</p>
  <div class="grid">
    <div class="card">
      <span class="ico">✦</span>
      <h3>Один воркер — весь сайт</h3>
      <p>HTML, стили и логика роутинга живут в одном worker.js. Деплой занимает секунды, откат — ещё меньше.</p>
    </div>
    <div class="card">
      <span class="ico">⚡</span>
      <h3>Скорость edge</h3>
      <p>Ответ приходит из дата-центра, ближайшего к пользователю. Заголовок cf-latency это подтверждает.</p>
    </div>
    <div class="card">
      <span class="ico">◐</span>
      <h3>Тёмная тема по умолчанию</h3>
      <p>Никаких вспышек белого при загрузке: тёмная палитра зашита в сам CSS, без переключателя и FOUC.</p>
    </div>
  </div>
</section>

<section id="features" class="wrap">
  <h2>Возможности</h2>
  <p class="sub">Из коробки воркер умеет отвечать на несколько маршрутов — от HTML-страницы до JSON API.</p>
  <div class="grid">
    <div class="card">
      <span class="ico">/</span>
      <h3>Главная страница</h3>
      <p>Адаптивный лендинг с hero-блоком, карточками, таблицей и FAQ. Хорошо читается на телефоне и десктопе.</p>
    </div>
    <div class="card">
      <span class="ico">{ }</span>
      <h3>/health и /api/info</h3>
      <p>JSON-эндпоинты для мониторинга и интеграции: статус воркера, имя проекта, время ответа, дата релиза.</p>
    </div>
    <div class="card">
      <span class="ico">404</span>
      <h3>Аккуратный 404</h3>
      <p>Неизвестные маршруты возвращают осмысленную страницу со ссылкой обратно на главную.</p>
    </div>
    <div class="card">
      <span class="ico">↺</span>
      <h3>Готов к доработке</h3>
      <p>Роутер — обычный switch по pathname. Добавить новый маршрут можно в пару строк.</p>
    </div>
  </div>
</section>

<section id="specs" class="wrap">
  <h2>Характеристики</h2>
  <p class="sub">Технические параметры воркера и страницы.</p>
  <div class="table-box">
    <table>
      <thead>
        <tr><th>Параметр</th><th>Значение</th><th>Примечание</th></tr>
      </thead>
      <tbody>
        <tr><td>Платформа</td><td>Cloudflare Workers</td><td>edge-вычисления, 300+ городов</td></tr>
        <tr><td>Рантайм</td><td>V8 isolates</td><td>холодный старт ≈ 0 мс</td></tr>
        <tr><td>Зависимости</td><td>0</td><td>ни одного npm-пакета</td></tr>
        <tr><td>Размер бандла</td><td>&lt; 30 КБ</td><td>один файл worker.js</td></tr>
        <tr><td>Внешние запросы страницы</td><td>0</td><td>все стили инлайн, без CDN</td></tr>
        <tr><td>Кэширование</td><td>s-maxage=3600</td><td>HTML кэшируется на edge на час</td></tr>
        <tr><td>Адаптивность</td><td>375px → 4K</td><td>clamp() и grid auto-fit</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section id="faq" class="wrap">
  <h2>FAQ</h2>
  <p class="sub">Короткие ответы о том, как это работает.</p>
  <details>
    <summary>Что такое Cloudflare Worker?</summary>
    <div class="a">Это код, который Cloudflare запускает на своих edge-серверах в сотнях городов. Запрос пользователя обрабатывается в ближайшей точке сети, без классического происхождения-сервера.</div>
  </details>
  <details>
    <summary>Нужно ли покупать домен?</summary>
    <div class="a">Нет: после деплоя воркер сразу доступен по адресу вида nomoonlight.&lt;ваш-поддомен&gt;.workers.dev. Свой домен можно привязать позже в настройках Cloudflare.</div>
  </details>
  <details>
    <summary>Сколько это стоит?</summary>
    <div class="a">Бесплатный тариф Workers включает 100 000 запросов в сутки — для сайта этого более чем достаточно. Оплата нужна только при заметно больших объёмах трафика.</div>
  </details>
  <details>
    <summary>Как задеплоить изменения?</summary>
    <div class="a">Отредактируйте worker.js и выполните wrangler deploy. Новая версия вытесняет старую глобально за несколько секунд, откат — wrangler rollback.</div>
  </details>
</section>

<section class="wrap">
  <div class="cta">
    <h2>Готов посмотреть в темноту?</h2>
    <p class="sub" style="margin:0 auto 26px">Откройте <a href="/api/info">/api/info</a> — JSON ответит быстрее, чем луна взойдёт.</p>
    <a class="btn btn-primary" href="/">Обновить страницу</a>
  </div>
</section>

<footer>
  <div class="wrap foot">
    <span>© 2026 nomoonlight · работ на Cloudflare Workers</span>
    <span class="status"><span class="lamp"></span> все системы в норме</span>
  </div>
</footer>

</body>
</html>`;

const PAGE_404 = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 — nomoonlight</title>
<style>
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#06070d;color:#e8eaf2;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px}
h1{font-size:clamp(3rem,14vw,6rem);margin:0;letter-spacing:-.03em;background:linear-gradient(120deg,#7dd3fc,#c4b5fd);-webkit-background-clip:text;background-clip:text;color:transparent}
p{color:#9aa3bf;max-width:420px;margin:14px auto 28px}
a{display:inline-block;padding:12px 24px;border-radius:12px;background:linear-gradient(120deg,#7dd3fc,#c4b5fd);color:#0a0c16;font-weight:600;text-decoration:none}
</style>
</head>
<body>
<div>
<h1>404</h1>
<p>Луна сюда не светит — такой страницы нет на этом воркере.</p>
<a href="/">Вернуться на главную</a>
</div>
</body>
</html>`;

const jsonHeaders = { 'content-type': 'application/json; charset=utf-8' };

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/' || pathname === '/index.html') {
      return new Response(HTML, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'public, max-age=300, s-maxage=3600',
        },
      });
    }

    if (pathname === '/health') {
      return new Response(
        JSON.stringify({ status: 'ok', project: 'nomoonlight', time: new Date().toISOString() }),
        { headers: jsonHeaders }
      );
    }

    if (pathname === '/api/info') {
      return new Response(
        JSON.stringify(
          {
            project: 'nomoonlight',
            runtime: 'cloudflare-workers',
            version: '1.0.0',
            routes: ['/', '/health', '/api/info'],
            edge_city: request.cf && request.cf.city ? request.cf.city : null,
            time: new Date().toISOString(),
          },
          null,
          2
        ),
        { headers: jsonHeaders }
      );
    }

    return new Response(PAGE_404, {
      status: 404,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  },
};
