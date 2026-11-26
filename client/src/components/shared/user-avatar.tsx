"use client";

import { Avatar, AvatarFallback } from "../ui/avatar";

export interface UserAvatarProps {
  fullName?: string | null;
  email?: string | null;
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
  size = "default",
  className,
}: UserAvatarProps) {
  return (
    <Avatar size={size} className={className}>
      <AvatarFallback>{getInitials(fullName, email)}</AvatarFallback>
    </Avatar>
  );
}
