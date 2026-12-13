import signatures from './legacySignatures.json';

export async function loadAcademy(authorization) {
  const response = await fetch('/api/academy', { cache: 'no-store', headers: { Authorization:authorization, Accept: 'application/json' } });
  if (!response.ok) throw new Error((await response.json()).error || 'Could not load academy records.');
  return response.json();
}

export async function storeRecord(authorization,kind, record, revision = 0) {
  const response = await fetch('/api/academy', {
    method: 'PUT',
    headers: { Authorization:authorization, 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, record, revision })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not save this record.');
  return result.revision;
}

const legacyKey = 'al-hikmah-academy-v1';
export async function importLegacyRecords(authorization) {
  const source = localStorage.getItem(legacyKey);
  if (!source) return;
  const old = JSON.parse(source);
  const enrolledClasses = new Set((old.students || []).map(s => String(s.classId)));
  for (const kind of ['classes', 'students', 'books', 'notices', 'tasks', 'fees']) {
    for (const record of old[kind] || []) {
      const signature = signatures[kind]?.[record.id];
      if (signature && !(kind === 'classes' && enrolledClasses.has(String(record.id)))) {
        const bytes = new TextEncoder().encode(JSON.stringify(record, Object.keys(record).sort()));
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        if (Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('') === signature) continue;
      }
      await storeRecord(authorization,kind, { ...record, id: String(record.id) });
    }
  }
  for (const [date, entries] of Object.entries(old.attendance || {})) {
    for (const [studentId, status] of Object.entries(entries)) {
      if (status) await storeRecord(authorization,'attendance', { date, studentId, status });
    }
  }
  // Remove the old copy only after the server has acknowledged every record.
  if (localStorage.getItem(legacyKey) === source) localStorage.removeItem(legacyKey);
}
