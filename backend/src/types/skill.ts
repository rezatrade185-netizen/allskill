export interface SkillRecord {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  cover_image_url: string | null;
  platform_id: string;
  category_id: string;
  license: string;
  is_free: boolean;
  price_amount: string; // numeric comes back as string from pg
  price_currency: string;
  current_version: string;
  release_notes: string;
  update_policy: string;
  file_path: string;
  file_hash: string;
  normalized_hash: string;
  file_size_bytes: number;
  download_count: number;
  status: string;
  created_at: Date;
  updated_at: Date;
}

export interface SkillWithRelations extends SkillRecord {
  platform_name: string;
  category_name: string;
  creator_username: string;
  creator_display_name: string;
  average_rating: number;
  review_count: number;
  fulfills_request_id: string | null;
}

export interface PublicSkill {
  id: string;
  title: string;
  description: string;
  coverImageUrl: string | null;
  platform: { id: string; name: string };
  category: { id: string; name: string };
  creator: { id: string; username: string; displayName: string };
  license: string;
  isFree: boolean;
  priceAmount: number;
  priceCurrency: string;
  currentVersion: string;
  releaseNotes: string;
  updatePolicy: string;
  downloadCount: number;
  averageRating: number;
  reviewCount: number;
  fulfillsRequestId: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export function toPublicSkill(skill: SkillWithRelations): PublicSkill {
  return {
    id: skill.id,
    title: skill.title,
    description: skill.description,
    coverImageUrl: skill.cover_image_url,
    platform: { id: skill.platform_id, name: skill.platform_name },
    category: { id: skill.category_id, name: skill.category_name },
    creator: {
      id: skill.creator_id,
      username: skill.creator_username,
      displayName: skill.creator_display_name,
    },
    license: skill.license,
    isFree: skill.is_free,
    priceAmount: Number(skill.price_amount),
    priceCurrency: skill.price_currency,
    currentVersion: skill.current_version,
    releaseNotes: skill.release_notes,
    updatePolicy: skill.update_policy,
    downloadCount: skill.download_count,
    averageRating: Number(skill.average_rating),
    reviewCount: skill.review_count,
    fulfillsRequestId: skill.fulfills_request_id,
    status: skill.status,
    createdAt: skill.created_at,
    updatedAt: skill.updated_at,
  };
}
