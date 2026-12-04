import "server-only";
import { GITHUB_USERNAME } from "@/data/profile";
import { featuredProjects, type FeaturedProject } from "@/data/projects";

type ApiRepo = {
  name: string;
  fork: boolean;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  pushed_at: string;
  html_url: string;
  description: string | null;
};

export type ProjectWithStats = FeaturedProject & {
  url: string;
  stars: number | null;
  forks: number | null;
  pushedAt: string | null;
};

export type GitHubSummary = {
  live: boolean;
  projects: ProjectWithStats[];
  publicRepos: number | null;
  totalStars: number | null;
  languages: { name: string; share: number }[];
};

// Fallback language mix, measured from the source files of the featured repos.
const FALLBACK_LANGUAGES = [
  { name: "TypeScript", share: 0.42 },
  { name: "JavaScript", share: 0.3 },
  { name: "Java", share: 0.14 },
  { name: "Python", share: 0.1 },
  { name: "Other", share: 0.04 },
];

async function fetchRepos(): Promise<ApiRepo[] | null> {
  try {
    const headers: HeadersInit = { Accept: "application/vnd.github+json" };
    // Optional: set GITHUB_TOKEN on the host to lift the 60 req/h anonymous limit.
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=pushed`,
      { headers, next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) },
    );
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return Array.isArray(data) ? (data as ApiRepo[]) : null;
  } catch {
    return null;
  }
}

export async function getGitHubSummary(): Promise<GitHubSummary> {
  const repos = await fetchRepos();
  const byName = new Map((repos ?? []).map((r) => [r.name.toLowerCase(), r]));

  const projects: ProjectWithStats[] = featuredProjects.map((p) => {
    const r = byName.get(p.repo.toLowerCase());
    return {
      ...p,
      language: r?.language ?? p.language,
      url: r?.html_url ?? `https://github.com/${GITHUB_USERNAME}/${p.repo}`,
      stars: r ? r.stargazers_count : null,
      forks: r ? r.forks_count : null,
      pushedAt: r ? r.pushed_at : null,
    };
  });

  if (!repos) {
    return { live: false, projects, publicRepos: null, totalStars: null, languages: FALLBACK_LANGUAGES };
  }

  const own = repos.filter((r) => !r.fork);
  const counts = new Map<string, number>();
  for (const r of own) {
    if (!r.language) continue;
    counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 5).map(([name, n]) => ({ name, share: n / total }));
  const rest = sorted.slice(5).reduce((a, [, n]) => a + n, 0);
  if (rest > 0) top.push({ name: "Other", share: rest / total });

  return {
    live: true,
    projects,
    publicRepos: own.length,
    totalStars: own.reduce((a, r) => a + r.stargazers_count, 0),
    languages: top.length ? top : FALLBACK_LANGUAGES,
  };
}
