// Central type definitions for the portfolio and its CMS.

export type SectionId =
  | "hero"
  | "about"
  | "skills"
  | "certifications"
  | "projects"
  | "experience"
  | "events"
  | "resume"
  | "contact";

export const PROJECT_CATEGORIES = [
  "Cloud Computing",
  "DevOps",
  "Networking",
  "Cybersecurity",
  "Web Development",
  "Automation",
] as const;

export const EVENT_CATEGORIES = [
  "Technology Conferences",
  "College Events",
  "Technical Workshops",
  "Hackathons",
  "Seminars",
  "Cloud Computing Events",
  "AWS Events",
  "Oracle Events",
  "Networking Events",
  "Cybersecurity Events",
  "Meetups",
  "Certifications & Award Ceremonies",
  "Team Activities",
  "Other Professional Experiences",
] as const;

export const EXPERIENCE_TYPES = [
  { value: "education", label: "Education" },
  { value: "internship", label: "Internship" },
  { value: "employment", label: "Employment" },
  { value: "training", label: "Technical Training" },
  { value: "milestone", label: "Learning Milestone" },
  { value: "personal-project", label: "Personal Project" },
] as const;

export const SOCIAL_PLATFORMS = {
  github: "GitHub",
  linkedin: "LinkedIn",
  x: "X (Twitter)",
  medium: "Medium",
  reddit: "Reddit",
  quora: "Quora",
  youtube: "YouTube",
  facebook: "Facebook",
  instagram: "Instagram",
  credly: "Credly",
  stackoverflow: "Stack Overflow",
  "dev-to": "DEV Community",
  hashnode: "Hashnode",
  bluesky: "Bluesky",
  mastodon: "Mastodon",
  threads: "Threads",
  discord: "Discord",
  telegram: "Telegram",
  whatsapp: "WhatsApp",
  website: "Website",
  other: "Other",
} as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];
export type EventCategory = (typeof EVENT_CATEGORIES)[number];
export type ExperienceType = (typeof EXPERIENCE_TYPES)[number]["value"];
export type CertStatus = "completed" | "in-progress";
export type ProjectStatus = "completed" | "in-progress" | "planned";
export type EventStatus = "draft" | "published" | "archived";

export interface Social {
  id: string;
  visible: boolean;
  platform: string;
  label: string;
  url: string;
}

export interface SkillCategory {
  id: string;
  visible: boolean;
  name: string;
  description: string;
}

export interface Skill {
  id: string;
  visible: boolean;
  name: string;
  categoryId: string;
  icon: string;
  url: string;
}

export interface Certification {
  id: string;
  visible: boolean;
  name: string;
  issuer: string;
  issueDate: string;
  credentialId: string;
  verifyUrl: string;
  status: CertStatus;
  technologies: string[];
  badge: string;
  description: string;
}

export interface WorkflowStep {
  technology: string;
  label: string;
}

export interface Project {
  id: string;
  visible: boolean;
  title: string;
  category: ProjectCategory;
  status: ProjectStatus;
  summary: string;
  description: string;
  technologies: string[];
  workflow: WorkflowStep[];
  features: string[];
  architecture: string;
  learned: string;
  github: string;
  demo: string;
  thumbnail: string;
  screenshots: string[];
  featured: boolean;
}

export interface Experience {
  id: string;
  visible: boolean;
  type: ExperienceType;
  title: string;
  organization: string;
  location: string;
  period: string;
  description: string;
  url: string;
  document: string;
  documentName: string;
}

export interface EventFile {
  id: string;
  name: string;
  src: string;
  type: string;
}

export interface EventPhoto {
  id: string;
  src: string;
  thumb: string;
  caption: string;
  alt: string;
  featured: boolean;
  width: number;
  height: number;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  category: EventCategory;
  status: EventStatus;
  showOnHome: boolean;
  cover: string;
  posters: EventFile[];
  certificates: EventFile[];
  photos: EventPhoto[];
  updatedAt: string;
}

