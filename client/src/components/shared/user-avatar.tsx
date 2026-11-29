"use client";

import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";

export interface UserAvatarProps {
  fullName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  size?: "default" | "sm" | "lg";
  className?: string;
}

function getInitials(fullName?: string | null, email?: string | null): string {
  const source = (fullName || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function UserAvatar({
  fullName,
  email,
  avatarUrl,
  size = "default",
  className,
}: UserAvatarProps) {
  return (
    <Avatar size={size} className={className}>
      {avatarUrl ? (
        <AvatarImage src={avatarUrl} alt={fullName || email || "User avatar"} />
      ) : null}
      <AvatarFallback>{getInitials(fullName, email)}</AvatarFallback>
    </Avatar>
  );
}
