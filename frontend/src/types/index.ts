export interface PublicUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  isAdmin: boolean;
  createdAt: string;
}

export interface AuthResponse {
  user: PublicUser;
  token: string;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  code: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface Lookup {
  id: string;
  name: string;
  slug: string;
}

export interface Skill {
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
  priceCurrency: "USD" | "IRT";
  currentVersion: string;
  releaseNotes: string;
  updatePolicy: string;
  downloadCount: number;
  averageRating: number;
  reviewCount: number;
  fulfillsRequestId: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SkillSearchResult {
  skills: Skill[];
  pagination: Pagination;
}

export interface RuleWarning {
  rule: string;
  message: string;
}

export interface UploadSkillResult {
  skill: Skill;
  warnings: RuleWarning[];
}

export interface Purchase {
  id: string;
  skillId: string;
  skillTitle: string;
  buyerId: string;
  sellerId: string;
  salePriceAmount: number;
  salePriceCurrency: string;
  commissionRate: number;
  commissionAmount: number;
  netEarningsAmount: number;
  paymentProvider: string;
  paymentStatus: string;
  createdAt: string;
}

export interface WalletCurrencyBalance {
  pending: number;
  available: number;
  totalEarnings: number;
}

export interface Wallet {
  usd: WalletCurrencyBalance;
  irt: WalletCurrencyBalance;
}

export interface WalletTransaction {
  id: string;
  type: string;
  amount: number;
  currency: string;
  balanceType: string;
  description: string | null;
  createdAt: string;
}

export interface Withdrawal {
  id: string;
  amount: number;
  currency: string;
  destination: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  skillId: string;
  reviewer: { id: string; username: string; displayName: string };
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface CreatorProfile extends PublicUser {
  followersCount: number;
  followingCount: number;
  publishedSkillsCount: number;
  averageRating: number;
  totalDownloads: number;
  isFollowedByViewer: boolean;
}

export interface FollowedUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface CreatorDashboard {
  skills: { published: number; draft: number; free: number; paid: number };
  totalDownloads: number;
  totalSales: number;
  wallet: Wallet;
  withdrawalRequests: Withdrawal[];
  recentOrders: Purchase[];
}

export interface BuyerDashboard {
  purchasedSkills: Purchase[];
  freeDownloads: { skillId: string; title: string; downloadedAt: string }[];
  reviews: Review[];
  followingCreators: FollowedUser[];
}

export interface SkillRequest {
  id: string;
  title: string;
  description: string;
  category: { id: string; name: string };
  platform: { id: string; name: string };
  requester: { id: string; username: string; displayName: string };
  suggestedBudgetAmount: number | null;
  suggestedBudgetCurrency: string | null;
  status: "open" | "fulfilled" | "closed";
  fulfillingSkills: { id: string; title: string; creatorUsername: string }[];
  createdAt: string;
}

export interface MarketplaceStats {
  totalUsers: number;
  totalSkills: number;
  publishedSkills: number;
  totalPurchases: number;
  totalRevenue: { usd: number; irt: number };
  totalCommission: { usd: number; irt: number };
  pendingWithdrawals: number;
  pendingDuplicateFlags: number;
}

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  isAdmin: boolean;
  isDeactivated: boolean;
  createdAt: string;
}

export interface AdminSkill {
  id: string;
  title: string;
  status: string;
  isFree: boolean;
  priceAmount: number;
  priceCurrency: string;
  downloadCount: number;
  isDeleted: boolean;
  creatorUsername: string;
  platform: string;
  category: string;
  createdAt: string;
}

export interface AdminDuplicateFlag {
  id: string;
  skillId: string;
  skillTitle: string;
  similarSkillId: string;
  similarSkillTitle: string;
  similarityScore: number;
  status: string;
  createdAt: string;
}

export interface AdminWithdrawal extends Withdrawal {
  username: string;
}

export interface CatalogEntry {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
}
