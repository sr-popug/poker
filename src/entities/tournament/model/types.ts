export type TournamentStatus =
  | "announced"
  | "registration_closed"
  | "running"
  | "finished"
  | "cancelled";

export interface Tournament {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  venue: string;
  buyIn: number;
  maxPlayers: number;
  startingStack: number;
  levelDurationMin: number;
  status: TournamentStatus;
  createdBy: string | null;
  notifiedAt: string | null;
  createdAt: string;
}

export interface MyRegistration {
  id: string;
  status: "pending_payment" | "confirmed" | "waitlist" | "cancelled";
  paymentId: string | null;
  paymentStatus: "pending" | "paid" | "failed" | "refunded" | null;
}

export interface TournamentSummary extends Tournament {
  occupied: number;
  waitlistCount: number;
  seatsLeft: number;
  isFull: boolean;
  myRegistration: MyRegistration | null;
}

export interface PublicParticipant {
  userId: string;
  fullName: string;
  username: string | null;
  photoUrl: string | null;
  registrationStatus: "pending_payment" | "confirmed" | "waitlist" | "cancelled";
  place: number | null;
  chips: number | null;
}

export interface AdminParticipant extends PublicParticipant {
  telegramId: number;
  userStatus: "new" | "active" | "blocked";
  paymentStatus: "pending" | "paid" | "failed" | "refunded" | null;
  paymentId: string | null;
  registeredAt: string;
}

export interface ResultRow {
  userId: string;
  fullName: string;
  username: string | null;
  place: number;
  chips: number;
  points: number;
}

export interface TournamentDetails {
  tournament: TournamentSummary;
  participants: PublicParticipant[];
  results: ResultRow[];
}

export interface AdminTournamentDetails {
  tournament: TournamentSummary;
  participants: AdminParticipant[];
  results: ResultRow[];
}

export function isRegistrationOpen(tournament: Pick<Tournament, "status" | "startsAt">) {
  return (
    tournament.status === "announced" &&
    new Date(tournament.startsAt).getTime() > Date.now()
  );
}

export function canCancelRegistration(
  tournament: Pick<Tournament, "status" | "startsAt">,
) {
  return (
    (tournament.status === "announced" ||
      tournament.status === "registration_closed") &&
    new Date(tournament.startsAt).getTime() > Date.now()
  );
}

export function isUpcoming(tournament: Pick<Tournament, "status" | "startsAt">) {
  return (
    tournament.status !== "finished" &&
    tournament.status !== "cancelled" &&
    new Date(tournament.startsAt).getTime() > Date.now() - 6 * 3_600_000
  );
}
