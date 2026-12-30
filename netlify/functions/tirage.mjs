import { getDatabase } from "@netlify/database";

const SAINTS = new Set([
  "Sainte Thérèse de Lisieux",
  "Saint Joseph",
  "Sainte Joséphine Bakhita",
  "Saint Augustin",
  "Sainte Monique",
  "Saint Charles Lwanga",
  "Saintes Perpétue et Félicité",
  "Saint Cyprien",
  "Saint François d’Assise",
  "Sainte Claire d’Assise",
  "Saint Antoine de Padoue",
  "Sainte Rita",
  "Saint Padre Pio",
  "Saint Jean-Paul II",
  "Sainte Teresa de Calcutta",
  "Saint Michel Archange",
  "Saint Benoît",
  "Saint Ignace de Loyola",
  "Saint François Xavier",
  "Sainte Catherine de Sienne",
  "Saint Jean Bosco",
  "Saint Pierre",
  "Saint Paul",
  "Saint Jean l’Évangéliste",
  "Sainte Marie-Madeleine",
  "Saint Jean-Baptiste",
  "Saint Maximilien Kolbe",
  "Sainte Faustine",
  "Saint Vincent de Paul",
  "Saint Jean-Marie Vianney",
  "Sainte Élisabeth de la Trinité",
  "Saint Dominique",
  "Sainte Thérèse d’Avila",
  "Saint Jean de la Croix",
  "Saint Carlo Acutis",
  "Saint Martin de Porrès",
  "Saint François de Sales"
]);

// Enregistre un tirage : saint, destinataire et modèle d'appareil.
// La page prévient, sous le champ, que l'intention sera lue par un intercesseur.
// L'adresse IP n'est jamais stockée.
export default async (req) => {
  let d;
  try { d = await req.json(); } catch { return new Response("Requête invalide", { status: 400 }); }
  const appareil = String(d?.appareil ?? "").replace(/[^\p{L}\p{N} ._()+\/-]/gu, "").trim().slice(0, 80) || "Appareil inconnu";
  if (!SAINTS.has(d?.saint) || !["soi", "proche"].includes(d?.pour)) return new Response("Requête invalide", { status: 400 });
  const intention = d.pour === "soi" && typeof d.intention === "string" ? d.intention.replace(/\0/g, "").trim().slice(0, 240) || null : null;
  try {
    await getDatabase().sql`INSERT INTO tirages (saint, pour, appareil, intention) VALUES (${d.saint}, ${d.pour}, ${appareil}, ${intention})`;
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error("Tirage non enregistré :", e);
    return new Response("Enregistrement impossible", { status: 500 });
  }
};

export const config = {
  path: "/api/tirage",
  method: "POST",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
