import { isAdmin } from './_auth.js';

async function ensureContactTable(DB) {
  await DB.prepare(`CREATE TABLE IF NOT EXISTS site_contacts (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    contact_json TEXT NOT NULL DEFAULT '{}',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`).run();
}

export async function onRequestGet({ env }) {
  try {
    await ensureContactTable(env.DB);
    const row = await env.DB.prepare('SELECT contact_json FROM site_contacts WHERE id = 1').first();
    if (!row) return Response.json({ shusan: {}, akriti: {} });
    const data = JSON.parse(row.contact_json || '{}');
    return Response.json({ shusan: data.shusan || {}, akriti: data.akriti || {} });
  } catch {
    return Response.json({ error: 'Could not load contact details' }, { status: 500 });
  }
}

export async function onRequestPut({ request, env }) {
  if (!(await isAdmin(request, env))) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json();
    const fields = ['phone', 'email', 'whatsapp', 'social'];
    const cleanPerson = person => {
      const result = {};
      for (const field of fields) {
        const value = String(person?.[field] || '').trim();
        if (value.length > (field === 'email' ? 120 : 40)) throw new Error('One of the contact fields is too long');
        if (field === 'whatsapp' && value) {
          const digits = value.replace(/[^0-9]/g, '');
          if (digits.length < 7 || digits.length > 15) throw new Error('Enter a valid WhatsApp phone number');
          result[field] = digits;
        } else if (field === 'social' && value) {
          if (value.length > 300 || !value.startsWith('https://')) throw new Error('Social media link must start with https://');
          result[field] = value;
        } else {
          result[field] = value;
        }
      }
      return result;
    };
    const data = { shusan: cleanPerson(body.shusan), akriti: cleanPerson(body.akriti) };
    await ensureContactTable(env.DB);
    await env.DB.prepare(`INSERT INTO site_contacts (id, contact_json, updated_at) VALUES (1, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET contact_json = excluded.contact_json, updated_at = CURRENT_TIMESTAMP`).bind(JSON.stringify(data)).run();
    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not save contact details' }, { status: 400 });
  }
}
