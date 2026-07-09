export interface User {
  username: string;
  phone: string;
  fullName: string;
  bio: string;
  avatar: string;
  followers: string[];
  following: string[];
}

export interface Comment {
  id: string;
  username: string;
  fullName: string;
  avatar: string;
  text: string;
  timestamp: string;
}

export interface Post {
  id: string;
  username: string;
  fullName: string;
  avatar: string;
  text: string;
  imageUrl?: string;
  category: string;
  timestamp: string;
  likes: string[];
  comments: Comment[];
}

export type Language = "fa" | "en" | "ar";

export type Theme = "light" | "dark" | "resistance";
