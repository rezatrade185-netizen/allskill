import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "./Button";
import { useAuth } from "../hooks/useAuth";
import { followCreator, unfollowCreator } from "../services/followService";

interface FollowButtonProps {
  username: string;
  initialIsFollowing: boolean;
  onChange?: (isFollowing: boolean) => void;
}

export function FollowButton({ username, initialIsFollowing, onChange }: FollowButtonProps) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function toggle() {
    if (!token) {
      navigate("/login");
      return;
    }
    setIsSubmitting(true);
    try {
      if (isFollowing) {
        await unfollowCreator(username, token);
        setIsFollowing(false);
        onChange?.(false);
      } else {
        await followCreator(username, token);
        setIsFollowing(true);
        onChange?.(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Button variant={isFollowing ? "secondary" : "primary"} isLoading={isSubmitting} onClick={toggle}>
      {isFollowing ? "Following" : "Follow"}
    </Button>
  );
}
