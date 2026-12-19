// Окремі запити для розділу 4.0 звіту.
// Запуск: node --env-file=.dev.vars report_requests.mjs <адреса API> > out_requests.txt
const BASE = process.argv[2];
const TOKEN = process.env.ADMIN_TOKEN;
if (!BASE || !TOKEN) { console.error("потрібні адреса API й ADMIN_TOKEN у .dev.vars"); process.exit(1); }

async function show(title, path, init = {}) {
  const r = await fetch(BASE + path, init);
  const h = (n) => r.headers.get(n) ?? "-";
  console.log(`# ${title}`);
  console.log(`${init.method ?? "GET"} ${path}`);
  console.log(`${r.status} cache-control: ${h("cache-control")} x-read-count: ${h("x-read-count")}`);
  console.log(await r.text());
  console.log("");
  return r;
}

const first = await fetch(`${BASE}/api/medicines?form=${encodeURIComponent("таблетки")}&expires_before=2027-12-31`);
const firstBody = await first.json();
const id = firstBody.items[0].id;
const f = encodeURIComponent("таблетки");

await show("запит 1, перша сторінка", `/api/medicines?form=${f}&expires_before=2027-12-31`);
await show("запит 1, друга сторінка (offset з next_offset першої)", `/api/medicines?form=${f}&expires_before=2027-12-31&offset=${firstBody.next_offset}`);
await show("запит 2", "/api/medicines/stats?stock_below=100");
await show(`запит 3 (id=${id} з відповіді запиту 1)`, `/api/medicines/${id}/sales?from=2026-01-01&to=2026-12-31`);
await show("запис без токена: очікується 401", "/api/medicines", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
await show("поле не того типу (prescription рядком): очікується 400", "/api/medicines", {
  method: "POST",
  headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
  body: JSON.stringify({ name: "x", form: "сироп", dose_mg: 5, price: 10, prescription: "так", expires_on: "2028-01-01", stock: 1 }),
});
await show("неіснуючий препарат: очікується 404", "/api/medicines/999999");
await show("запит 1 без обов'язкових параметрів: очікується 400", "/api/medicines?limit=2");
await show("метод, якого в API немає: очікується 405", "/api/medicines/1", { method: "DELETE" });
