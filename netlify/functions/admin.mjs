import { createHash, timingSafeEqual } from "node:crypto";
import { getDatabase } from "@netlify/database";

const empreinte = (t) => createHash("sha256").update(t).digest();
const json = (corps, status = 200) =>
  Response.json(corps, { status, headers: { "Cache-Control": "no-store" } });

// Liste des tirages, réservée à qui connaît le code (variable ADMIN_CODE)
export default async (req) => {
  const attendu = process.env.ADMIN_CODE;
  if (!attendu) return json({ erreur: "Le code n'est pas encore configuré." }, 503);
  let d;
  try { d = await req.json(); } catch { d = null; }
  if (!timingSafeEqual(empreinte(String(d?.code ?? "")), empreinte(attendu))) return json({ erreur: "Code incorrect." }, 401);
  const avant = Number.isSafeInteger(d.avant) && d.avant > 0 ? d.avant : Number.MAX_SAFE_INTEGER;
  try {
    const db = getDatabase();
    const lignes = await db.sql`SELECT id::int AS id, cree_le, saint, pour, appareil, intention FROM tirages WHERE id < ${avant} ORDER BY id DESC LIMIT 500`;
    const [total] = await db.sql`SELECT count(*)::int AS tous, (count(*) FILTER (WHERE pour = 'proche'))::int AS proches, count(intention)::int AS intentions,
      (count(*) FILTER (WHERE (cree_le AT TIME ZONE 'Africa/Porto-Novo')::date = (now() AT TIME ZONE 'Africa/Porto-Novo')::date))::int AS jour FROM tirages`;
    const saints = await db.sql`SELECT saint, count(*)::int AS n FROM tirages GROUP BY saint ORDER BY n DESC, saint LIMIT 5`;
    return json({ lignes, total, saints });
  } catch (e) {
    console.error("Lecture impossible :", e);
    return json({ erreur: "La base de données ne répond pas. Réessayez dans un instant." }, 500);
  }
};

export const config = {
  path: "/api/admin",
  method: "POST",
  rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
