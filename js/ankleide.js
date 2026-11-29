/* Joum 4D Build – Ankleide / Kleiderzimmer: nur Schränke, offene Ankleide-Systeme und Hängeregale/Kleiderstangen.
   Keine Betten, Sofas, Tische oder Wohn-Deko. Eigene Ideen (U-Form, Boutique offen, Schrankwand, Insel, nur Hängeregale). */
const ANK = [
  ['Kleiderschrank Drehtüren', 'Möbel', 150, 60, 236, 'Türen brauchen ca. 60 cm Platz zum Öffnen.', 400, 2500],
  ['Schiebetürenschrank', 'Möbel', 200, 65, 236, 'Ideal für schmale Ankleiden – kein Platz für Türflügel nötig.', 500, 3000],
  ['Eckkleiderschrank', 'Möbel', 110, 110, 236, 'Nutzt die Ecke voll aus.', 350, 1500],
  ['Ankleide-System offen (Stangen + Böden)', 'Möbel', 150, 50, 220, 'An der Wand verschraubt, frei kombinierbar.', 250, 1800],
  ['Kleiderstange an der Wand', 'Möbel', 120, 55, 200, 'Lange Kleidung: Stange auf ca. 1,70–1,80 m.', 60, 300],
  ['Kleiderstange doppelt (Hemden & Hosen)', 'Möbel', 100, 55, 210, 'Zwei Stangen übereinander (ca. 1,00 und 2,00 m) – doppelte Hängefläche.', 80, 400],
  ['Hängeregal an der Decke', 'Möbel', 120, 50, 250, 'Nur in tragfähige Decke dübeln (Beton/Balken), nicht in Rigips.', 120, 600],
  ['Kleiderständer freistehend', 'Möbel', 120, 45, 165, 'Flexibel, ohne Bohren.', 40, 250],
  ['Schuhregal', 'Möbel', 80, 35, 120, 'Schräge Böden zeigen die Schuhe.', 60, 400],
  ['Schubladenschrank (Wäsche)', 'Möbel', 60, 50, 80, 'Für Unterwäsche, Socken, Pullover.', 120, 600],
  ['Ankleide-Insel (Schubladenschrank)', 'Möbel', 120, 60, 90, 'Erst ab ca. 2,5 m Raumbreite – rundum 70 cm Laufweg.', 500, 2500],
  ['Hut- & Taschenregal', 'Möbel', 120, 35, 40, 'Oben über der Kleiderstange.', 50, 250],
  ['Ganzkörperspiegel', 'Deko', 60, 3, 180, 'Optional – auch als Spiegeltür am Schrank.', 60, 300],
  ['LED-Leiste in Schränken', 'Licht', 200, 3, 3, 'Mit Bewegungsmelder – Licht an beim Öffnen.', 40, 200]
];
MK['Ankleide'] = ANK;
ANK.forEach((x) => { const sp = x.slice(0, 6); EXTRA_SPECS[x[0]] = sp; MK_ALLE.push({ kat: 'Ankleide', spec: sp, preis: [x[6], x[7]] }); PREISE.unshift([new RegExp('^' + x[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'), x[6], x[7]]); });
MK_FUER.ankl = ['Ankleide', 'Regale', 'Licht & Deko'];
const RA_ANK = raumArt;
raumArt = function (id) { return id === 'ankleide' ? 'ankl' : RA_ANK(id); };
RAUM_VERBOTEN.ankleide = /Bett|Sofa|Couch|Sessel|Tisch|Stuhl|Hocker|Nachttisch|Fernseher|TV|Vitrine|Pflanze|Teppich|Bild|Lichterkette|Korb|Bodenvase|Stehleuchte|Vorhang|Gardine|Kissen|Bücher/;
if (typeof DEKO_AUTO !== 'undefined') DEKO_AUTO.ankl = [[], [], []];
const AR = (n) => ANK.find((x) => x[0] === n).slice(0, 6);
const ANK_K = {
  a_u: ['U-Form rundum', 'Schränke und offene Stangen an drei Wänden, Mitte frei zum Anziehen – die klassische begehbare Ankleide.', ['Kleiderschrank Drehtüren', 'Ankleide-System offen (Stangen + Böden)', 'Kleiderstange doppelt (Hemden & Hosen)', 'Schuhregal', 'LED-Leiste in Schränken']],
  a_offen: ['Offen wie eine Boutique', 'Nur offene Systeme: alles auf einen Blick, Hängeregal an der Decke, Schuhe im Regal.', ['Ankleide-System offen (Stangen + Böden)', 'Kleiderstange an der Wand', 'Hängeregal an der Decke', 'Schuhregal']],
  a_zeile: ['Schrankwand an einer Seite', 'Für schmale Ankleiden: Schiebetüren an der langen Wand, gegenüber bleibt der Laufweg frei.', ['Schiebetürenschrank', 'Schubladenschrank (Wäsche)', 'Kleiderstange an der Wand', 'LED-Leiste in Schränken']],
  a_insel: ['Mit Ankleide-Insel', 'Schränke an den Wänden, in der Mitte eine Insel mit Schubladen für Wäsche und Schmuck.', ['Kleiderschrank Drehtüren', 'Eckkleiderschrank', 'Ankleide-System offen (Stangen + Böden)', 'Ankleide-Insel (Schubladenschrank)', 'Schuhregal']],
  a_haengend: ['Nur Hängeregale (günstig)', 'Ohne Schränke: Deckenhängeregal, Wandstangen und ein Kleiderständer – schnell aufgebaut, wenig Kosten.', ['Hängeregal an der Decke', 'Kleiderstange an der Wand', 'Kleiderstange doppelt (Hemden & Hosen)', 'Kleiderständer freistehend', 'Schuhregal']]
};
const ANK_KEYS = Object.keys(ANK_K);
Object.entries(ANK_K).forEach(([k, [t, u, teile]]) => {
  KONZEPT_TEXT[k] = [t, u];
  SONDER_KONZEPT[k] = (o, liste) => {
    // eigene Wünsche (über ＋) bleiben, sofern es Schränke/Regale/Stangen sind; alles andere ersetzt die Idee
    const eigen = (losStatus(o).eigene || []).filter((x) => /[Ss]chrank|Regal|Stange|Ständer|Ankleide|Spiegel|Schublade/.test(x[0]) && !ANK.some((a) => a[0] === x[0]));
    const licht = liste.filter((x) => ebene(x[0]) !== 'boden' && !RAUM_VERBOTEN.ankleide.test(x[0]));
    return { vor: [], rest: teile.map(AR).concat(eigen, licht.filter((x) => !teile.includes(x[0]))) };
  };
});
