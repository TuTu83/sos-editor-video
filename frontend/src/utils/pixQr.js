import QRCode from 'qrcode';

function tlv(id, value) {
  const str = String(value ?? '');
  const len = String(str.length).padStart(2, '0');
  return `${id}${len}${str}`;
}

function crc16Ccitt(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function sanitizeAscii(text, maxLen) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 .\-]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function buildPixEmvPayload({ pixKey, amount, merchantName = 'SOS EDITOR', merchantCity = 'PIRACICABA', txid = 'SOSPIX' }) {
  const key = String(pixKey || '').trim();
  if (!key) return '';

  const gui = tlv('00', 'br.gov.bcb.pix');
  const keyField = tlv('01', key);
  const merchantAccountInfo = tlv('26', `${gui}${keyField}`);

  const numAmount = Number(String(amount ?? '').replace(',', '.'));
  const amountTag = Number.isFinite(numAmount) && numAmount > 0 ? tlv('54', numAmount.toFixed(2)) : '';

  const cleanName = sanitizeAscii(merchantName, 25) || 'SOS EDITOR';
  const cleanCity = sanitizeAscii(merchantCity, 15) || 'SAO PAULO';
  const cleanTxid = sanitizeAscii(txid, 25).replace(/\s+/g, '') || 'SOSPIX';

  const body =
    tlv('00', '01') +
    tlv('01', '12') +
    merchantAccountInfo +
    tlv('52', '0000') +
    tlv('53', '986') +
    amountTag +
    tlv('58', 'BR') +
    tlv('59', cleanName) +
    tlv('60', cleanCity) +
    tlv('62', tlv('05', cleanTxid)) +
    '6304';

  return `${body}${crc16Ccitt(body)}`;
}

export async function generatePixQrDataUrl({ pixKey, amount, merchantName, merchantCity, txid }) {
  const payload = buildPixEmvPayload({ pixKey, amount, merchantName, merchantCity, txid });
  if (!payload) return { qrDataUrl: '', payload: '' };
  const qrDataUrl = await QRCode.toDataURL(payload, {
    width: 220,
    margin: 2,
    errorCorrectionLevel: 'M',
  });
  return { qrDataUrl, payload };
}
