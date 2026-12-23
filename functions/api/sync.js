/* Godday Bible — 기기 간 동기화 (Cloudflare Pages Functions + D1)
 *
 * 필요한 설정: Pages 프로젝트 Settings > Bindings 에 D1 데이터베이스를 변수 이름 "DB" 로 연결
 * 표는 처음 요청할 때 자동으로 만들어진다.
 *
 * GET  /api/sync   헤더 X-Sync-Code      → { rev, data, updated }   (없으면 rev 0, data null)
 * PUT  /api/sync   헤더 X-Sync-Code, 본문 { rev, data }
 *                  → 200 { rev, updated }  /  409 { rev, data, updated } (다른 기기가 먼저 바꿨을 때)
 *
 * 동기화 코드는 그대로 저장하지 않고 SHA-256 해시로만 보관한다.
 */
const MAX_BYTES = 1900000;            // D1 한 행 최대 2MB보다 조금 작게
const CODE_RE = /^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

async function hashCode(code) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("godday-sync:" + code));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function ensureTable(db) {
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS sync (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL)"
  ).run();
}

async function readRow(db, id) {
  try {
    return await db.prepare("SELECT rev, data, updated FROM sync WHERE id = ?1").bind(id).first();
  } catch (e) {
    if (/no such table/i.test(String(e && e.message))) { await ensureTable(db); return null; }
    throw e;
  }
}

export async function onRequest(context) {
  const { request, env } = context;
  const db = env.DB;
  if (!db) return json({ error: "no-db", message: "D1 데이터베이스가 'DB' 이름으로 연결되지 않았습니다." }, 503);

  const code = (request.headers.get("X-Sync-Code") || "").trim().toUpperCase();
  if (!CODE_RE.test(code)) return json({ error: "bad-code", message: "동기화 코드 형식이 올바르지 않습니다." }, 400);
  const id = await hashCode(code);

  if (request.method === "GET") {
    const row = await readRow(db, id);
    if (!row) return json({ rev: 0, data: null, updated: 0 });
    return json({ rev: row.rev, data: JSON.parse(row.data), updated: row.updated });
  }

  if (request.method === "PUT") {
    const text = await request.text();
    if (text.length > MAX_BYTES) return json({ error: "too-big", message: "저장할 기록이 너무 큽니다 (약 1.9MB 초과)." }, 413);
    let body;
    try { body = JSON.parse(text); } catch (e) { return json({ error: "bad-json" }, 400); }
    const baseRev = Number(body.rev) || 0;
    const data = JSON.stringify(body.data ?? null);
    if (data.length > MAX_BYTES) return json({ error: "too-big" }, 413);
    const now = Date.now();

    const row = await readRow(db, id);
    if (!row) {
      if (baseRev !== 0) return json({ rev: 0, data: null, updated: 0 }, 409);
      try {
        await db.prepare("INSERT INTO sync (id, rev, data, updated) VALUES (?1, 1, ?2, ?3)").bind(id, data, now).run();
        return json({ rev: 1, updated: now });
      } catch (e) {
        const cur = await readRow(db, id);   // 다른 기기가 동시에 처음 저장한 경우
        return json(cur ? { rev: cur.rev, data: JSON.parse(cur.data), updated: cur.updated } : { rev: 0, data: null }, 409);
      }
    }
    if (row.rev !== baseRev) return json({ rev: row.rev, data: JSON.parse(row.data), updated: row.updated }, 409);
    const r = await db.prepare("UPDATE sync SET rev = rev + 1, data = ?1, updated = ?2 WHERE id = ?3 AND rev = ?4")
      .bind(data, now, id, baseRev).run();
    if (!r.meta || r.meta.changes !== 1) {
      const cur = await readRow(db, id);
      return json({ rev: cur.rev, data: JSON.parse(cur.data), updated: cur.updated }, 409);
    }
    return json({ rev: baseRev + 1, updated: now });
  }

  if (request.method === "DELETE") {
    try { await db.prepare("DELETE FROM sync WHERE id = ?1").bind(id).run(); } catch (e) {}
    return json({ ok: true });
  }

  return json({ error: "method" }, 405);
}
