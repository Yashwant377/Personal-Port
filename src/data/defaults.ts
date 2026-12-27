import type { SiteContent, SkillCategory, Skill, Certification } from "@/types";
import { SOCIAL_PLATFORMS } from "@/types";
import { dataUrlSize } from "@/lib/files";
import starterPdf from "@/assets/portfolio-resume.pdf?inline";
import { projects, experience } from "./work";

/**
 * INITIAL ADMIN CREDENTIALS (placeholders).
 * These are only used the very first time the admin account is created in a browser.
 * Change them any time from Admin Dashboard > Account Settings.
 */
export const DEFAULT_ADMIN_EMAIL = "admin@example.com";
export const DEFAULT_ADMIN_PASSWORD = "ChangeMe@2026";
export const DEFAULT_RECOVERY_CODE = "RECOVERY-CHANGE-ME-2026";

export const SITE_KEY = "yashwant-portfolio";
export const SAMPLE_PORTRAITS = [1, 2, 3, 4].map((n) => `images/profile-${n}.webp`);
export const STARTER_PDF = starterPdf;

// LinkedIn and X are linked by the supplied public GitHub profile. Other
// networks are editable presets, never guessed usernames or site homepages.
const socialURLs: Partial<Record<keyof typeof SOCIAL_PLATFORMS, string>> = {
  github: "https://github.com/Yashwant377",
  linkedin: "https://www.linkedin.com/in/yashwant-kumar-mahto-8216a625a",
  x: "https://x.com/Yashwant__3_7",
  credly: "https://www.credly.com/badges/48a80896-8b09-487e-9c58-4b370f05165d/public_url",
};

export const DEFAULT_SOCIALS = ([
  "github", "linkedin", "x", "credly", "medium", "reddit", "quora", "youtube", "facebook", "instagram",
] as const).map((platform) => ({
  id: `social-${platform}`,
  platform,
  label: platform === "credly" ? "AWS Credly Badge" : SOCIAL_PLATFORMS[platform],
  visible: true,
  url: socialURLs[platform] ?? "",
}));

const now = () => new Date().toISOString();
const id = (p: string, i: number) => `${p}-${i + 1}`;

const skillCategories: SkillCategory[] = [
  { id: "cat-cloud", visible: true, name: "Cloud Platforms", description: "Cloud services and infrastructure platforms." },
  { id: "cat-devops", visible: true, name: "DevOps & Automation", description: "Containers, CI/CD, and infrastructure as code." },
  { id: "cat-net", visible: true, name: "Networking", description: "Routing, switching, addressing, and network security concepts." },
  { id: "cat-os", visible: true, name: "Operating Systems", description: "Systems I work with day to day." },
  { id: "cat-prog", visible: true, name: "Programming", description: "Languages used for scripting, automation, and web." },
  { id: "cat-dev", visible: true, name: "Development", description: "Frameworks and data stores for web applications." },
];

const skillList: [string, string][] = [
  ["Amazon Web Services (AWS)", "cat-cloud"], ["Microsoft Azure", "cat-cloud"],
  ["Google Cloud Platform (GCP)", "cat-cloud"], ["Oracle Cloud Infrastructure (OCI)", "cat-cloud"],
  ["Docker", "cat-devops"], ["Kubernetes", "cat-devops"], ["Jenkins", "cat-devops"],
  ["GitHub Actions", "cat-devops"], ["Terraform", "cat-devops"], ["Ansible", "cat-devops"],
  ["Maven", "cat-devops"], ["SonarQube", "cat-devops"],
  ["CCNA concepts", "cat-net"], ["VLAN", "cat-net"], ["Routing & Switching", "cat-net"],
  ["OSPF", "cat-net"], ["NAT", "cat-net"], ["DHCP", "cat-net"], ["DNS", "cat-net"],
  ["TCP/IP", "cat-net"], ["Network Security", "cat-net"],
  ["Linux", "cat-os"], ["Red Hat", "cat-os"], ["Windows", "cat-os"], ["Kali Linux", "cat-os"],
  ["Python", "cat-prog"], ["C++", "cat-prog"], ["JavaScript", "cat-prog"], ["Bash", "cat-prog"],
  ["YAML", "cat-prog"], ["HTML", "cat-prog"], ["CSS", "cat-prog"],
  ["React", "cat-dev"], ["Next.js", "cat-dev"], ["Node.js", "cat-dev"], ["Express.js", "cat-dev"],
  ["MongoDB", "cat-dev"], ["PostgreSQL", "cat-dev"], ["REST APIs", "cat-dev"],
];

