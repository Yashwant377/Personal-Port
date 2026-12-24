import type { Experience, Project, WorkflowStep } from "@/types";

const github = "https://github.com/Yashwant377";
const repos = {
  ec2: `${github}/EC2-instance-with-Terraform`,
  flask: `${github}/python-flask-docker-app`,
  azure: `${github}/gym-app-azure-deploy`,
  cloudBuild: `${github}/hello-cloudbuild-app`,
};

const step = (technology: string, label: string): WorkflowStep => ({ technology, label });
const base = {
  visible: true, featured: true, thumbnail: "", screenshots: [], demo: "",
  github: "", features: [], learned: "", status: "planned" as const,
};

// The original six concept IDs remain stable when a saved portfolio is upgraded.
export const projects: Project[] = [
  {
    ...base, id: "project-ec2", title: "EC2 Instance with Terraform", category: "Cloud Computing",
    status: "completed", github: repos.ec2,
    summary: "Provisions a tagged Linux EC2 instance in the Mumbai region from a single Terraform configuration.",
    description: "I defined an Amazon Linux 2 instance in Terraform and used the AWS provider to create it in the Mumbai region.",
    technologies: ["Terraform", "AWS", "Linux"],
    workflow: [step("Git", "main.tf"), step("Terraform", "Plan & apply"), step("AWS", "Mumbai"), step("Linux", "Linux VM")],
    features: ["A t2.micro instance in ap-south-1", "Key pair, security group and LinuxVM name tag", "Documented steps for validating, provisioning and removing the instance"],
    architecture: "The configuration in main.tf describes the instance. Terraform plans the changes, then applies them through the AWS provider.",
    learned: "How to review a Terraform plan before creating a resource and clean up the instance after the lab.",
  },
  {
    ...base, id: "project-flask", title: "Dockerized Flask App", category: "DevOps",
    status: "completed", github: repos.flask,
    summary: "A small Python Flask service packaged as a Docker image and run as a container with a mapped port.",
    description: "I packaged a Flask application and its Python dependencies together in a Docker image. A single route returns a welcome message.",
    technologies: ["Python", "Flask", "Docker"],
    workflow: [step("Python", "app.py"), step("Flask", "Flask"), step("Docker", "Image"), step("Linux", "Container")],
    features: ["Dockerfile with a Python entry point", "Configurable service port", "Build and run instructions in the repository"],
    architecture: "Docker builds an image from the application and requirements.txt. A port mapping makes the running Flask service reachable from the host.",
    learned: "How the Dockerfile determines what goes into an image and how port mapping connects a container to its host.",
  },
  {
    ...base, id: "project-neogym", title: "Neogym on Azure", category: "Web Development",
    status: "completed", github: repos.azure,
    summary: "A responsive gym website deployed to Azure App Service, with the deployment steps documented in the repository.",
    description: "I deployed a static website to Azure App Service and documented the process from creating the web app to publishing the site.",
    technologies: ["HTML", "CSS", "JavaScript", "Azure App Service"],
    workflow: [step("HTML", "Static site"), step("GitHub", "Repository"), step("Azure", "App Service")],
    features: ["Responsive layouts", "Trainer profiles and a contact page", "Deployment notes and screenshots"],
    architecture: "The site files live in GitHub. Azure App Service hosts the HTML, stylesheets and browser scripts.",
    learned: "How to configure an App Service deployment and check the published pages.",
  },
  {
    ...base, id: "project-3", title: "CI/CD Pipeline using Jenkins and Docker", category: "DevOps",
    summary: "A pipeline to build, test, scan and package an application on every push.",
    description: "The plan is to define the pipeline in a Jenkinsfile and publish a versioned Docker image only when the build and quality checks pass.",
    technologies: ["Jenkins", "Docker", "Maven", "SonarQube", "Git"],
    workflow: [step("Git", "Push"), step("Jenkins", "Pipeline"), step("Maven", "Build"), step("SonarQube", "Scan"), step("Docker", "Image")],
    architecture: "A Git push would trigger Jenkins to run Maven tests and a SonarQube scan before building the image.",
  },
  {
    ...base, id: "project-4", title: "AWS Multi-Tier Application Architecture", category: "Cloud Computing", featured: false,
    summary: "A web, application and database tier separated across public and private subnets.",
    description: "The proposed design keeps the application servers and database out of public subnets.",
    technologies: ["AWS", "Linux", "PostgreSQL"],
    workflow: [step("DNS", "Internet"), step("AWS", "Load balancer"), step("Linux", "App tier"), step("PostgreSQL", "Data tier")],
    architecture: "A public load balancer would route traffic to private application servers. Only the application tier would connect to PostgreSQL.",
  },
  {
    ...base, id: "project-2", title: "Cloud Infrastructure Automation with Terraform", category: "Cloud Computing", featured: false,
    summary: "Reusable modules for a network and its compute resources, extending the single-instance Terraform project.",
    description: "The goal is to review changes to infrastructure through pull requests before applying them.",
    technologies: ["Terraform", "AWS", "GitHub Actions"],
    workflow: [step("GitHub", "Pull request"), step("GitHub Actions", "Plan"), step("Terraform", "Modules"), step("AWS", "Resources")],
    architecture: "GitHub Actions would validate the configuration and generate a plan from the network and compute modules.",
  },
  {
    ...base, id: "project-5", title: "Linux System Administration Automation", category: "Automation", featured: false,
    summary: "Scripts and playbooks for routine server work such as user setup, updates and backups.",
    description: "A lab for comparing single-host Bash scripts with repeatable configuration across Linux hosts.",
    technologies: ["Bash", "Ansible", "Red Hat", "Linux"],
    workflow: [step("Bash", "Scripts"), step("Ansible", "Playbooks"), step("Red Hat", "Servers")],
    architecture: "A control machine would run Ansible playbooks against Linux hosts, with local scripts for per-host tasks.",
  },
  {
    ...base, id: "project-6", title: "Network Monitoring and Security Lab", category: "Networking", featured: false,
    summary: "An isolated home lab for studying traffic, network segments and access rules.",
    description: "The lab would use packet captures to study how traffic moves between segments on a private test network.",
    technologies: ["Cisco", "Wireshark", "TCP/IP", "Network Security"],
    workflow: [step("VLAN", "Segments"), step("Cisco", "Router"), step("Wireshark", "Capture"), step("Network Security", "Review")],
    architecture: "Separate VLANs would connect through a lab router, with Wireshark used to observe the permitted traffic.",
  },
  {
    ...base, id: "project-1", title: "Real Estate Channel Partner Platform", category: "Web Development", featured: false,
    summary: "A platform for channel partners to browse property listings and track their leads.",
    description: "The platform would let partners search for properties and follow a lead from initial enquiry to a decision.",
    technologies: ["Next.js", "Node.js", "Express.js", "PostgreSQL"],
    workflow: [step("Next.js", "Web app"), step("Node.js", "API"), step("PostgreSQL", "Database")],
    architecture: "A Next.js interface would connect to an Express API backed by PostgreSQL.",
  },
];

