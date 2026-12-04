// Mirrors the "Tech Stack" section of github.com/Priyadharsan-85 (profile README).
export const skillGroups = [
  { label: "Languages", items: ["TypeScript", "JavaScript", "Java", "Python", "C++", "Solidity"] },
  { label: "Frontend", items: ["React", "Next.js", "Tailwind CSS", "Vite"] },
  { label: "Backend", items: ["Node.js", "Express", "Spring Boot", "Flask"] },
  { label: "Databases", items: ["PostgreSQL", "MongoDB", "Redis", "Supabase", "Firebase"] },
  {
    label: "DevOps & Tools",
    items: ["Docker", "Git", "GitHub Actions", "Nginx", "Maven", "Vercel", "Cloudflare", "Prometheus", "Grafana", "Figma"],
  },
  { label: "Machine Learning", items: ["scikit-learn"] },
];

export const allSkills = skillGroups.flatMap((g) => g.items);