export interface ResumeFile {
  fileName: string;
  dataUrl: string;
  size: number;
  updatedAt: string;
  showDownload: boolean;
  requireUnlock: boolean;
}

export interface Theme {
  defaultMode: "dark" | "light";
  allowThemeToggle: boolean;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  bgDark: string;
  bgLight: string;
  radius: "none" | "sm" | "md" | "lg" | "xl";
  font: "sans" | "serif" | "mono";
  fontScale: number;
  cardStyle: "glass" | "solid" | "outline";
  buttonStyle: "pill" | "rounded" | "square";
  spacing: "compact" | "comfortable" | "spacious";
}

export interface Animations {
  enabled: boolean;
  autoRotatePhotos: boolean;
  intensity: "subtle" | "normal" | "expressive";
  scrollEffects: boolean;
}

export interface Hero {
  heading: string;
  description: string;
  animatedWords: string[];
  backgroundImage: string;
  showResumeButton: boolean;
  showProjectsButton: boolean;
  showContactButton: boolean;
  resumeLabel: string;
  projectsLabel: string;
  contactLabel: string;
}

export interface About {
  paragraphs: string[];
  philosophy: string;
  careerGoals: string;
  careerFocus: string;
  currentLearning: string[];
  technicalInterests: string[];
  images: string[];
}

export interface Profile {
  name: string;
  headline: string;
  professionalIdentity: string[];
  introduction: string;
  location: string;
  email: string;
  photos: string[];
  logoText: string;
  logoImage: string;
  education: string;
  college: string;
}

export interface NavItem {
  id: string;
  visible: boolean;
  label: string;
  target: SectionId;
}

export interface SectionConfig {
  id: SectionId;
  label: string;
  heading: string;
  description: string;
  visible: boolean;
}

export interface Footer {
  description: string;
  copyright: string;
  showSocials: boolean;
  showLocation: boolean;
}

export interface Seo {
  title: string;
  description: string;
  keywords: string;
  siteUrl: string;
  ogImage: string;
  twitterHandle: string;
  indexable: boolean;
}

export interface Integrations {
  web3formsKey: string;
  githubUsername: string;
}

export interface SiteContent {
  updatedAt: string;
  profile: Profile;
  hero: Hero;
  about: About;
  socials: Social[];
  skillCategories: SkillCategory[];
  skills: Skill[];
  certifications: Certification[];
  projects: Project[];
  experience: Experience[];
  events: EventItem[];
  resume: ResumeFile;
  theme: Theme;
  animations: Animations;
  sections: SectionConfig[];
  navItems: NavItem[];
  footer: Footer;
  seo: Seo;
  integrations: Integrations;
}

export interface MediaAsset {
  id: string;
  name: string;
  type: "image" | "document";
  mime: string;
  size: number;
  width: number;
  height: number;
  dataUrl: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  read: boolean;
  archived: boolean;
  delivered: boolean;
}

export interface AuditEntry {
  id: string;
  at: string;
  action: string;
}

export interface LoginEntry {
  id: string;
  at: string;
  email: string;
  success: boolean;
  reason: string;
}

export interface Revision {
  id: string;
  at: string;
  label: string;
  snapshot: SiteContent;
}

export interface AdminAccount {
  email: string;
  passwordHash: string;
  passwordSalt: string;
  recoveryHash: string;
  recoverySalt: string;
  updatedAt: string;
}

export interface DB {
  version: number;
  localEdits: boolean;
  draft: SiteContent;
  published: SiteContent;
  publishedAt: string;
  autoPublish: boolean;
  revisions: Revision[];
  media: MediaAsset[];
  messages: ContactMessage[];
  auditLogs: AuditEntry[];
  loginHistory: LoginEntry[];
  admin: AdminAccount;
}

export interface BaseItem {
  id: string;
  visible?: boolean;
}
