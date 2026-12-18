import Hero from "@/components/Hero";
import About from "@/components/About";
import Work from "@/components/Work";
import Stack from "@/components/Stack";
import Contact from "@/components/Contact";
import Journey from "@/components/journey/Journey";
import { getGitHubSummary } from "@/lib/github";

// Re-fetch GitHub stats at most once an hour.
export const revalidate = 3600;

export default async function Home() {
  const github = await getGitHubSummary();
  return (
    <main className="relative">
      <Journey />
      <Hero />
      <About />
      <Work data={github} />
      <Stack />
      <Contact />
    </main>
  );
}
