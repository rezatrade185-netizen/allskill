import multer from "multer";

const MAX_MARKDOWN_SIZE_BYTES = 1_000_000; // 1 MB
const MAX_IMAGE_SIZE_BYTES = 5_000_000; // 5 MB
const ALLOWED_IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

// Files are kept in memory only long enough to validate + hash + persist
// them ourselves under a non-public directory (see utils/storage.ts).
const memoryStorage = multer.memoryStorage();

function fileFilter(
  _req: unknown,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) {
  if (file.fieldname === "skillFile") {
    if (!file.originalname.toLowerCase().endsWith(".md")) {
      cb(new Error("Only .md (Markdown) files are supported."));
      return;
    }
  }
  if (file.fieldname === "coverImage") {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(new Error("Cover image must be JPEG, PNG, or WebP."));
      return;
    }
  }
  cb(null, true);
}

// Used when creating a Skill: accepts the markdown file (required) and an
// optional cover image in the same multipart request.
export const uploadSkillFiles = multer({
  storage: memoryStorage,
  limits: { fileSize: Math.max(MAX_MARKDOWN_SIZE_BYTES, MAX_IMAGE_SIZE_BYTES) },
  fileFilter,
}).fields([
  { name: "skillFile", maxCount: 1 },
  { name: "coverImage", maxCount: 1 },
]);

export { MAX_MARKDOWN_SIZE_BYTES, MAX_IMAGE_SIZE_BYTES };
