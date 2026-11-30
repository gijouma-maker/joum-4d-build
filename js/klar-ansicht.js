/* Joum 4D Build – Klar-Ansicht (Standard): wie ein Architekturmodell / SketchUp.
   Dunkle Konturlinien an allen Kanten, dunkle Rahmen, sichtbares Glas, Beschriftung von Türen/Fenstern im Rundgang.
   Alles im Gerät, kostenlos. Abschaltbar über „Konturen an/aus“. */
const S3_WELT_ALT = s3WeltBauen;
s3WeltBauen = function (v, praes) { const r = S3_WELT_ALT.apply(this, arguments); try { if (S3.klar !== false) { s3Konturen(v); if (S3.modus === 'laufen' && !S3.abend) { const T = v.T, f = new T.DirectionalLight(0xffffff, 0.12); f.position.set(6, 2.5, 3.5); f.castShadow = false; v.welt.add(f); const f2 = new T.DirectionalLight(0xfff2e0, 0.05); f2.position.set(-4, 1.5, -6); f2.castShadow = false; v.welt.add(f2); } } s3Schilder(v); } catch (e) { console.warn(e); } return r; };
function s3Konturen(v) {
  // Normale WebGL-Linien sind immer 1 Gerätepixel breit → auf Handys kaum sichtbar. Darum Kanten als dünne 3D-Leisten (≈1 cm),
  // alle zu EINEM Objekt zusammengefasst (schnell). Detaillierte Modelle (Sofa, Pflanze) bekommen keine Kanten.
  const T = v.T, welt = v.welt, U = T.BufferGeometryUtils; if (!welt || !U || !U.mergeGeometries) return;
  welt.updateMatrixWorld(true); const inv = new T.Matrix4().copy(welt.matrixWorld).invert();
  const teile = { rest: [] }, a = new T.Vector3(), b = new T.Vector3(), mitte = new T.Vector3(), rich = new T.Vector3(), oben = new T.Vector3(0, 1, 0), q = new T.Quaternion(), m4 = new T.Matrix4(), sk = new T.Vector3(1, 1, 1), dick = S3.modus === 'laufen' ? 0.011 : 0.03;
  const ersetzt = (o) => { for (let p = o; p && p !== welt; p = p.parent) if (p.userData && p.userData.wirdEcht) return true; return false; };
  welt.traverse((o) => { if (!o.isMesh || !o.geometry || o.userData.keineKante || !o.visible || ersetzt(o)) return; const pos = o.geometry.attributes && o.geometry.attributes.position; if (!pos || pos.count > 2500) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (mat && mat.transparent && mat.opacity < 0.6) return; // Glas: Rahmen reicht
    const art = o.userData && o.userData.art; if (art === 'decke' && S3.modus !== 'laufen') return;
    const kanten = new T.EdgesGeometry(o.geometry, 28), kp = kanten.attributes.position, welt2 = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    for (let k = 0; k < kp.count; k += 2) { a.fromBufferAttribute(kp, k).applyMatrix4(welt2); b.fromBufferAttribute(kp, k + 1).applyMatrix4(welt2); const L = a.distanceTo(b); if (L < 0.03) continue;
      mitte.addVectors(a, b).multiplyScalar(0.5); rich.subVectors(b, a).normalize(); q.setFromUnitVectors(oben, rich); m4.compose(mitte, q, sk);
      const g = new T.BoxGeometry(dick, L + dick, dick); g.applyMatrix4(m4); const key = art === 'wand' && o.userData.i != null ? String(o.userData.i) : 'rest'; (teile[key] = teile[key] || []).push(g); }
    kanten.dispose(); });
  // je Wand eine eigene Kanten-Gruppe (damit die Raumansicht Wände samt Kanten ausblenden kann), Rest zusammen
  const mat = new T.MeshBasicMaterial({ color: 0x2a2c30 }); v.kantenWand = {};
  Object.keys(teile).forEach((key) => { const liste = teile[key]; if (!liste.length) return; const alle = U.mergeGeometries(liste, false); liste.forEach((g) => g.dispose()); if (!alle) return;
    const me = new T.Mesh(alle, mat); me.userData.keineKante = true; me.raycast = () => {}; me.castShadow = false; me.receiveShadow = false; welt.add(me); if (key !== 'rest') v.kantenWand[key] = me; });
}
// Kleine Schilder „Tür“ / „Fenster“ / „Durchgang“ im Rundgang – so sieht man sofort, was was ist
function s3Schilder(v) {
  const T = v.T, G = v.G, d = v.d; if (!G || !d || S3.modus !== 'laufen' || S3.schilder === false) return;
  const tex = {}, mach = (txt) => { if (tex[txt]) return tex[txt]; const c = document.createElement('canvas'); c.width = 256; c.height = 72; const x = c.getContext('2d'); x.fillStyle = 'rgba(20,22,26,.82)'; x.beginPath(); x.roundRect ? x.roundRect(4, 8, 248, 56, 28) : x.rect(4, 8, 248, 56); x.fill(); x.fillStyle = '#fff'; x.font = '600 30px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 38); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace || t.colorSpace; return (tex[txt] = t); };
  G.waende.forEach((w) => (d.oeff[w.i] || []).forEach((o) => { const O = S3OEFF[o.typ]; if (!O || O.abriss) return; const txt = O.glas ? (O.geh ? 'Terrassentür' : 'Fenster') : o.typ === 'durchgang' ? 'Durchgang' : 'Tür';
    const b = Math.min(o.b / 100, w.L - 0.1), c = Math.max(b / 2 + 0.05, Math.min(w.L - b / 2 - 0.05, o.t * w.L)), y = Math.min(O.oben, (d.H || 250) / 100 - 0.06) + 0.18;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: mach(txt), depthTest: true, transparent: true })); sp.scale.set(0.52, 0.146, 1); sp.position.set(w.ax + w.ux * c, Math.min(y, (d.H || 250) / 100 - 0.12), w.az + w.uz * c); sp.userData.keineKante = true; v.welt.add(sp); }));
}
AKT.s3Klar = () => { S3.klar = S3.klar === false; try { localStorage.setItem('j4d-klar', S3.klar ? '1' : '0'); } catch (e) {} s3Neu(S3.klar ? 'Konturen an' : 'Konturen aus'); render(); };
try { if (localStorage.getItem('j4d-klar') === '0') S3.klar = false; } catch (e) {}
/* Werkzeugleiste unten einklappen → mehr vom Raum sichtbar (Kamera-Bildmitte passt sich automatisch an) */
AKT.s3Kompakt = () => { S3.kompakt = !S3.kompakt; const v = document.querySelector('.s3-voll'); if (v) v.classList.toggle('kompakt', S3.kompakt); const b = document.querySelector('.s3-kompakt'); if (b) b.innerHTML = S3.kompakt ? 'Werkzeuge ▴' : 'Einklappen ▾'; };
const S3_LEISTE_K = s3Leiste;
s3Leiste = function () { S3_LEISTE_K.apply(this, arguments); const v = document.querySelector('.s3-voll'); if (!v) return; v.classList.toggle('kompakt', !!S3.kompakt); const t = document.getElementById('s3-titel'); if (t && !t.querySelector('.s3-kompakt')) t.insertAdjacentHTML('beforeend', `<button class="s3-kompakt" data-akt="s3Kompakt">${S3.kompakt ? 'Werkzeuge ▴' : 'Einklappen ▾'}</button>`); };
