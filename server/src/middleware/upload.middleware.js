import multer from 'multer';

const ALLOWED_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const parsedMaxMb = Number(process.env.MAX_UPLOAD_MB);
export const MAX_FILE_SIZE_MB = Number.isFinite(parsedMaxMb) && parsedMaxMb > 0 ? parsedMaxMb : 4;
export const MAX_FILE_SIZE = Math.max(1, Math.floor(MAX_FILE_SIZE_MB * 1024 * 1024));

const storage = multer.memoryStorage();

/**
 * File filter that only allows PDF, JPEG, PNG, WebP, and DOCX files.
 */
const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIMES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}. Allowed: PDF, JPEG, PNG, WebP, DOCX`), false);
  }
};

// Busboy emits 'limit' when fileSize === limits.fileSize, so allow MAX_FILE_SIZE bytes
// inclusively and trigger 413 on MAX_FILE_SIZE + 1.
const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE + 1 },
  fileFilter,
});

export default upload;
