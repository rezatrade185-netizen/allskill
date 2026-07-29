import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Card } from "../components/Card";
import { FollowButton } from "../components/FollowButton";
import { SkillCard } from "../components/SkillCard";
import { StarRating } from "../components/StarRating";
import { useAuth } from "../hooks/useAuth";
import { fetchPublicProfile } from "../services/userService";
import { searchSkills } from "../services/skillService";
import { CreatorProfile, Skill } from "../types";

export function CreatorProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user, token } = useAuth();

  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;
    setIsLoading(true);
    Promise.all([
      fetchPublicProfile(username, token),
      searchSkills({ creator: username, pageSize: 24 }),
    ])
      .then(([profileData, skillsData]) => {
        setProfile(profileData);
        setSkills(skillsData.skills);
      })
      .catch(() => setError("Creator not found."))
      .finally(() => setIsLoading(false));
  }, [username, token]);

  if (isLoading) {
    return <p className="text-center text-sm text-gray-500">Loading…</p>;
  }

  if (error || !profile) {
    return <Alert variant="error">{error ?? "Creator not found."}</Alert>;
  }

  const isOwnProfile = user?.username === profile.username;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Card className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{profile.displayName}</h1>
          <p className="text-sm text-gray-500">@{profile.username}</p>
          {profile.bio && <p className="mt-2 text-sm text-gray-700">{profile.bio}</p>}

          <div className="mt-4 flex flex-wrap gap-6 text-sm text-gray-600">
            <span>
              <span className="font-semibold text-gray-900">{profile.followersCount}</span> followers
            </span>
            <span>
              <span className="font-semibold text-gray-900">{profile.followingCount}</span> following
            </span>
            <span>
              <span className="font-semibold text-gray-900">{profile.publishedSkillsCount}</span> Skills
            </span>
            <span>
              <span className="font-semibold text-gray-900">{profile.totalDownloads}</span> downloads
            </span>
            <span className="flex items-center gap-1">
              <StarRating value={profile.averageRating} size="sm" />
              <span>{profile.averageRating.toFixed(1)}</span>
            </span>
          </div>
        </div>

        {!isOwnProfile && (
          <FollowButton username={profile.username} initialIsFollowing={profile.isFollowedByViewer} />
        )}
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Published Skills</h2>
        {skills.length === 0 ? (
          <p className="text-sm text-gray-500">No published Skills yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {skills.map((skill) => (
              <SkillCard key={skill.id} skill={skill} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
