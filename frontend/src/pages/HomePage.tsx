import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Select } from "../components/Select";
import { SkillCard } from "../components/SkillCard";
import { Lookup, Skill } from "../types";
import { fetchCategories, fetchPlatforms, fetchTrendingSkills, searchSkills } from "../services/skillService";
import { ApiRequestError } from "../services/api";

export function HomePage() {
  const [platforms, setPlatforms] = useState<Lookup[]>([]);
  const [categories, setCategories] = useState<Lookup[]>([]);
  const [trending, setTrending] = useState<Skill[]>([]);

  const [q, setQ] = useState("");
  const [platform, setPlatform] = useState("");
  const [category, setCategory] = useState("");
  const [pricing, setPricing] = useState<"" | "free" | "paid">("");

  const [skills, setSkills] = useState<Skill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPlatforms().then(setPlatforms).catch(() => undefined);
    fetchCategories().then(setCategories).catch(() => undefined);
    fetchTrendingSkills(6).then(setTrending).catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    searchSkills({
      q: q || undefined,
      platform: platform || undefined,
      category: category || undefined,
      pricing: pricing || undefined,
      pageSize: 24,
    })
      .then((result) => {
        if (!cancelled) setSkills(result.skills);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiRequestError ? err.message : "Failed to load Skills");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [q, platform, category, pricing]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 py-6 text-center">
        <h1 className="text-3xl font-bold text-gray-900">
          The easiest place to buy and sell AI Skills
        </h1>
        <p className="max-w-xl text-gray-600">
          Browse reusable AI Skills for Claude, ChatGPT, Cursor, Gemini and more.
        </p>
        <Link to="/skills/new">
          <Button className="mt-2">Upload a Skill</Button>
        </Link>
      </div>

      {trending.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">🔥 Trending</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {trending.map((skill) => (
              <SkillCard key={skill.id} skill={skill} />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <Input
          label="Search"
          placeholder="Title or description…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Select label="Platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
          <option value="">All platforms</option>
          {platforms.map((p) => (
            <option key={p.id} value={p.slug}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          label="Pricing"
          value={pricing}
          onChange={(e) => setPricing(e.target.value as "" | "free" | "paid")}
        >
          <option value="">Free & Paid</option>
          <option value="free">Free only</option>
          <option value="paid">Paid only</option>
        </Select>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading Skills…</p>
      ) : skills.length === 0 ? (
        <p className="text-center text-sm text-gray-500">No Skills match your filters yet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => (
            <SkillCard key={skill.id} skill={skill} />
          ))}
        </div>
      )}
    </div>
  );
}
