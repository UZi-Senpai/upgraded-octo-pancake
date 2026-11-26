export type Role = "developer" | "client" | "admin";
export type JobStatus = "pending" | "accepted" | "rejected" | "completed" | "cancelled";

export interface UserBrief {
  id: number;
  name: string;
  username: string;
  avatar_url: string;
  role: Role;
}

export interface Profile {
  title: string;
  skills: string[];
  hourly_rate: number;
  portfolio_url: string;
  github_url: string;
}

export interface User extends UserBrief {
  email: string;
  bio: string;
  is_banned: boolean;
  created_at: string;
  profile: Profile | null;
}

export interface Review {
  id: number;
  job_id: number;
  rating: number;
  comment: string;
  created_at: string;
  client: UserBrief;
  job_title: string;
}

export interface DeveloperCard {
  id: number;
  name: string;
  username: string;
  avatar_url: string;
  bio: string;
  title: string;
  skills: string[];
  hourly_rate: number;
  avg_rating: number | null;
  review_count: number;
  completed_jobs: number;
}

export interface DeveloperDetail extends DeveloperCard {
  portfolio_url: string;
  github_url: string;
  created_at: string;
  reviews: Review[];
}

export interface Job {
  id: number;
  title: string;
  description: string;
  budget: number;
  status: JobStatus;
  created_at: string;
  updated_at: string;
  client: UserBrief;
  developer: UserBrief;
  review: Review | null;
  actions: JobStatus[];
  can_review: boolean;
}

export interface Message {
  id: number;
  body: string;
  created_at: string;
  sender: UserBrief;
}

export interface AdminJob {
  id: number;
  title: string;
  budget: number;
  status: JobStatus;
  created_at: string;
  client: UserBrief;
  developer: UserBrief;
  review: Review | null;
}

export interface Stats {
  users: number;
  developers: number;
  clients: number;
  banned: number;
  jobs: number;
  jobs_by_status: Record<string, number>;
  reviews: number;
  avg_rating: number | null;
  messages: number;
}
