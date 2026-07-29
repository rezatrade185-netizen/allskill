import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

// Markdown files live OUTSIDE any statically-served directory (PRD Section 16 /
// PROJECT_RULES.md: "Never expose uploaded markdown files publicly").
export const SKILLS_STORAGE_DIR = path.join(process.cwd(), "uploads", "skills");

// Cover images ARE served publicly — only the markdown source is protected.
export const COVERS_STORAGE_DIR = path.join(process.cwd(), "uploads", "covers");

export async function ensureStorageDirs(): Promise<void> {
  await fs.mkdir(SKILLS_STORAGE_DIR, { recursive: true });
  await fs.mkdir(COVERS_STORAGE_DIR, { recursive: true });
}

export async function saveSkillMarkdown(content: string): Promise<{ filePath: string }> {
  const fileName = `${crypto.randomUUID()}.md`;
  const filePath = path.join(SKILLS_STORAGE_DIR, fileName);
  await fs.writeFile(filePath, content, "utf-8");
  return { filePath };
}

export async function readSkillMarkdown(filePath: string): Promise<string> {
  return fs.readFile(filePath, "utf-8");
}

export async function saveCoverImage(
  buffer: Buffer,
  originalName: string
): Promise<{ url: string; filePath: string }> {
  const ext = path.extname(originalName).toLowerCase() || ".jpg";
  const fileName = `${crypto.randomUUID()}${ext}`;
  const filePath = path.join(COVERS_STORAGE_DIR, fileName);
  await fs.writeFile(filePath, buffer);
  return { url: `/uploads/covers/${fileName}`, filePath };
}