const entry = { visible: true, organization: "", location: "", document: "", documentName: "", url: "" };

export const experience: Experience[] = [
  {
    ...entry, id: "exp-btech", type: "education", period: "",
    title: "B.Tech in Computer Science and Engineering (Cyber Security)",
    organization: "IES College of Technology, Bhopal, Madhya Pradesh",
    description: "Computer science degree with a cyber security specialisation.",
  },
  {
    ...entry, id: "exp-cloud-build", type: "training", period: "Nov 2025",
    title: "GitOps-style continuous delivery with Cloud Build",
    organization: "Google Cloud tutorial",
    description: "Worked through the tutorial that builds a container image, publishes it and updates a Kubernetes manifest from Git.",
    url: repos.cloudBuild,
  },
  {
    ...entry, id: "exp-terraform", type: "personal-project", period: "Apr 2025",
    title: "Provisioned an EC2 instance with Terraform",
    description: "First infrastructure defined as code and applied to AWS.",
    url: repos.ec2,
  },
  {
    ...entry, id: "exp-docker-azure", type: "personal-project", period: "Mar 2025",
    title: "Containerized a Flask app and deployed a site to Azure",
    description: "Packaged a Python service with Docker and published a website on Azure App Service in the same month.",
    url: repos.flask,
  },
];