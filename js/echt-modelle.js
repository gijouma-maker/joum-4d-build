/* Joum 4D Build – echte 3D-Möbelmodelle statt Klötzchen (kostenlos, freie Lizenzen).
   Quelle: Khronos glTF Sample Assets (Modelle von Wayfair u. a.), Texturen auf 1024 px WebP verkleinert.
   Lizenzen: GlamVelvetSofa, ChairDamaskPurplegold, AnisotropyBarnLamp: CC BY 4.0 (© Wayfair LLC / Khronos) ·
   SheenChair, GlassVaseFlowers: CC0 · SheenWoodLeatherSofa, DiffuseTransmissionPlant: CC BY 4.0 / CC0 (siehe Einstellungen → Lizenzen).
   Das Klötzchen-Modell erscheint sofort, das echte Modell wird bei Bedarf nachgeladen und ersetzt es (Datei bleibt im Cache). */
const ECHT = [
  [/Ledersofa|Sofa Leder|Chesterfield/, 'SheenWoodLeatherSofa'],
  [/^(Sofa|Couch(?!tisch)|Ecksofa|Schlafsofa|Sofa \d)/, 'GlamVelvetSofa'],
  [/Ohrensessel|Barockstuhl|Barock-Stuhl|Polsterstuhl/, 'ChairDamaskPurplegold'],
  [/Sessel|Lesesessel|Loungesessel/, 'SheenChair'],
  [/Pflanze groß|Zimmerpflanze|Pflanze$|Monstera|Ficus/, 'DiffuseTransmissionPlant'],
  [/Vase|Blumen/, 'GlassVaseFlowers']
];
const ECHT_LIZENZ = [
  ['Samtsofa (GlamVelvetSofa)', 'Wayfair LLC / Khronos Group', 'CC BY 4.0'], ['Ledersofa (SheenWoodLeatherSofa)', 'Wayfair LLC / Khronos Group', 'CC BY 4.0'],
  ['Sessel (SheenChair)', 'Wayfair LLC / Khronos Group', 'CC0'], ['Polsterstuhl (ChairDamaskPurplegold)', 'Wayfair LLC / Khronos Group', 'CC BY 4.0'],
  ['Pflanze (DiffuseTransmissionPlant)', 'Khronos Group', 'CC BY 4.0'], ['Vase mit Blumen (GlassVaseFlowers)', 'Khronos Group', 'CC0'],
  ['HDRI-Panoramen (apartment, park, night, sunset)', 'Poly Haven über pmndrs/assets', 'CC0'], ['3D-Technik three.js r187', 'three.js Autoren', 'MIT'], ['Foto-Berechnung three-gpu-pathtracer', 'Garrett Johnson', 'MIT']
];
const ECHT_CACHE = {};
function echtAn() { try { return localStorage.getItem('j4d-echt') !== '0'; } catch (e) { return true; } }
function echtLaden(datei) {
  if (!ECHT_CACHE[datei]) ECHT_CACHE[datei] = new Promise((ok, f) => { try { new THREE.GLTFLoader().load('js/vendor/modelle/' + datei + '.glb', (g) => ok(g.scene), undefined, f); } catch (e) { f(e); } });
  return ECHT_CACHE[datei];
}
/* g = Gruppe aus modell(), e = {n, w, d, h} in cm */
window.J4D_ECHT = function (g, e) {
  if (!echtAn() || !window.THREE || !THREE.GLTFLoader || !e || !e.n) return;
  const t = ECHT.find(([re]) => re.test(e.n)); if (!t) return;
  g.userData.wirdEcht = true; // Platzhalter wird ersetzt → keine Konturen um den Platzhalter
  echtLaden(t[1]).then((szene) => {
    const T = THREE, m = szene.clone(true);
    // Manche Beispielmodelle bringen eigene Studiolichter/Kameras mit („Key_Light“) → Räume brannten weiß aus. Entfernen.
    const weg = []; m.traverse((o) => { if (o.isLight || o.isCamera) weg.push(o); }); weg.forEach((o) => o.parent && o.parent.remove(o));
    const box = new T.Box3().setFromObject(m), gr = box.getSize(new T.Vector3());
    if (/Sofa|Sessel|Stuhl/.test(t[1]) && gr.z > gr.x * 1.25) m.rotation.y = Math.PI / 2;
    const b2 = new T.Box3().setFromObject(m), s2 = b2.getSize(new T.Vector3()), w = e.w / 100, d = Math.max(0.05, e.d / 100), h = Math.max(0.05, e.h / 100);
    const k = Math.min(w / s2.x, d / s2.z, h / s2.y * 1.25); m.scale.multiplyScalar(k);
    const b3 = new T.Box3().setFromObject(m), c = b3.getCenter(new T.Vector3()); m.position.x -= c.x; m.position.z -= c.z; m.position.y -= b3.min.y;
    const ud = g.children[0] && g.children[0].userData; m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (ud) o.userData = Object.assign({}, ud); } });
    const alt = g.children.slice(); alt.forEach((o) => { if (!o.isLight) g.remove(o); }); g.add(m); g.userData.echt = t[1];
    if (g.parent) g.traverse((o) => { if (g.userData && g.userData.art) o.userData = Object.assign({}, g.userData); });
  }).catch(() => {});
};
AKT.echtUmschalten = () => { const an = !echtAn(); try { localStorage.setItem('j4d-echt', an ? '1' : '0'); } catch (e) {} toast(an ? 'Echte Möbelmodelle an' : 'Einfache Modelle (schneller)'); render(); };
route('lizenzen', () => kopf('Lizenzen & Quellen', 'Freie Inhalte in Joum 4D Build', '#/') + `<div class="inhalt"><p class="klein">Diese App nutzt kostenlose Open-Source-Bausteine und frei lizenzierte Inhalte. Danke an die Urheber!</p>${ECHT_LIZENZ.map(([n, a, l]) => `<div class="karte"><b>${esc(n)}</b><p class="klein grau">${esc(a)} · ${esc(l)}</p></div>`).join('')}<p class="klein grau">CC BY 4.0 = frei nutzbar mit Namensnennung (siehe oben). CC0 = gemeinfrei. MIT = freie Software-Lizenz.</p></div>`);
