import { createHash, timingSafeEqual } from "node:crypto";

const empreinte = (t) => createHash("sha256").update(t).digest();
const json = (corps, status = 200) => Response.json(corps, { status, headers: { "Cache-Control": "no-store" } });

// Cloudflare Pages : liste des tirages, réservée à qui connaît le code (secret ADMIN_CODE)
export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_CODE) return json({ erreur: "Le code n'est pas encore configuré." }, 503);
  let d;
  try { d = await request.json(); } catch { d = null; }
  if (!timingSafeEqual(empreinte(String(d?.code ?? "")), empreinte(env.ADMIN_CODE))) return json({ erreur: "Code incorrect." }, 401);
  const avant = Number.isSafeInteger(d.avant) && d.avant > 0 ? d.avant : Number.MAX_SAFE_INTEGER;
  try {
    const [lignes, total, saints] = await env.DB.batch([
      env.DB.prepare("SELECT id, cree_le, saint, pour, appareil, intention FROM tirages WHERE id < ? ORDER BY id DESC LIMIT 500").bind(avant),
      // Bénin : UTC+1 toute l'année
      env.DB.prepare("SELECT count(*) AS tous, count(CASE WHEN pour = 'proche' THEN 1 END) AS proches, count(intention) AS intentions, count(CASE WHEN date(cree_le, '+1 hour') = date('now', '+1 hour') THEN 1 END) AS jour FROM tirages"),
      env.DB.prepare("SELECT saint, count(*) AS n FROM tirages GROUP BY saint ORDER BY n DESC, saint LIMIT 5"),
    ]);
    return json({ lignes: lignes.results, total: total.results[0], saints: saints.results });
  } catch (e) {
    console.error("Lecture impossible :", e);
    return json({ erreur: "La base de données ne répond pas. Réessayez dans un instant." }, 500);
  }
}
