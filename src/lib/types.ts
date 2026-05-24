export type ID = string;

export interface User {
  id: ID;
  email: string;
  name: string;
  club?: string;
  role?: "scout" | "analyst" | "coach" | "admin";
  createdAt: string;
}

export interface Match {
  id: ID;
  homeTeam: string;
  awayTeam: string;
  competition?: string;
  date: string;
  status: "queued" | "processing" | "ready" | "failed";
  thumbnailUrl?: string;
}

export interface Player {
  id: ID;
  name: string;
  position: string;
  team: string;
  age: number;
  nationality?: string;
  photoUrl?: string;
}

export interface Formation {
  shape: string;
  players: Array<{ playerId: ID; x: number; y: number }>;
}

export interface ChatMessage {
  id: ID;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: unknown;
}
