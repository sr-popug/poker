export type UserRole = "member" | "admin";
export type UserStatus = "new" | "active" | "blocked";
export type OnboardingStep = "name" | "birth_date" | "consent" | "done";

export interface User {
  id: string;
  telegramId: number;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  photoUrl: string | null;
  fullName: string | null;
  birthDate: string | null;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  onboardingStep: OnboardingStep;
  consentAt: string | null;
  blockedAt: string | null;
  blockReason: string | null;
  createdAt: string;
}

export interface UserStats {
  played: number;
  wins: number;
  points: number;
  bestPlace: number | null;
  bestStack: number;
  rank: number | null;
  totalRankedPlayers: number;
}

export interface UserResult {
  id: string;
  tournamentId: string;
  tournamentTitle: string;
  startsAt: string;
  buyIn: number;
  place: number;
  chips: number;
  points: number;
  players: number;
}

export interface UserUpcomingRegistration {
  registrationId: string;
  registrationStatus: "confirmed" | "pending_payment" | "waitlist";
  tournamentId: string;
  title: string;
  startsAt: string;
  venue: string;
  buyIn: number;
}

export interface LeaderboardEntry {
  userId: string;
  fullName: string;
  username: string | null;
  photoUrl: string | null;
  points: number;
  bestStack: number;
  played: number;
  rank: number;
}

export interface AdminUserListItem extends User {
  played: number;
  points: number;
  bestStack: number;
}

export interface MeResponse {
  user: User;
  stats: UserStats;
  recentResults: UserResult[];
  upcomingRegistrations: UserUpcomingRegistration[];
  isAdmin: boolean;
}

export interface AdminUserDetails {
  user: User;
  stats: UserStats;
  results: UserResult[];
  registrations: UserUpcomingRegistration[];
}

export function isOnboarded(user: Pick<User, "fullName" | "birthDate" | "consentAt">) {
  return Boolean(user.fullName && user.birthDate && user.consentAt);
}

export function getDisplayName(
  user: Pick<User, "fullName" | "firstName" | "username">,
) {
  return user.fullName ?? user.firstName ?? user.username ?? "Участник";
}

export function getUserInitials(name: string) {
  const parts = name
    .replace(/[^\p{L}\s-]/gu, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "♠";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
