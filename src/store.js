// Settings, images and first-run setup.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const bcrypt = require('bcryptjs');

const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();

const DEFAULTS = {
  site: {
    title: 'New Year Party 2027 | WAHH MEDIA × The Kaushalya Regency',
    brandName: 'WAHH MEDIA',
    logoImageId: null,
    seoDescription: 'Book your entry for New Year Party 2027 by WAHH MEDIA in association with The Kaushalya Regency. 31 Dec 2026, 7 PM – 12 AM. Live DJ, dance, performances & games. Entry starting ₹299.',
    footerText: 'Organised by WAHH MEDIA in association with THE KAUSHALYA REGENCY. Entry subject to availability and confirmation by the organisers.',
    socials: { instagram: '', facebook: '', youtube: '', whatsapp: '' },
  },
  event: {
    title: 'NEW YEAR PARTY 2027',
    organiser: 'WAHH MEDIA',
    association: 'THE KAUSHALYA REGENCY',
    lineup: 'AKASH & AADI',
    dateText: 'Thursday, 31 December 2026',
    timeText: '7:00 PM to 12:00 AM',
    startISO: '2026-12-31T19:00:00+05:30',
    endISO: '2027-01-01T00:00:00+05:30',
    venue: 'KAUSHALYA REGENCY, VIDYAPITH CHOWK',
    mapQuery: 'Kaushalya Regency, Vidyapith Chowk',
    price: 'Starting @ ₹299',
    priceValue: 299,
    description: 'Ring in 2027 at the biggest New Year celebration in town. Five hours of non-stop music, dance and performances with a live DJ, games and a countdown to midnight you will not forget.',
    activities: [
      { name: 'Dance', icon: 'dance', text: 'Open dance floor all night long' },
      { name: 'Live DJ', icon: 'dj', text: 'Non-stop party anthems & Bollywood hits' },
      { name: 'Live Performances', icon: 'mic', text: 'Special on-stage acts through the night' },
      { name: 'Games', icon: 'game', text: 'Fun games, prizes and surprises' },
    ],
  },
  whatsapp: {
    bookingNumber: '919296147869',
    contacts: ['9296147869', '9304207817'],
    template:
      '🎉 *NEW YEAR PARTY 2027 – Entry Booking*\n\n' +
      '*Name:* {name}\n*Mobile:* {mobile}\n*Participants:* {participants}\n*Message:* {message}\n\n' +
      'Please confirm my entry and share the payment details. (Ref: {ref})',
  },
};

async function getSetting(db, key) {
  const row = await db.get('SELECT value FROM settings WHERE key = ?', [key]);
  const base = DEFAULTS[key] || {};
  if (!row) return structuredClone(base);
  try { return { ...structuredClone(base), ...JSON.parse(row.value) }; } catch { return structuredClone(base); }
}

async function setSetting(db, key, value) {
  const json = JSON.stringify(value);
  const exists = await db.get('SELECT key FROM settings WHERE key = ?', [key]);
  if (exists) await db.run('UPDATE settings SET value = ? WHERE key = ?', [json, key]);
  else await db.run('INSERT INTO settings (key, value) VALUES (?, ?)', [key, json]);
}

// Optimise an uploaded image and store it in the database (persistent across redeploys).
async function saveImage(db, buffer, { maxWidth = 1920, kind = 'banner' } = {}) {
  let img = sharp(buffer, { failOn: 'error' }).rotate();
  const meta = await img.metadata();
  if (!meta.width) throw new Error('Invalid image');
  if (meta.width > maxWidth) img = img.resize({ width: maxWidth, withoutEnlargement: true });
  const out = await img.webp({ quality: kind === 'logo' ? 90 : 84, effort: 4 }).toBuffer();
  const id = uid();
  await db.run('INSERT INTO images (id, mime, data, created_at) VALUES (?, ?, ?, ?)', [id, 'image/webp', out, now()]);
  return id;
}

async function deleteImage(db, id) {
  if (id) await db.run('DELETE FROM images WHERE id = ?', [id]);
}

async function seed(db) {
  // Admin account
  const admin = await db.get('SELECT id FROM admins LIMIT 1');
  if (!admin) {
    const email = (process.env.ADMIN_EMAIL || 'admin@wahhmedia.in').toLowerCase();
    let password = process.env.ADMIN_PASSWORD;
    if (!password) {
      password = crypto.randomBytes(6).toString('base64url');
      console.log('\n==============================================');
      console.log(' ADMIN LOGIN CREATED');
      console.log(' Email:    ' + email);
      console.log(' Password: ' + password);
      console.log(' (Set ADMIN_EMAIL / ADMIN_PASSWORD env vars to choose your own.)');
      console.log('==============================================\n');
    }
    await db.run('INSERT INTO admins (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
      [uid(), email, await bcrypt.hash(password, 12), now()]);
  }

  // Session secret persisted in DB so logins survive restarts
  const sec = await db.get('SELECT value FROM settings WHERE key = ?', ['__secret']);
  if (!sec) await db.run('INSERT INTO settings (key, value) VALUES (?, ?)', ['__secret', crypto.randomBytes(32).toString('hex')]);

  // First-run content taken from the event poster
  const seeded = await db.get('SELECT value FROM settings WHERE key = ?', ['__seeded']);
  if (seeded) return;
  const dir = path.join(__dirname, '..', 'seed');
  const poster = path.join(dir, 'poster.png');
  if (fs.existsSync(poster)) {
    const imageId = await saveImage(db, fs.readFileSync(poster), { maxWidth: 2400 });
    await db.run('INSERT INTO banners (id, image_id, title, sort_order, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [uid(), imageId, 'New Year Party 2027 – Official Poster', 0, 1, now()]);
  }
  const logos = [
    ['fitness-arena', 'Fitness Arena', 'sponsor'],
    ['mahadev', 'Mahadev Enterprise', 'sponsor'],
    ['maa-ambey', 'Maa Ambey Event Langarai', 'sponsor'],
    ['mc-studio', 'MC Studio', 'partner'],
    ['modha', 'Modha', 'partner'],
  ];
  let i = 0;
  for (const [file, name, kind] of logos) {
    const f = path.join(dir, file + '.png');
    if (!fs.existsSync(f)) continue;
    const imageId = await saveImage(db, fs.readFileSync(f), { maxWidth: 600, kind: 'logo' });
    await db.run('INSERT INTO sponsors (id, name, kind, image_id, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [uid(), name, kind, imageId, i++, now()]);
  }
  for (const key of ['site', 'event', 'whatsapp']) await setSetting(db, key, DEFAULTS[key]);
  await db.run('INSERT INTO settings (key, value) VALUES (?, ?)', ['__seeded', now()]);
}

module.exports = { DEFAULTS, getSetting, setSetting, saveImage, deleteImage, seed, uid, now };
