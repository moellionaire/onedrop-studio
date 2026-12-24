const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const clean = (v, max = 200) => String(v ?? "").trim().slice(0, max);
const validPhone = v => /^[+()0-9 .-]{7,30}$/.test(v);
function isAdmin(request, env) {
  const token = request.headers.get("authorization") || "";
  return !!env.ADMIN_TOKEN && token === `Bearer ${env.ADMIN_TOKEN}`;
}
export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: { "access-control-allow-methods": "GET,POST,PATCH,OPTIONS", "access-control-allow-headers": "content-type,authorization" } });
}
export async function onRequest(context) {
  const { request, env } = context;
  if (!env.DB) return json({ error: "Database is not configured." }, 503);
  const url = new URL(request.url);
  if (url.pathname.endsWith("/inventory")) {
    if (!isAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
    if (request.method === "GET") {
      const result = await env.DB.prepare("SELECT product_id,size,stock,updated_at FROM inventory ORDER BY product_id,size").all();
      return json({ inventory: result.results || [] });
    }
    if (request.method === "PUT") {
      let body; try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400); }
      if (!Array.isArray(body.inventory) || body.inventory.length > 100) return json({ error: "Invalid inventory payload." }, 400);
      const statements = [];
      for (const item of body.inventory) {
        const productId = clean(item.productId, 20), size = clean(item.size, 5).toUpperCase(), stock = Number(item.stock);
        if (!["OD-CT01","OD-CT02","OD-CT03"].includes(productId) || !["S","M","L","XL","2XL"].includes(size) || !Number.isInteger(stock) || stock < 0 || stock > 9999) return json({ error: "Invalid stock item." }, 400);
        statements.push(env.DB.prepare("INSERT INTO inventory(product_id,size,stock,updated_at) VALUES(?,?,?,strftime('%Y-%m-%dT%H:%M:%fZ','now')) ON CONFLICT(product_id,size) DO UPDATE SET stock=excluded.stock,updated_at=excluded.updated_at").bind(productId,size,stock));
      }
      if (statements.length) await env.DB.batch(statements);
      return json({ ok: true, updated: statements.length });
    }
    return json({ error: "Method not allowed." }, 405);
  }
  if (request.method === "POST" && url.pathname.endsWith("/orders")) {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400); }
    const customer = body.customer || {};
    const name = clean(customer.name, 90), phone = clean(customer.phone, 30);
    const city = clean(customer.city, 90), delivery = customer.delivery === "pickup" ? "pickup" : "courier";
    const address = delivery === "pickup" ? "" : clean(customer.address, 220);
    const payment = customer.payment === "transfer" ? "transfer" : "cash";
    const note = clean(customer.note, 180);
    if (!name || !validPhone(phone) || !city || (delivery === "courier" && !address)) return json({ error: "Please check the required customer details." }, 400);
    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) return json({ error: "Cart is empty or invalid." }, 400);
    const grouped = new Map();
    for (const item of body.items) {
      const productId = clean(item.productId, 20), size = clean(item.size, 5).toUpperCase();
      if (!["OD-CT01","OD-CT02","OD-CT03"].includes(productId) || !["S","M","L","XL","2XL"].includes(size)) return json({ error: "A product or size is invalid." }, 400);
      const key = productId + "|" + size;
      grouped.set(key, (grouped.get(key) || 0) + 1);
    }
    const ids = [...new Set([...grouped.keys()].map(key => key.split("|")[0]))];
    const placeholders = ids.map(() => "?").join(",");
    const products = await env.DB.prepare(`SELECT id, price_azn FROM products WHERE active=1 AND id IN (${placeholders})`).bind(...ids).all();
    const catalog = new Map((products.results || []).map(p => [p.id, p]));
    const keys = [...grouped.keys()];
    const inventoryResult = await env.DB.prepare("SELECT product_id,size,stock FROM inventory WHERE " + keys.map(() => "(product_id=? AND size=?)").join(" OR ")).bind(...keys.flatMap(key => key.split("|"))).all();
    const stockMap = new Map((inventoryResult.results || []).map(x => [x.product_id + "|" + x.size, x.stock]));
    let subtotal = 0;
    const items = [];
    for (const [key, quantity] of grouped) {
      const [productId, size] = key.split("|");
      const product = catalog.get(productId);
      if (!product) return json({ error: "A product is no longer available." }, 409);
      if ((stockMap.get(key) || 0) < quantity) return json({ error: "Bu ölçü hazırda stokda yoxdur: " + productId + " / " + size }, 409);
      subtotal += product.price_azn * quantity;
      items.push({ productId: product.id, size, quantity, unitPrice: product.price_azn });
    }
    const id = `OD-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
    try {
      await env.DB.prepare("INSERT INTO orders(id,customer_name,phone,city,delivery,address,payment,note,items_json,subtotal_azn,source) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id,name,phone,city,delivery,address,payment,note,JSON.stringify(items),subtotal,"website").run();
    } catch (error) {
      if (String(error?.message || error).includes("INSUFFICIENT_STOCK")) return json({ error: "Stok sifariş zamanı dəyişdi. Səbəti yenilə və yenidən yoxla." }, 409);
      throw error;
    }
    return json({ ok: true, orderId: id, subtotalAzn: subtotal, note: "Order recorded, pending confirmation." }, 201);
  }
  if (request.method === "GET" && url.pathname.endsWith("/orders")) {
    if (!isAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
    const status = clean(url.searchParams.get("status"),20);
    const result = status ? await env.DB.prepare("SELECT * FROM orders WHERE status=? ORDER BY created_at DESC LIMIT 200").bind(status).all() : await env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 200").all();
    return json({ orders: result.results || [] });
  }
  if (request.method === "PATCH" && url.pathname.endsWith("/orders")) {
    if (!isAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400); }
    const id = clean(body.id,60), status = clean(body.status,20);
    if (!id || !["new","confirmed","preparing","shipped","completed","cancelled"].includes(status)) return json({ error: "Invalid order or status." }, 400);
    const result = await env.DB.prepare("UPDATE orders SET status=? WHERE id=?").bind(status,id).run();
    if (!result.meta?.changes) return json({ error: "Order not found." },404);
    return json({ ok:true });
  }
  return json({ error: "Not found." },404);
}
