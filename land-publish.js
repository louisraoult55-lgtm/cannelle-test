/* Publication statique : scène légère et images séparées, sans bibliothèque externe.
   Le JSON autonome de l'atelier reste le format de sauvegarde du projet. */
(() => {
  'use strict';
  const encoder = new TextEncoder();
  const table = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  function crc32(bytes) { let c = 0xffffffff; for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  // ZIP method 0: the PNG/WebP/JPEG files are already compressed. CRCs make the package independently verifiable.
  function zip(files) {
    const entries = [], central = []; let offset = 0, centralSize = 0;
    for (const { name, bytes } of files) {
      const n = encoder.encode(name), checksum = crc32(bytes);
      const header = new Uint8Array(30 + n.length), h = new DataView(header.buffer);
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true);
      h.setUint32(14, checksum, true); h.setUint32(18, bytes.length, true); h.setUint32(22, bytes.length, true);
      h.setUint16(26, n.length, true); header.set(n, 30);
      const dir = new Uint8Array(46 + n.length), d = new DataView(dir.buffer);
      d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true);
      d.setUint32(16, checksum, true); d.setUint32(20, bytes.length, true); d.setUint32(24, bytes.length, true);
      d.setUint16(28, n.length, true); d.setUint32(42, offset, true); dir.set(n, 46);
      entries.push(header, bytes); central.push(dir); offset += header.length + bytes.length; centralSize += dir.length;
    }
    const end = new Uint8Array(22), e = new DataView(end.buffer);
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, centralSize, true); e.setUint32(16, offset, true);
    return new Blob([...entries, ...central, end], { type: 'application/zip' });
  }
  async function build(scene) {
    const files = [], known = new Map(); let total = 0;
    async function visit(value) {
      if (typeof value === 'string' && /^data:image\//.test(value)) {
        if (known.has(value)) return known.get(value);
        const match = /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,([A-Za-z0-9+/=\s]+)$/.exec(value);
        if (!match) throw Error('Format d’image non pris en charge pour la publication. Utilise PNG, JPEG, WebP, GIF ou SVG en base64.');
        const raw = atob(match[2]), bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
        total += bytes.length; if (total > 100 * 1024 * 1024) throw Error('Les images dépassent 100 Mo. Réduis leur taille avant de publier.');
        const ext = { jpeg: 'jpg', 'svg+xml': 'svg' }[match[1]] || match[1];
        // Content-dependent names prevent a stale cached image after the next publication.
        const name = `land-assets/image-${files.length + 1}-${crc32(bytes).toString(16)}.${ext}`;
        files.push({ name, bytes }); known.set(value, name);
        await new Promise(resolve => setTimeout(resolve, 0));
        return name;
      }
      if (Array.isArray(value)) { const output = []; for (const item of value) output.push(await visit(item)); return output; }
      if (value && typeof value === 'object') {
        const output = Object.create(null);
        for (const [key, item] of Object.entries(value)) output[key] = await visit(item);
        return output;
      }
      return value;
    }
    const published = await visit(scene);
    files.push({ name: 'land-scene.js', bytes: encoder.encode('/* Cannelle World : publication, images séparées. */\nwindow.CANNELLE_LAND_SCENE = ' + JSON.stringify(published) + ';\n') });
    files.push({ name: 'PUBLICATION.txt', bytes: encoder.encode('Décompresse cette archive à la racine du site, à côté de index.html. Remplace land-scene.js et conserve le dossier land-assets. Recharge ensuite le site. Cette archive contient la scène publiée, pas le site complet. Garde le JSON exporté depuis l’atelier pour continuer à modifier ton projet.\n') });
    return { blob: zip(files), scene: published, imageCount: known.size, imageBytes: total };
  }
  async function download(scene) {
    const result = await build(scene), url = URL.createObjectURL(result.blob), link = document.createElement('a');
    link.href = url; link.download = 'cannelle-land-publication.zip'; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000); return result;
  }
  window.CannellePublish = { build, download };
})();
