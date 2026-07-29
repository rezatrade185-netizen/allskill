import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { StarRating } from "../components/StarRating";
import { API_ORIGIN } from "../services/api";
import { fetchSkill, triggerSkillDownload } from "../services/skillService";
import { fetchMyPurchases, purchaseSkill } from "../services/purchaseService";
import { fetchSkillReviews, submitReview } from "../services/reviewService";
import { Review, Skill } from "../types";
import { useAuth } from "../hooks/useAuth";

function formatPrice(skill: Skill): string {
  if (skill.isFree) return "Free";
  if (skill.priceCurrency === "USD") return `$${skill.priceAmount.toFixed(2)}`;
  return `${skill.priceAmount.toLocaleString()} IRT`;
}

export function SkillDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [skill, setSkill] = useState<Skill | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const [hasPurchased, setHasPurchased] = useState(false);
  const [isBuying, setIsBuying] = useState(false);
  const [buyError, setBuyError] = useState<string | null>(null);
  const [buySuccess, setBuySuccess] = useState(false);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchSkill(id)
      .then(setSkill)
      .catch(() => setError("Skill not found."))
      .finally(() => setIsLoading(false));
  }, [id]);

  function loadReviews() {
    if (!id) return;
    fetchSkillReviews(id).then(setReviews).catch(() => undefined);
  }

  useEffect(loadReviews, [id]);

  useEffect(() => {
    if (!token || !id) return;
    fetchMyPurchases(token)
      .then((purchases) => setHasPurchased(purchases.some((p) => p.skillId === id)))
      .catch(() => undefined);
  }, [token, id, buySuccess]);

  async function handleDownload() {
    if (!skill) return;
    if (!user || !token) {
      navigate("/login");
      return;
    }
    setDownloadError(null);
    setIsDownloading(true);
    try {
      await triggerSkillDownload(skill.id, token, `${skill.title}.md`);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Download failed");
    } finally {
      setIsDownloading(false);
    }
  }

  async function handleBuy() {
    if (!skill) return;
    if (!user || !token) {
      navigate("/login");
      return;
    }
    setBuyError(null);
    setIsBuying(true);
    try {
      const provider = skill.priceCurrency === "USD" ? "crypto" : "iranian_gateway";
      await purchaseSkill(skill.id, provider, token);
      setBuySuccess(true);
    } catch (err) {
      setBuyError(err instanceof Error ? err.message : "Purchase failed");
    } finally {
      setIsBuying(false);
    }
  }

  async function handleSubmitReview(e: FormEvent) {
    e.preventDefault();
    if (!skill) return;
    if (!user || !token) {
      navigate("/login");
      return;
    }
    setReviewError(null);
    setIsSubmittingReview(true);
    try {
      await submitReview(skill.id, reviewRating, reviewComment || undefined, token);
      setReviewComment("");
      loadReviews();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : "Failed to submit review");
    } finally {
      setIsSubmittingReview(false);
    }
  }

  if (isLoading) {
    return <p className="text-center text-sm text-gray-500">Loading…</p>;
  }

  if (error || !skill) {
    return <Alert variant="error">{error ?? "Skill not found."}</Alert>;
  }

  const coverSrc = skill.coverImageUrl ? `${API_ORIGIN}${skill.coverImageUrl}` : null;
  const isOwner = user?.id === skill.creator.id;
  const isEligibleToDownload = skill.isFree || isOwner || hasPurchased;
  const providerName = skill.priceCurrency === "USD" ? "Cryptocurrency" : "Iranian Bank Gateway";

  return (
    <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-3">
      <div className="md:col-span-2">
        <div className="mb-4 h-64 overflow-hidden rounded-xl bg-gray-100">
          {coverSrc ? (
            <img src={coverSrc} alt={skill.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-400">
              No cover image
            </div>
          )}
        </div>

        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{skill.title}</h1>
            <p className="mt-1 text-sm text-gray-500">
              by{" "}
              <Link to={`/creators/${skill.creator.username}`} className="text-brand-600 hover:underline">
                @{skill.creator.username}
              </Link>{" "}
              · {skill.platform.name} · {skill.category.name}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <StarRating value={skill.averageRating} size="sm" />
              <span className="text-sm text-gray-500">
                {skill.averageRating.toFixed(1)} ({skill.reviewCount} review
                {skill.reviewCount === 1 ? "" : "s"})
              </span>
            </div>
          </div>
          {isOwner && (
            <Link to={`/skills/${skill.id}/edit`}>
              <Button variant="secondary">Edit</Button>
            </Link>
          )}
        </div>

        <p className="mt-4 whitespace-pre-wrap text-gray-700">{skill.description}</p>

        <Card className="mt-6">
          <h2 className="mb-2 text-sm font-semibold text-gray-900">
            Version {skill.currentVersion}
          </h2>
          <p className="text-sm text-gray-600">{skill.releaseNotes}</p>
          <p className="mt-2 text-xs text-gray-400">Update policy: {skill.updatePolicy}</p>
        </Card>

        <div className="mt-6">
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Reviews</h2>

          {!isOwner && (
            <Card className="mb-4">
              {reviewError && (
                <div className="mb-3">
                  <Alert variant="error">{reviewError}</Alert>
                </div>
              )}
              <form onSubmit={handleSubmitReview} className="flex flex-col gap-3">
                <StarRating value={reviewRating} onChange={setReviewRating} />
                <textarea
                  rows={2}
                  placeholder="Share your thoughts (optional)"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                />
                <Button type="submit" isLoading={isSubmittingReview} className="self-start">
                  Submit review
                </Button>
                <p className="text-xs text-gray-400">
                  {skill.isFree
                    ? "You must download this Skill before reviewing it."
                    : "You must purchase this Skill before reviewing it."}
                </p>
              </form>
            </Card>
          )}

          {reviews.length === 0 ? (
            <p className="text-sm text-gray-500">No reviews yet.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {reviews.map((r) => (
                <li key={r.id}>
                  <Card>
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/creators/${r.reviewer.username}`}
                        className="text-sm font-medium text-gray-900 hover:underline"
                      >
                        @{r.reviewer.username}
                      </Link>
                      <StarRating value={r.rating} size="sm" />
                    </div>
                    {r.comment && <p className="mt-1 text-sm text-gray-600">{r.comment}</p>}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div>
        <Card className="flex flex-col gap-4">
          <div className="text-2xl font-bold text-brand-700">{formatPrice(skill)}</div>
          <dl className="flex flex-col gap-1 text-sm text-gray-600">
            <div className="flex justify-between">
              <dt>License</dt>
              <dd>{skill.license}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Downloads</dt>
              <dd>{skill.downloadCount}</dd>
            </div>
          </dl>

          {downloadError && <Alert variant="error">{downloadError}</Alert>}
          {buyError && <Alert variant="error">{buyError}</Alert>}
          {buySuccess && <Alert variant="success">Purchase complete — you can now download this Skill.</Alert>}

          {isEligibleToDownload ? (
            <Button onClick={handleDownload} isLoading={isDownloading}>
              Download
            </Button>
          ) : isOwner ? (
            <p className="text-sm text-gray-500">This is your own Skill.</p>
          ) : (
            <>
              <Button onClick={handleBuy} isLoading={isBuying}>
                Buy for {formatPrice(skill)}
              </Button>
              <p className="text-xs text-gray-400">
                Paid via {providerName} (mock payment for MVP)
              </p>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