const skills: Skill[] = skillList.map(([name, categoryId], i) => ({
  id: id("skill", i), visible: true, name, categoryId, icon: "", url: "",
}));

// Only verified certifications are listed. Dates/IDs left blank until you add them in the admin.
const certifications: Certification[] = [
  {
    id: "cert-aws-ccp", visible: true, status: "completed",
    name: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services (AWS)",
    issueDate: "", credentialId: "",
    verifyUrl: socialURLs.credly!,
    technologies: ["AWS", "Cloud Computing"], badge: "",
    description: "Foundational understanding of AWS cloud concepts, services, security, and pricing.",
  },
  {
    id: "cert-oci-foundations", visible: true, status: "completed",
    name: "Oracle Cloud Infrastructure Foundations Associate", issuer: "Oracle",
    issueDate: "", credentialId: "", verifyUrl: "", technologies: ["OCI"], badge: "",
    description: "Oracle Cloud Infrastructure (OCI) foundational services and concepts.",
  },
  {
    id: "cert-oci-architect", visible: true, status: "completed",
    name: "Oracle Cloud Infrastructure Architect Associate", issuer: "Oracle",
    issueDate: "", credentialId: "", verifyUrl: "", technologies: ["OCI", "Architecture"], badge: "",
    description: "Designing OCI solutions and architecture.",
  },
  {
    id: "cert-oci-developer", visible: true, status: "completed",
    name: "Oracle Cloud Infrastructure Developer Associate", issuer: "Oracle",
    issueDate: "", credentialId: "", verifyUrl: "", technologies: ["OCI", "Development"], badge: "",
    description: "Developing and deploying applications on OCI.",
  },
  {
    id: "cert-cisco-nas", visible: true, status: "completed",
    name: "Cisco Networking Academy course achievement", issuer: "Cisco Networking Academy",
    issueDate: "", credentialId: "", verifyUrl: "", technologies: ["Networking", "CCNA concepts"], badge: "",
    description: "Networking coursework through Cisco Networking Academy.",
  },
];

