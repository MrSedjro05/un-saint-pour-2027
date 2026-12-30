import { SAINTS } from "../../serveur/saints.mjs";

// Cloudflare Pages : enregistre un tirage (saint, destinataire, modèle d'appareil, intention).
// L'intention est lue par un intercesseur, qui prie pour elle. L'adresse IP n'est jamais stockée.
export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch { return new Response("Requête invalide", { status: 400 }); }
  const appareil = String(d?.appareil ?? "").replace(/[^\p{L}\p{N} ._()+\/-]/gu, "").trim().slice(0, 80) || "Appareil inconnu";
  if (!SAINTS.has(d?.saint) || !["soi", "proche"].includes(d?.pour)) return new Response("Requête invalide", { status: 400 });
  const intention = d.pour === "soi" && typeof d.intention === "string" ? d.intention.replace(/\0/g, "").trim().slice(0, 240) || null : null;
  try {
    await env.DB.prepare("INSERT INTO tirages (saint, pour, appareil, intention) VALUES (?, ?, ?, ?)").bind(d.saint, d.pour, appareil, intention).run();
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error("Tirage non enregistré :", e);
    return new Response("Enregistrement impossible", { status: 500 });
  }
}
