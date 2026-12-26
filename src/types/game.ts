export type Language = 'fa' | 'en';
export type RoomStatus = 'LOBBY' | 'PLAYING' | 'FINISHED';
export type GameNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type RoomPhase = 'INTRO' | 'ACTIVE' | 'VOTING' | 'REVEAL' | 'LEADERBOARD' | 'PODIUM';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface QuizTopScorer {
  player_id: string;
  name: string;
  points: number;
}

export interface ClosestEntry {
  player_id: string;
  name: string;
  guess: number;
  diff: number;
  points: number;
}

export interface JokeOption {
  id: string;
  joke_text: string;
}

export interface WhoWinner {
  player_id: string;
  name: string;
  votes: number;
}

export interface SpeedMathProblem {
  expr: string;
  op: 'add' | 'sub' | 'mul';
  answer: number;
}

export interface SpeedMathScorer {
  player_id: string;
  name: string;
  expr: string;
  answer: number;
  points: number;
}

export interface RoundMeta {
  round_key?: string;
  game?: GameNumber;
  duration_sec?: number;
  scored?: boolean;
  step?: 'PICK_DIFFICULTY' | 'ACTING' | 'PICK_JOKE' | 'TELLING' | 'VOTING';

  // Game 1
  category?: string;
  question?: string;
  options?: string[];
  correct_index?: number;
  distribution?: number[];
  top_scorers?: QuizTopScorer[];

  // Game 2
  unit?: string;
  correct_number?: number;
  top_closest?: ClosestEntry[];

  // Game 3
  difficulty?: Difficulty;
  points?: number;
  word?: string;
  result?: 'success' | 'fail';
  awarded_family_points?: number;
  awarded_actor_bonus?: number;

  // Game 4
  letter?: string;
  required_count?: number;
  total_votes?: number;
  yes_votes?: number;
  no_votes?: number;
  passed?: boolean;
  awarded_points?: number;

  // Game 5
  offered_jokes?: JokeOption[];
  selected_joke_text?: string;
  is_custom_joke?: boolean;
  avg_rating?: number;

  // Game 6
  max_votes?: number;
  winners?: WhoWinner[];
  winner_ids?: string[];
  majority_voters_count?: number;

  // Game 7
  problems?: Record<string, SpeedMathProblem>;
  speed_math_scorers?: SpeedMathScorer[];
  correct_count?: number;
  total_submitted?: number;
}

export interface Room {
  id: string;
  code: string;
  language?: Language;
  status: RoomStatus;
  current_game: GameNumber;
  phase: RoomPhase;
  current_item_id: string | null;
  round_number: number;
  timer_ends_at: string | null;
  active_family_id: string | null;
  active_player_id: string | null;
  used_item_ids: string[];
  round_meta: RoundMeta;
  created_at: string;
  updated_at: string;
}

export interface Family {
  id: string;
  room_id: string;
  name: string;
  color: string;
  sort_order: number;
  created_at: string;
}

export interface Player {
  id: string;
  room_id: string;
  family_id: string;
  name: string;
  score: number;
  is_connected: boolean;
  created_at: string;
}

export interface GameItem {
  id: string;
  game_type: GameNumber;
  language?: Language;
  category: string | null;
  difficulty: Difficulty | null;
  content: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
}

export interface Submission {
  id: string;
  room_id: string;
  round_key: string;
  player_id: string;
  payload: Record<string, unknown>;
  points_awarded: number;
  submitted_at: string;
}

export interface PlayerSession {
  roomId: string;
  roomCode: string;
  playerId: string;
  playerToken: string;
  playerName: string;
  familyId: string;
  familyName: string;
}

export interface HostSession {
  roomId: string;
  roomCode: string;
  hostToken: string;
}

export interface FamilyStanding {
  family: Family;
  memberCount: number;
  totalScore: number;
  averageScore: number;
}

export interface PlayerStanding {
  player: Player;
  family: Family | undefined;
  rank: number;
}

export interface HostPreviewItem {
  id: string;
  category: string | null;
  difficulty: Difficulty | null;
  content: Record<string, unknown>;
  used: boolean;
}