export function defaultSiteContent(): SiteContent {
  return {
    updatedAt: now(),
    profile: {
      name: "Yashwant Kumar Mahto",
      headline: "Building, Automating & Securing the Cloud.",
      professionalIdentity: [
        "Cloud Computing Enthusiast",
        "AWS Certified Cloud Practitioner",
        "Oracle Cloud Infrastructure Certified Professional",
        "Networking Enthusiast",
        "DevOps & Cloud Automation",
        "Cybersecurity Enthusiast",
      ],
      introduction:
        "I'm Yashwant Kumar Mahto, a technology enthusiast passionate about Cloud Computing, DevOps, Networking, and Cybersecurity. I enjoy building scalable infrastructure, automating workflows, and exploring modern technologies.",
      location: "Bhopal, Madhya Pradesh, India",
      email: "",
      photos: [...SAMPLE_PORTRAITS],
      logoText: "YKM",
      logoImage: "",
      education: "B.Tech in Computer Science and Engineering (Cyber Security)",
      college: "IES College of Technology, Bhopal, Madhya Pradesh",
    },
    hero: {
      heading: "Hello, I'm",
      description: "I build scalable cloud infrastructure, automate workflows, and explore the intersection of networking and cybersecurity.",
      animatedWords: ["Cloud Computing Enthusiast", "DevOps & Automation", "Networking Enthusiast", "Cybersecurity Enthusiast", "Infrastructure Engineering"],
      backgroundImage: "",
      showResumeButton: false,
      showProjectsButton: true,
      showContactButton: true,
      resumeLabel: "View Resume",
      projectsLabel: "Explore Projects",
      contactLabel: "Contact Me",
    },
    about: {
      paragraphs: [
        "I am focused on cloud computing, DevOps, networking, and cybersecurity, and I learn best by building small, hands-on labs.",
        "My B.Tech in Computer Science and Engineering with a specialization in Cyber Security at IES College of Technology, Bhopal, gives me a foundation in computing and security principles.",
        "I am interested in how cloud infrastructure is designed, how it can be automated safely, and how networks and systems are secured.",
      ],
      philosophy: "Understand the fundamentals, verify them with hands-on practice, and document what I learn.",
      careerGoals: "Grow into a cloud and DevOps role where I can build reliable infrastructure and keep it secure.",
      careerFocus: "Cloud infrastructure, DevOps automation, and cloud security.",
      currentLearning: [
        "Oracle Cloud Infrastructure services",
        "Infrastructure as Code with Terraform",
        "CI/CD with Jenkins and GitHub Actions",
        "Networking fundamentals (CCNA concepts)",
      ],
      technicalInterests: ["Cloud Computing", "DevOps & Automation", "Networking", "Cybersecurity", "Linux"],
      images: [],
    },
    socials: DEFAULT_SOCIALS.map((item) => ({ ...item })),
    skillCategories,
    skills,
    certifications,
    projects,
    experience,
    events: [],
    resume: {
      fileName: "Yashwant-Kumar-Mahto-Resume.pdf", dataUrl: starterPdf,
      size: dataUrlSize(starterPdf), updatedAt: "", showDownload: true, requireUnlock: true,
    },
    theme: {
      defaultMode: "dark",
      allowThemeToggle: true,
      primaryColor: "#3b82f6",
      secondaryColor: "#8b5cf6",
      accentColor: "#22d3ee",
      bgDark: "#050814",
      bgLight: "#f5f8fc",
      radius: "md",
      font: "sans",
      fontScale: 1,
      cardStyle: "glass",
      buttonStyle: "rounded",
      spacing: "comfortable",
    },
    animations: { enabled: true, autoRotatePhotos: true, intensity: "normal", scrollEffects: true },
    sections: [
      { id: "hero", label: "Home", heading: "", description: "", visible: true },
      { id: "about", label: "About", heading: "About Me", description: "My technical journey, education, and what I am working towards.", visible: true },
      { id: "skills", label: "Skills", heading: "Technical Skills", description: "Technologies I use to design, deploy, and secure systems.", visible: true },
      { id: "certifications", label: "Certifications", heading: "Certifications", description: "Verified certifications and the ones I am working towards.", visible: true },
      { id: "projects", label: "Projects", heading: "Projects", description: "Hands-on projects and concepts in cloud, DevOps, networking, and security.", visible: true },
      { id: "experience", label: "Experience", heading: "Experience and learning", description: "Education, training and personal projects, kept separate.", visible: true },
      { id: "events", label: "Events", heading: "Events, Experiences & Memories", description: "Conferences, workshops, hackathons, and community events I have attended.", visible: true },
      { id: "resume", label: "Resume", heading: "Resume", description: "View or download my resume.", visible: true },
      { id: "contact", label: "Contact", heading: "Let's Connect", description: "Send a message and I will get back to you.", visible: true },
    ],
    navItems: [
      { id: "nav-home", visible: true, label: "Home", target: "hero" },
      { id: "nav-about", visible: true, label: "About", target: "about" },
      { id: "nav-skills", visible: true, label: "Skills", target: "skills" },
      { id: "nav-certs", visible: true, label: "Certifications", target: "certifications" },
      { id: "nav-projects", visible: true, label: "Projects", target: "projects" },
      { id: "nav-experience", visible: true, label: "Experience", target: "experience" },
      { id: "nav-events", visible: true, label: "Events", target: "events" },
      { id: "nav-contact", visible: true, label: "Contact", target: "contact" },
    ],
    footer: {
      description: "Building, automating and securing the cloud. Cloud Computing, DevOps, Networking and Cybersecurity.",
      copyright: "© {year} Yashwant Kumar Mahto. All rights reserved.",
      showSocials: true,
      showLocation: true,
    },
    seo: {
      title: "Yashwant Kumar Mahto | Cloud, DevOps & Cybersecurity",
      description:
        "Portfolio of Yashwant Kumar Mahto: Cloud Computing, DevOps, Networking and Cybersecurity enthusiast. AWS Certified Cloud Practitioner and Oracle Cloud Infrastructure certified.",
      keywords: "Yashwant Kumar Mahto, Cloud Computing, DevOps, AWS, OCI, Networking, Cybersecurity, Bhopal",
      siteUrl: "",
      ogImage: "",
      twitterHandle: "",
      indexable: true,
    },
    integrations: { web3formsKey: "", githubUsername: "Yashwant377" },
  };
}
