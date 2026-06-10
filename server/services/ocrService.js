const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

const extractTextWithTesseract = async (file) => {
  const cmd = process.env.TESSERACT_CMD || 'tesseract';
  const outBase = path.join(path.dirname(file.path), `ocr_${Date.now()}`);
  await execFileAsync(cmd, [file.path, outBase, '-l', process.env.TESSERACT_LANG || 'eng'], { timeout: Number(process.env.OCR_TIMEOUT_MS || 60000) });
  const txtPath = `${outBase}.txt`;
  const text = fs.existsSync(txtPath) ? fs.readFileSync(txtPath, 'utf8') : '';
  if (fs.existsSync(txtPath)) fs.unlinkSync(txtPath);
  return { text: text.slice(0, 30000), provider: 'tesseract' };
};

const extractTextWithExternalApi = async (file) => {
  const response = await fetch(process.env.OCR_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: process.env.OCR_API_KEY ? `Bearer ${process.env.OCR_API_KEY}` : undefined },
    body: JSON.stringify({ filename: file.originalname, mimetype: file.mimetype, filePath: file.path }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.message || 'OCR API failed');
  return { text: (data.text || '').slice(0, 30000), provider: 'external-ocr', raw: data };
};

const extractText = async (file) => {
  if (!file) return { text: '', provider: 'none' };

  if (/text|csv|json|html/.test(file.mimetype || '')) {
    const text = fs.readFileSync(file.path, 'utf8').slice(0, 30000);
    return { text, provider: 'local-text' };
  }

  if (process.env.OCR_PROVIDER === 'tesseract') {
    try { return await extractTextWithTesseract(file); }
    catch (err) { return { text: '', provider: 'tesseract-failed', error: err.message }; }
  }

  if (process.env.OCR_API_URL) {
    try { return await extractTextWithExternalApi(file); }
    catch (err) { return { text: '', provider: 'external-ocr-failed', error: err.message }; }
  }

  return { text: '', provider: 'not-configured', message: 'Set OCR_PROVIDER=tesseract or OCR_API_URL for PDF/image OCR.' };
};

module.exports = { extractText };
