import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { Select } from "../components/Select";
import { useAuth } from "../hooks/useAuth";
import { ApiRequestError } from "../services/api";
import { fetchCategories, fetchPlatforms, uploadSkill } from "../services/skillService";
import { fetchSkillRequest } from "../services/skillRequestService";
import { Lookup, RuleWarning } from "../types";

const LICENSES = ["Personal", "Commercial", "Team"] as const;

export function UploadSkillPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fulfillsRequestId = searchParams.get("fulfills") ?? undefined;

  const [platforms, setPlatforms] = useState<Lookup[]>([]);
  const [categories, setCategories] = useState<Lookup[]>([]);
  const [fulfillsTitle, setFulfillsTitle] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [platformId, setPlatformId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [license, setLicense] = useState<(typeof LICENSES)[number]>("Personal");
  const [isFree, setIsFree] = useState(true);
  const [priceAmount, setPriceAmount] = useState("1");
  const [priceCurrency, setPriceCurrency] = useState<"USD" | "IRT">("USD");
  const [markdownFile, setMarkdownFile] = useState<File | null>(null);
  const [coverImage, setCoverImage] = useState<File | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<RuleWarning[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (fulfillsRequestId) {
      fetchSkillRequest(fulfillsRequestId)
        .then((r) => setFulfillsTitle(r.title))
        .catch(() => undefined);
    }
  }, [fulfillsRequestId]);

  useEffect(() => {
    fetchPlatforms().then((list) => {
      setPlatforms(list);
      if (list[0]) setPlatformId(list[0].id);
    });
    fetchCategories().then((list) => {
      setCategories(list);
      if (list[0]) setCategoryId(list[0].id);
    });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setWarnings([]);

    if (!token) {
      navigate("/login");
      return;
    }
    if (!markdownFile) {
      setError("Please choose a Markdown (.md) file for the Skill.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await uploadSkill(
        {
          title,
          description,
          platformId,
          categoryId,
          license,
          isFree,
          priceAmount: isFree ? undefined : Number(priceAmount),
          priceCurrency,
          markdownFile,
          coverImage: coverImage ?? undefined,
          fulfillsRequestId,
        },
        token
      );
      setWarnings(result.warnings);
      navigate(`/skills/${result.skill.id}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Upload failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <h1 className="mb-4 text-xl font-semibold">Upload a Skill</h1>

        {fulfillsRequestId && (
          <div className="mb-4">
            <Alert variant="info">
              This Skill will fulfill the request{fulfillsTitle ? `: "${fulfillsTitle}"` : "."}
            </Alert>
          </div>
        )}

        {error && (
          <div className="mb-4">
            <Alert variant="error">{error}</Alert>
          </div>
        )}
        {warnings.length > 0 && (
          <div className="mb-4 flex flex-col gap-2">
            {warnings.map((w) => (
              <Alert key={w.rule} variant="info">
                {w.message}
              </Alert>
            ))}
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

          <div className="grid grid-cols-2 gap-3">
            <Select label="Platform" value={platformId} onChange={(e) => setPlatformId(e.target.value)}>
              {platforms.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Select label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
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
                required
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

          <div className="flex flex-col gap-1">
            <label htmlFor="skillFile" className="text-sm font-medium text-gray-700">
              Skill file (.md)
            </label>
            <input
              id="skillFile"
              type="file"
              accept=".md"
              required
              onChange={(e) => setMarkdownFile(e.target.files?.[0] ?? null)}
              className="text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="coverImage" className="text-sm font-medium text-gray-700">
              Cover image (optional)
            </label>
            <input
              id="coverImage"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setCoverImage(e.target.files?.[0] ?? null)}
              className="text-sm"
            />
          </div>

          <Button type="submit" isLoading={isSubmitting}>
            Publish Skill
          </Button>
        </form>
      </Card>
    </div>
  );
}
