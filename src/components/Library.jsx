import React from 'react';
import { motion } from 'framer-motion';
import GeometricPattern from './GeometricPattern';

const BOOKS = [
  { title: 'Sahih Al-Bukhari',      arabic: 'صحيح البخاري',      author: 'Imam Al-Bukhari',    subject: 'Hadith',   available: true },
  { title: 'Sahih Muslim',          arabic: 'صحيح مسلم',          author: 'Imam Muslim',        subject: 'Hadith',   available: true },
  { title: 'Al-Risala',             arabic: 'الرسالة',            author: 'Imam Al-Shafi\'i',   subject: 'Usool',    available: false },
  { title: 'Mukhtasar Al-Quduri',   arabic: 'مختصر القدوري',      author: 'Imam Al-Quduri',     subject: 'Fiqh',     available: true },
  { title: 'Al-Ajrumiyya',          arabic: 'الآجرومية',          author: 'Ibn Ajrum',          subject: 'Arabic',   available: true },
  { title: 'Riyad Al-Salihin',      arabic: 'رياض الصالحين',      author: 'Imam Al-Nawawi',     subject: 'Hadith',   available: true },
  { title: 'Tafseer Ibn Katheer',   arabic: 'تفسير ابن كثير',     author: 'Imam Ibn Katheer',   subject: 'Tafseer',  available: false },
  { title: 'Al-Aqeedah Al-Tahawiyya', arabic: 'العقيدة الطحاوية', author: 'Imam Al-Tahawi',     subject: 'Aqeedah',  available: true },
  { title: 'Alfiyya Ibn Malik',     arabic: 'ألفية ابن مالك',     author: 'Ibn Malik',          subject: 'Arabic',   available: true },
  { title: 'Al-Bidaya wa\'l-Nihaya',arabic: 'البداية والنهاية',   author: 'Imam Ibn Katheer',   subject: 'History',  available: false },
  { title: 'Hisn Al-Muslim',        arabic: 'حصن المسلم',         author: 'Said Al-Qahtani',    subject: 'Dua',      available: true },
  { title: 'Sirat Ibn Hisham',      arabic: 'سيرة ابن هشام',      author: 'Ibn Hisham',         subject: 'Seerah',   available: true },
];

const SUBJECT_COLORS = {
  Hadith: '#4a90d9', Usool: '#9b6dd9', Fiqh: '#9b6dd9',
  Arabic: '#e8ab28', Tafseer: '#f5c84a', Aqeedah: '#4ad9d9',
  History: '#6dd0a0', Dua: '#3dbb80', Seerah: '#3dbb80',
};

const styles = {
  page:  { flex: 1, overflowY: 'auto', padding: '32px 36px', position: 'relative' },
  h1:    { fontSize: 24, fontWeight: 700, color: 'var(--ink-50)', marginBottom: 6, letterSpacing: '-0.02em' },
  sub:   { fontFamily: 'var(--font-arabic)', fontSize: 14, color: 'var(--gold-300)', direction: 'rtl', display: 'block', marginBottom: 28 },
  grid:  { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 },
  card:  { background: 'rgba(13,74,53,0.12)', border: '1px solid rgba(212,146,15,0.12)', borderRadius: 12, padding: '16px 18px' },
  spine: (subject) => ({ width: 3, height: '100%', background: SUBJECT_COLORS[subject] || '#3dbb80', borderRadius: 99, position: 'absolute', left: 0, top: 0, bottom: 0 }),
  top:   { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  titleEl: { fontSize: 14, fontWeight: 600, color: 'var(--ink-50)', lineHeight: 1.3, flex: 1 },
  arabicEl: { fontFamily: 'var(--font-arabic)', fontSize: 13, color: 'var(--gold-200)', direction: 'rtl', display: 'block', marginBottom: 4, opacity: 0.7 },
  author: { fontSize: 12, color: 'var(--emerald-400)', marginTop: 4 },
  badge: (available) => ({
    fontSize: 10, padding: '2px 8px', borderRadius: 99, flexShrink: 0,
    background: available ? 'rgba(29,158,117,0.12)' : 'rgba(229,57,53,0.12)',
    color: available ? 'var(--emerald-300)' : '#ef9a9a',
    border: available ? '1px solid rgba(29,158,117,0.25)' : '1px solid rgba(229,57,53,0.2)',
  }),
  subjectTag: (subject) => ({
    display: 'inline-block', marginTop: 8,
    fontSize: 10, padding: '2px 8px', borderRadius: 99,
    background: `${SUBJECT_COLORS[subject] || '#3dbb80'}18`,
    color: SUBJECT_COLORS[subject] || '#3dbb80',
    border: `1px solid ${SUBJECT_COLORS[subject] || '#3dbb80'}35`,
  }),
};

export default function Library() {
  return (
    <main style={styles.page}>
      <GeometricPattern opacity={0.04} />
      <h1 style={styles.h1}>Library</h1>
      <span style={styles.sub}>المكتبة الإسلامية</span>

      <motion.div style={styles.grid} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }} initial="hidden" animate="show">
        {BOOKS.map((b, i) => (
          <motion.article
            key={i}
            style={{ ...styles.card, position: 'relative', paddingLeft: 20, overflow: 'hidden' }}
            variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 280, damping: 22 } } }}
            whileHover={{ y: -2, borderColor: 'rgba(212,146,15,0.3)' }}
          >
            <div style={styles.spine(b.subject)} />
            <div style={styles.top}>
              <div style={styles.titleEl}>{b.title}</div>
              <span style={styles.badge(b.available)}>{b.available ? 'In' : 'Out'}</span>
            </div>
            <span style={styles.arabicEl}>{b.arabic}</span>
            <div style={styles.author}>{b.author}</div>
            <span style={styles.subjectTag(b.subject)}>{b.subject}</span>
          </motion.article>
        ))}
      </motion.div>
    </main>
  );
}
