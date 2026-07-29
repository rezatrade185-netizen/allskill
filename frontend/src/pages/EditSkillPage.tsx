import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { Select } from "../components/Select";
import { useAuth } from "../hooks/useAuth";
import { ApiRequestError } from "../services/api";
import { fetchSkillForEdit, updateSkill } from "../services/skillService";
import { Skill } from "../types";

const LICENSES = ["Personal", "Commercial", "Team"] as const;
const UPDATE_POLICIES = [
  "Free Updates Forever",
  "Free Updates Until Skill Price Reaches $10",
  "Paid Upgrades",
  "Major Versions Only",
] as const;

export function EditSkillPage() {
  const { id } = useParams<{ id: string }>();
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [skill, setSkill] = useState<Skill | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [license, setLicense] = useState<(typeof LICENSES)[number]>("Personal");
  const [isFree, setIsFree] = useState(true);
  const [priceAmount, setPriceAmount] = useState("1");
  const [priceCurrency, setPriceCurrency] = useState<"USD" | "IRT">("USD");
  const [currentVersion, setCurrentVersion] = useState("");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [updatePolicy, setUpdatePolicy] = useState<(typeof UPDATE_POLICIES)[number]>(
    "Free Updates Forever"
  );
  const [status, setStatus] = useState<"published" | "unpublished">("published");

  useEffect(() => {
    if (!id) return;
    if (!token) {
      navigate("/login");
      return;
    }
    // Uses the owner-scoped lookup (GET /skills/:id/edit) so this page can
    // reload correctly even for an already-unpublished Skill — the public
    // GET /skills/:id only ever returns published Skills.
    fetchSkillForEdit(id, token)
      .then((s) => {
        setSkill(s);
        setTitle(s.title);
        setDescription(s.description);
        setLicense(s.license as (typeof LICENSES)[number]);
        setIsFree(s.isFree);
        setPriceAmount(String(s.priceAmount || 1));
        setPriceCurrency(s.priceCurrency);
        setCurrentVersion(s.currentVersion);
        setReleaseNotes(s.releaseNotes);
        setUpdatePolicy(s.updatePolicy as (typeof UPDATE_POLICIES)[number]);
        setStatus(s.status as "published" | "unpublished");
      })
      .catch(() => setError("This Skill couldn't be loaded, or you don't have access to edit it."))
      .finally(() => setIsLoading(false));
  }, [id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!id || !token) return;
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);
    try {
      const updated = await updateSkill(
        id,
        {
          title,
          description,
          license,
          isFree,
          priceAmount: isFree ? undefined : Number(priceAmount),
          priceCurrency,
          currentVersion,
          releaseNotes,
          updatePolicy,
        },
        token
      );
      setSkill(updated);
      setSuccess("Changes saved.");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to save changes");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusToggle() {
    if (!id || !token || !skill) return;
    const nextStatus = status === "published" ? "unpublished" : "published";
    setIsSubmitting(true);
    try {
      await updateSkill(id, { status: nextStatus }, token);
      setStatus(nextStatus);
      setSuccess(nextStatus === "published" ? "Skill republished." : "Skill unpublished.");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to update status");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <p className="text-center text-sm text-gray-500">Loading…</p>;
  }
  if (error && !skill) {
    return <Alert variant="error">{error}</Alert>;
  }
  if (skill && user?.id !== skill.creator.id) {
    return <Alert variant="error">You can only edit your own Skills.</Alert>;
  }

  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold">Edit Skill</h1>
          <Button variant="secondary" onClick={handleStatusToggle} isLoading={isSubmitting}>
            {status === "published" ? "Unpublish" : "Republish"}
          </Button>
        </div>

        {error && (
          <div className="mb-4">
            <Alert variant="error">{error}</Alert>
          </div>
        )}
        {success && (
          <div className="mb-4">
            <Alert variant="success">{success}</Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />

          <div className="flex flex-col gap-1">
            <label htmlFor="description" className="text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              id="description"
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <Select
            label="License"
            value={license}
            onChange={(e) => setLicense(e.target.value as (typeof LICENSES)[number])}
          >
            {LICENSES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </Select>

          <div className="flex items-center gap-2">
            <input
              id="isFree"
              type="checkbox"
              checked={isFree}
              onChange={(e) => setIsFree(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-brand-600"
            />
            <label htmlFor="isFree" className="text-sm text-gray-700">
              This Skill is free
            </label>
          </div>

          {!isFree && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Price"
                type="number"
                min="0"
                step="0.01"
                value={priceAmount}
                onChange={(e) => setPriceAmount(e.target.value)}
              />
              <Select
                label="Currency"
                value={priceCurrency}
                onChange={(e) => setPriceCurrency(e.target.value as "USD" | "IRT")}
              >
                <option value="USD">USD ($)</option>
                <option value="IRT">Iranian Toman (IRT)</option>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Current version"
              value={currentVersion}
              onChange={(e) => setCurrentVersion(e.target.value)}
            />
            <Select
              label="Update policy"
              value={updatePolicy}
              onChange={(e) => setUpdatePolicy(e.target.value as (typeof UPDATE_POLICIES)[number])}
            >
              {UPDATE_POLICIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="releaseNotes" className="text-sm font-medium text-gray-700">
              Release notes
            </label>
            <textarea
              id="releaseNotes"
              rows={3}
              value={releaseNotes}
              onChange={(e) => setReleaseNotes(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <Button type="submit" isLoading={isSubmitting}>
            Save changes
          </Button>
        </form>
      </Card>
    </div>
  );
}
