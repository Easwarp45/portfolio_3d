export const portfolioData = {
  developer: {
    name: "Easwaramurthy P",
    role: "Software Developer | Full Stack Engineer",
    summary:
      "Computer Science undergraduate with hands-on experience building full-stack web applications, mobile applications, REST APIs, SaaS platforms, and AI-powered systems. Experienced in developing production-oriented applications using React, Next.js, TypeScript, Python, Java, Flutter, Node.js, Django, Supabase, and PostgreSQL.",
    location: "Chennai, Tamil Nadu, India",
    email: "easwar.panneer@gmail.com",
    phone: "+91 6381069954",
    linkedinUrl:
      "https://www.linkedin.com/in/easwaramurthy-p-6869b328a",
    githubUrl:
      "https://github.com/Easwarpanneerselvam",
    resumePdfPath: "/resume.pdf",
  },

  skills: [
    {
      category: "Languages",
      skills: [
        "Python",
        "Java",
        "JavaScript",
        "TypeScript",
        "C",
        "C++",
        "Dart",
        "SQL",
      ],
    },

    {
      category: "Frontend Development",
      skills: [
        "React",
        "Next.js",
        "TypeScript",
        "Tailwind CSS",
        "HTML5",
        "CSS3",
        "Framer Motion",
        "Vite",
      ],
    },

    {
      category: "Mobile Development",
      skills: [
        "Flutter",
        "Dart",
        "React Native",
        "Capacitor",
        "Android",
      ],
    },

    {
      category: "Backend Development",
      skills: [
        "Node.js",
        "Express.js",
        "Django",
        "REST APIs",
        "Supabase",
        "Firebase",
      ],
    },

    {
      category: "Databases",
      skills: [
        "PostgreSQL",
        "MySQL",
        "Supabase",
        "Database Design",
        "SQL",
      ],
    },

    {
      category: "Security",
      skills: [
        "JWT",
        "OAuth",
        "WebAuthn",
        "Cloudflare Turnstile",
        "Device Fingerprinting",
        "Authentication",
        "Authorization",
      ],
    },

    {
      category: "DevOps & Tools",
      skills: [
        "Git",
        "GitHub",
        "Vercel",
        "VS Code",
        "Postman",
        "NPM",
        "GitHub Actions",
      ],
    },

    {
      category: "Computer Science",
      skills: [
        "Data Structures & Algorithms",
        "Object-Oriented Programming",
        "DBMS",
        "System Design",
        "Computer Networks",
        "Data Analytics",
      ],
    },
  ],

  projects: [
    {
      title: "Kanakku",
      tagline: "Personal Finance & Expense Tracking Platform",

      category: "Full Stack / Mobile / FinTech",

      status: "Production",

      description:
        "A personal finance platform designed to help users track expenses, manage income, understand spending patterns, and monitor their financial activity through responsive web and mobile experiences.",

      overview:
        "Kanakku is a production-oriented personal finance and expense tracking platform built to provide users with a centralized view of their daily financial activity. The platform allows users to record expenses and income, categorize transactions, analyze financial summaries, and understand their spending patterns. The project includes a responsive web application as well as a Flutter-based mobile application backed by Supabase and PostgreSQL.",

      problem:
        "Managing personal finances across multiple payment methods and daily transactions can make it difficult to maintain a clear understanding of where money is being spent. Basic expense trackers often provide only transaction recording without meaningful financial insights, mobile support, or a scalable backend architecture.",

      solution:
        "Kanakku provides a unified financial workspace where users can record income and expenses, organize transactions, analyze financial activity, and access their information across web and mobile experiences. Supabase authentication and PostgreSQL provide the backend foundation while the frontend applications focus on usability, responsive design, and financial visualization.",

      features: [
        "Expense tracking",
        "Income tracking",
        "Expense categorization",
        "Financial summaries",
        "Spending analysis",
        "Budget-oriented financial tracking",
        "Responsive web application",
        "Flutter mobile application",
        "Supabase authentication",
        "PostgreSQL database",
        "User-specific financial data",
        "Secure database access policies",
        "Mobile-friendly workflows",
        "Offline-oriented mobile functionality",
        "Financial dashboard and analytics",
      ],

      technicalImplementation:
        "The web application is built using React, TypeScript, Vite, Tailwind CSS, and Supabase. The mobile application is developed using Flutter and Dart. Supabase provides authentication and backend services while PostgreSQL is used as the primary relational database. The application uses structured database relationships and access policies to isolate user-specific financial information.",

      architecture:
        "Kanakku follows a modern client-server architecture with React and Flutter clients communicating with Supabase services and PostgreSQL. Authentication is handled through Supabase Auth, while application data is stored in PostgreSQL tables protected by database-level access policies. The architecture allows the web and mobile applications to share the same backend while maintaining consistent financial data.",

      challenges: [
        "Resolving authentication and profile creation race conditions",
        "Synchronizing Flutter application data with Supabase",
        "Handling database schema inconsistencies",
        "Implementing secure user-specific data access",
        "Improving mobile networking reliability",
        "Handling offline-oriented workflows",
        "Optimizing application performance",
        "Managing authentication and email verification configuration",
      ],

      engineeringHighlights: [
        "Implemented Supabase authentication and PostgreSQL data workflows",
        "Built both web and Flutter mobile experiences",
        "Worked through production-level database synchronization issues",
        "Improved application performance and reliability",
        "Implemented database security policies",
        "Validated application behavior through automated testing",
      ],

      outcome:
        "Kanakku evolved from an expense tracking concept into a production-oriented personal finance platform with web and mobile experiences, authentication, analytics, database security, and structured backend architecture.",

      techStack: [
        "React",
        "TypeScript",
        "Vite",
        "Tailwind CSS",
        "Flutter",
        "Dart",
        "Supabase",
        "PostgreSQL",
        "React Query",
        "PWA",
      ],

      liveUrl: "https://kanakku-gold.vercel.app/",
      githubUrl: "https://github.com/Easwarp45/kanakku.git",
    },

    {
      title: "KeyForge",
      tagline: "SaaS API Key Management & Security Operations Platform",

      category: "SaaS / Security / Full Stack",

      status: "Development",

      description:
        "A security-focused multi-tenant SaaS platform designed to help developers and organizations securely generate, manage, rotate, monitor, and revoke API credentials.",

      overview:
        "KeyForge is a SaaS API key management and security operations platform focused on solving the challenges of credential lifecycle management. It provides developers and teams with a centralized environment for managing API keys, controlling access, monitoring security-sensitive operations, and maintaining audit trails.",

      problem:
        "API credentials are frequently distributed across applications, development environments, services, and team members. Poor credential management can result in leaked secrets, unauthorized access, difficult credential rotation, and limited visibility into security-sensitive activity.",

      solution:
        "KeyForge centralizes API credential management and provides controlled workflows for generating, rotating, revoking, and monitoring keys. The platform combines authentication, authorization, rate limiting, audit logging, and security monitoring to create a security-first developer platform.",

      features: [
        "API key generation",
        "API key rotation",
        "API key revocation",
        "Credential lifecycle management",
        "Rate limiting",
        "Audit logging",
        "Security monitoring",
        "Role-based access control",
        "Multi-tenant architecture",
        "Authentication and authorization",
        "Security dashboards",
        "WebAuthn authentication",
        "Cloudflare Turnstile protection",
        "Device fingerprinting",
      ],

      technicalImplementation:
        "The frontend is developed using React, TypeScript, Tailwind CSS, and modern component-driven architecture. PostgreSQL provides relational data storage while Supabase handles backend services and authentication. Security functionality incorporates JWT authentication, WebAuthn, Cloudflare Turnstile, device fingerprinting, access controls, and audit logging.",

      architecture:
        "KeyForge is designed around a multi-tenant SaaS architecture. Organizations and users operate within isolated logical data boundaries while shared application infrastructure provides scalable authentication, authorization, credential management, and security monitoring. Security-sensitive operations are structured around controlled access and auditable events.",

      challenges: [
        "Designing a secure API credential lifecycle",
        "Maintaining tenant-level data isolation",
        "Designing authentication and authorization flows",
        "Creating auditable security operations",
        "Balancing usability with security controls",
        "Designing scalable database relationships",
      ],

      engineeringHighlights: [
        "Designed a multi-tenant SaaS architecture",
        "Implemented security-focused authentication workflows",
        "Integrated WebAuthn authentication capabilities",
        "Added Cloudflare Turnstile protection",
        "Designed API key lifecycle management",
        "Implemented audit-oriented security workflows",
      ],

      outcome:
        "KeyForge demonstrates practical experience in SaaS architecture, security engineering, authentication, authorization, database design, and developer-focused infrastructure.",

      techStack: [
        "React",
        "TypeScript",
        "Tailwind CSS",
        "PostgreSQL",
        "Supabase",
        "WebAuthn",
        "JWT",
        "OAuth",
        "Cloudflare Turnstile",
      ],

      githubUrl: "https://github.com/Easwarp45/KeyForge.git",
    },

    {
      title: "HireWise",
      tagline: "AI-Powered Hiring & Recruitment Platform",

      category: "AI / Full Stack / Recruitment",

      status: "Hackathon Project",

      description:
        "An AI-powered recruitment platform designed to streamline candidate discovery, resume screening, evaluation, and hiring workflows through role-based experiences.",

      overview:
        "HireWise is an AI-powered hiring and recruitment platform developed during a hackathon with teammates. The platform connects candidates, recruiters, and administrators through dedicated role-based workflows and uses AI-assisted resume analysis to help recruiters identify relevant candidates more efficiently.",

      problem:
        "Recruiters often need to process large numbers of resumes while comparing candidate profiles against specific job requirements. Manual resume screening can be time-consuming, repetitive, and inconsistent, especially when organizations receive a high volume of applications.",

      solution:
        "HireWise introduces AI-assisted resume screening and candidate evaluation into a centralized recruitment workflow. Recruiters can manage job requirements and candidates while the system assists with analyzing resumes and identifying candidates whose profiles align with target roles.",

      features: [
        "Candidate management",
        "Recruiter dashboard",
        "Administrator dashboard",
        "Role-based user experiences",
        "Resume processing",
        "AI-assisted resume screening",
        "Job description matching",
        "Candidate evaluation",
        "Candidate ranking",
        "Recruitment workflow management",
        "Authentication",
        "PostgreSQL-backed data management",
      ],

      technicalImplementation:
        "The platform uses Next.js and React for the application layer and frontend experience, with TypeScript providing type safety. Supabase provides authentication and backend services, while PostgreSQL stores candidate, recruiter, job, and application information. AI integrations are used to assist with resume analysis and candidate-job matching.",

      architecture:
        "HireWise follows a role-based application architecture where candidates, recruiters, and administrators have different workflows and permissions. The application layer communicates with Supabase services and PostgreSQL while AI functionality is integrated into the recruitment evaluation pipeline.",

      challenges: [
        "Designing multiple role-based application experiences",
        "Integrating AI-assisted recruitment workflows",
        "Structuring candidate and job-related data",
        "Creating an effective resume evaluation flow",
        "Coordinating development across multiple hackathon teammates",
        "Building a functional product within a limited development timeline",
      ],

      engineeringHighlights: [
        "Developed collaboratively during a hackathon",
        "Implemented role-based user experiences",
        "Integrated AI-assisted recruitment workflows",
        "Built structured candidate and job data models",
        "Implemented Supabase authentication",
        "Created recruiter-focused candidate evaluation workflows",
      ],

      outcome:
        "HireWise demonstrates experience in collaborative full-stack development, AI integration, role-based systems, database architecture, and building practical software solutions under hackathon constraints.",

      techStack: [
        "Next.js",
        "React",
        "TypeScript",
        "Supabase",
        "PostgreSQL",
        "AI Integrations",
        "Tailwind CSS",
      ],

      githubUrl: "https://github.com/deepak-9962/hirewise.git",
    },
  ],

  educationAndTraining: [
    {
      role: "B.E. Computer Science and Engineering",
      organization: "Kings Engineering College",
      period: "2023 — 2027 (Expected)",
      location: "Chennai, Tamil Nadu",

      highlights: [
        "Currently pursuing a Bachelor of Engineering in Computer Science and Engineering.",
        "Building strong foundations in software engineering, programming, databases, and computer science fundamentals.",
        "Relevant coursework includes Data Structures & Algorithms, Object-Oriented Programming, DBMS, System Design, and Computer Networks.",
        "Applying academic concepts through full-stack, mobile, SaaS, AI, and security-focused projects.",
      ],
    },

    {
      role: "Backend Web Development Intern",
      organization: "Cybernaut Edutech",
      period: "Aug 2025 — Oct 2025",
      location: "Chennai, Tamil Nadu",

      highlights: [
        "Worked as a Backend Web Development Intern using Django.",
        "Developed and worked with REST APIs for backend application workflows.",
        "Worked with backend logic, database interactions, and API-driven application architecture.",
        "Gained practical exposure to professional software development workflows.",
      ],
    },

    {
      role: "Tech Trio Course",
      organization: "Cybernaut Edutech",
      period: "2025",
      location: "Chennai, Tamil Nadu",

      highlights: [
        "Completed technical training focused on Java, C++, and Python.",
        "Strengthened programming fundamentals and object-oriented programming concepts.",
        "Practiced problem-solving and implementation using multiple programming languages.",
      ],
    },
  ],

  certifications: [
    {
      name: "Java Programming",
      organization: "Great Learning",
      year: "2024",
    },

    {
      name: "Tech Trio Course in C++",
      organization: "Cybernaut Edutech",
      year: "2025",
    },

    {
      name: "30 Days MasterClass in Data Analytics",
      organization: "NoviTech R&D Pvt. Ltd.",
      year: "2025",
    },

    {
      name: "Java Problem Solving",
      organization: "Silicon Software Services",
      year: "2026",
    },
  ],
};