"use client";

import { motion } from "framer-motion";
import { useRef, useState } from "react";
import { FiArrowUpRight, FiCheck, FiGithub, FiLinkedin, FiX } from "react-icons/fi";
import { profile } from "@/data/profile";
import Magnetic from "./ui/Magnetic";
import SectionHeading from "./ui/SectionHeading";

const field =
  "peer w-full border-b border-line bg-transparent pb-3 pt-6 text-lg text-cream outline-none transition-colors placeholder-transparent focus:border-amber";
const label =
  "pointer-events-none absolute left-0 top-6 text-lg text-mute transition-all peer-focus:top-0 peer-focus:text-xs peer-focus:tracking-widest peer-focus:text-amber peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:tracking-widest";

export default function Contact() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setIsSuccess(false);

    const formData = new FormData(e.currentTarget);
    // Access key comes from the environment (Web3Forms)
    formData.append("access_key", process.env.NEXT_PUBLIC_WEB3FORMS_KEY || "");

    try {
      const response = await fetch("https://api.web3forms.com/submit", { method: "POST", body: formData });
      const data = await response.json();
      if (data.success) {
        setIsSuccess(true);
        formRef.current?.reset();
      } else {
        setError(data.message || "Failed to send message. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="relative overflow-hidden pb-10 pt-32 md:pt-44">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-r from-coral/20 via-amber/10 to-sky/15 blur-[120px]"
      />
      <div className="relative mx-auto max-w-7xl px-6 md:px-10">
        <SectionHeading index="04" kicker="Contact" title="Let's build" accent="something." />

        <div className="grid gap-16 lg:grid-cols-[1fr_1.1fr]">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="flex flex-col justify-between gap-10"
          >
            <p className="max-w-md text-xl leading-relaxed text-mute">
              Open to internships, collaborations and interesting problems. Drop a message and I&apos;ll get back
              to you soon.
            </p>
            <div className="flex flex-wrap gap-4">
              {[
                { href: profile.github, label: "GitHub", Icon: FiGithub },
                { href: profile.linkedin, label: "LinkedIn", Icon: FiLinkedin },
                { href: profile.resume, label: "Résumé", Icon: FiArrowUpRight },
              ].map(({ href, label: l, Icon }) => (
                <Magnetic key={l}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors hover:border-amber/50 hover:text-amber"
                  >
                    <Icon /> {l}
                  </a>
                </Magnetic>
              ))}
            </div>
          </motion.div>

          <motion.form
            ref={formRef}
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="glass flex flex-col gap-8 rounded-[28px] p-8 md:p-10"
          >
            <div className="grid gap-8 md:grid-cols-2">
              <div className="relative">
                <input id="name" name="name" required placeholder="Name" className={field} />
                <label htmlFor="name" className={label}>
                  Your name
                </label>
              </div>
              <div className="relative">
                <input id="email" name="email" type="email" required placeholder="Email" className={field} />
                <label htmlFor="email" className={label}>
                  Email
                </label>
              </div>
            </div>
            <div className="relative">
              <textarea id="message" name="message" rows={4} required placeholder="Message" className={`${field} resize-none`} />
              <label htmlFor="message" className={label}>
                Tell me about your project
              </label>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose/50 bg-rose/10 p-4 text-sm text-rose">
                <FiX className="shrink-0" /> {error}
              </div>
            )}
            {isSuccess && (
              <div className="flex items-center gap-2 rounded-xl border border-mint/50 bg-mint/10 p-4 text-sm text-mint">
                <FiCheck className="shrink-0" /> Message sent! I&apos;ll get back to you soon.
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative flex items-center justify-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-amber to-coral px-8 py-4 font-semibold text-ink transition-opacity disabled:opacity-50"
            >
              <span className="absolute inset-0 -translate-x-full bg-white/30 transition-transform duration-700 group-hover:translate-x-full" />
              {isSubmitting ? "Sending…" : "Send message"}
              {!isSubmitting && <FiArrowUpRight className="transition-transform group-hover:rotate-45" />}
            </button>
          </motion.form>
        </div>
      </div>

      <footer className="relative mx-auto mt-32 max-w-7xl px-6 md:px-10">
        <div className="select-none overflow-hidden" aria-label="Priyadharsan">
          <motion.svg
            viewBox="0 0 1200 215"
            className="block h-auto w-full"
            aria-hidden
            initial={{ y: "60%", opacity: 0 }}
            whileInView={{ y: "0%", opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <defs>
              <linearGradient id="footer-name" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#f4ede2" stopOpacity="0.14" />
                <stop offset="55%" stopColor="#ffb547" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#ff5d73" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            {/* textLength stretches the word to exactly the container width, so it never wraps or clips */}
            <text
              x="2"
              y="160"
              textLength="1196"
              lengthAdjust="spacingAndGlyphs"
              fill="url(#footer-name)"
              className="font-display"
              style={{ fontSize: 190, fontWeight: 800, letterSpacing: "-0.03em" }}
            >
              Priyadharsan
            </text>
          </motion.svg>
        </div>
        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-line pt-6 font-mono text-xs text-mute md:flex-row">
          <span>© {new Date().getFullYear()} {profile.name}</span>
          <span>Designed & built in Chennai · Next.js · Three.js</span>
          <a href="#home" className="transition-colors hover:text-amber">
            Back to top ↑
          </a>
        </div>
      </footer>
    </section>
  );
}
