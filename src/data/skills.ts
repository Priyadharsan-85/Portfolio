export const skillGroups = [
  { label: "Languages", items: ["TypeScript", "JavaScript", "Java", "Python", "C++", "Solidity"] },
  { label: "Frontend & Mobile", items: ["React", "Next.js", "React Native", "Tailwind", "Vite", "Three.js"] },
  { label: "Backend & Realtime", items: ["Node.js", "Express", "Spring Boot", "Flask", "Socket.IO", "Yjs"] },
  { label: "Data", items: ["PostgreSQL", "MongoDB", "Redis", "Supabase", "Firebase", "ClickHouse"] },
  { label: "DevOps", items: ["Docker", "GitHub Actions", "Nginx", "Cloudflare", "Vercel", "Grafana"] },
];

export const allSkills = skillGroups.flatMap((g) => g.items);
