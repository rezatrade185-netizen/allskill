export interface RuleViolation {
  rule: string;
  message: string;
}

export interface RuleWarning {
  rule: string;
  message: string;
}

export interface RuleEngineResult {
  errors: RuleViolation[];
  warnings: RuleWarning[];
}

const MAX_FILE_SIZE_BYTES = 1_000_000; // 1 MB
const MIN_DESCRIPTION_LENGTH = 20;
const ALLOWED_EXTENSION = ".md";

interface RuleEngineInput {
  fileName: string;
  fileSizeBytes: number;
  markdownContent: string;
  description: string;
}

/**
 * Deterministic Rule Engine (PRD Section 18). No AI is used, per
 * PROJECT_RULES.md. Blocking rules (extension, size, required content,
 * required metadata) return errors; softer quality checks return warnings
 * instead of blocking the upload, matching the PRD's preference.
 */
export function runRuleEngine(input: RuleEngineInput): RuleEngineResult {
  const errors: RuleViolation[] = [];
  const warnings: RuleWarning[] = [];

  // Allowed file extension — blocking
  if (!input.fileName.toLowerCase().endsWith(ALLOWED_EXTENSION)) {
    errors.push({
      rule: "allowed_extension",
      message: "Only .md (Markdown) files are supported.",
    });
  }

  // Maximum file size — blocking
  if (input.fileSizeBytes > MAX_FILE_SIZE_BYTES) {
    errors.push({
      rule: "max_file_size",
      message: `File exceeds the maximum size of ${MAX_FILE_SIZE_BYTES / 1_000_000} MB.`,
    });
  }

  // File must not be empty — blocking
  if (input.markdownContent.trim().length === 0) {
    errors.push({
      rule: "required_metadata",
      message: "The markdown file must not be empty.",
    });
  }

  // Valid markdown headings — warning
  if (!/^#{1,6}\s+.+/m.test(input.markdownContent)) {
    warnings.push({
      rule: "valid_markdown_headings",
      message: "No markdown heading was found. Consider adding a title heading (e.g. '# Skill Name').",
    });
  }

  // Description minimum length — warning
  if (input.description.trim().length < MIN_DESCRIPTION_LENGTH) {
    warnings.push({
      rule: "description_min_length",
      message: `Description is shorter than ${MIN_DESCRIPTION_LENGTH} characters. A longer description helps buyers understand the Skill.`,
    });
  }

  return { errors, warnings };
}
