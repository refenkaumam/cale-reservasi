export const MIN_PER_PAX = 50000;
export const PPN_RATE = 0.10;
export const PAY_METHODS = ['-', 'Cash', 'Transfer', 'QRIS'];
export const STATUS_OPTIONS = ['Belum Bayar', 'DP', 'Lunas'];
export const VISIT_STATUS_OPTIONS = ['Aktif', 'Selesai', 'Batal'];
export const SPOT_OPTIONS = [
  'Indoor Lt 1 Bar',
  'Outdoor Lt 1',
  'Indoor Lt 1 Baru',
  'Outdoor Lt 2',
  'Indoor Lt 2',
  'Outdoor Lt 2 Menghadap Jalan',
];

export const formatRp = (num) =>
  'Rp' + Math.round(Number(num) || 0).toLocaleString('id-ID');

export const formatTanggal = (val) => {
  if (!val) return '-';
  const s = String(val);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T00:00:00') : new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatJam = (val) => {
  if (!val) return '-';
  const s = String(val).trim();
  if (/^\d{1,2}:\d{2}$/.test(s)) return s.padStart(5, '0');
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
  return s;
};

export const toInputDate = (val) => {
  if (!val) return '';
  const s = String(val);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const getTodayDateStr = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toInputDate(d);
};

export const formatWaPhone = (hp) => {
  let digits = String(hp || '').replace(/\D/g, '');
  if (digits.length < 7) return '';
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  else if (digits.startsWith('8')) digits = '62' + digits;
  return digits;
};

export const getWhatsAppUrl = (hp) => {
  const waPhone = formatWaPhone(hp);
  return waPhone ? `https://wa.me/${waPhone}` : '';
};

export const hitungTotal = (items, org, pembulatan = 0) => {
  const sub = (items || []).reduce((a, b) => a + (Number(b.p) || 0) * (Number(b.qty) || 1), 0);
  const min = MIN_PER_PAX * (Number(org) || 0);
  const ppn = sub * PPN_RATE;
  const rawTotal = sub + ppn;
  const rounding = Number(pembulatan) || 0;
  return {
    sub,
    min,
    ppn,
    rawTotal,
    rounding,
    total: Math.max(0, rawTotal + rounding),
    ok: sub >= min,
  };
};

export const calcRoundingTo = (rawTotal, step) => {
  const rounded = Math.round(rawTotal / step) * step;
  return Math.round(rounded - rawTotal);
};

export const getVisitStatus = (r) => {
  const status = String(r?.visit_status || '').trim();
  return VISIT_STATUS_OPTIONS.includes(status) ? status : 'Aktif';
};

/**
 * Menandai apakah jadwal reservasi sudah melewati waktu sekarang (+ graceHours).
 * Hanya dipakai sebagai pengingat visual untuk reservasi yang masih berstatus 'Aktif'.
 */
export const isSchedulePassed = (tgl, jam, graceHours = 2) => {
  const dateStr = toInputDate(tgl);
  if (!dateStr) return false;
  const timeStr = formatJam(jam);
  const hhmm = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : '23:59';
  const schedule = new Date(`${dateStr}T${hhmm}:00`);
  if (isNaN(schedule.getTime())) return false;
  const deadline = new Date(schedule.getTime() + graceHours * 60 * 60 * 1000);
  return Date.now() > deadline.getTime();
};
