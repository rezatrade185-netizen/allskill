import { Link } from "react-router-dom";
import { Skill } from "../types";
import { API_ORIGIN } from "../services/api";
import { Card } from "./Card";

function formatPrice(skill: Skill): string {
  if (skill.isFree) return "Free";
  if (skill.priceCurrency === "USD") return `$${skill.priceAmount.toFixed(2)}`;
  return `${skill.priceAmount.toLocaleString()} IRT`;
}

export function SkillCard({ skill }: { skill: Skill }) {
  const coverSrc = skill.coverImageUrl ? `${API_ORIGIN}${skill.coverImageUrl}` : null;

  return (
    <Link to={`/skills/${skill.id}`}>
      <Card className="flex h-full flex-col gap-3 transition-shadow hover:shadow-md">
        <div className="flex h-32 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
          {coverSrc ? (
            <img src={coverSrc} alt={skill.title} className="h-full w-full object-cover" />
          ) : (
            <span className="text-sm text-gray-400">No cover image</span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <h3 className="font-semibold text-gray-900">{skill.title}</h3>
          <p className="line-clamp-2 text-sm text-gray-600">{skill.description}</p>
        </div>
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>
            {skill.platform.name} · {skill.category.name}
          </span>
          <span className="font-medium text-brand-700">{formatPrice(skill)}</span>
        </div>
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>by @{skill.creator.username}</span>
          {skill.reviewCount > 0 && (
            <span className="flex items-center gap-1">
              <span className="text-yellow-500">★</span>
              {skill.averageRating.toFixed(1)} ({skill.reviewCount})
            </span>
          )}
        </div>
      </Card>
    </Link>
  );
}
