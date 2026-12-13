import { Link } from "react-router-dom";
import {
  ShieldCheck,
  ArrowRight,
  FileSearch,
  BrainCircuit,
  Users,
} from "lucide-react";

export default function Landing() {
  const features = [
    {
      icon: FileSearch,
      title: "Intelligent document analysis",
      text: "Extract and organize supporting evidence from PDFs and images.",
    },
    {
      icon: BrainCircuit,
      title: "Evidence-driven AI",
      text: "Understand policy coverage, discrepancies and claim estimates.",
    },
    {
      icon: Users,
      title: "Human-centered decisions",
      text: "Personalized guidance for customers and structured officer reviews.",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold">
          <ShieldCheck className="h-8 w-8 text-teal-400" />
          ClaimPilot <span className="text-teal-400">AI</span>
        </Link>

        <Link
          to="/login"
          className="rounded-xl border border-slate-700 px-5 py-2 hover:bg-slate-800"
        >
          Sign in
        </Link>
      </nav>

      <section className="mx-auto max-w-5xl px-6 py-24 text-center">
        <span className="rounded-full border border-teal-500/20 bg-teal-500/10 px-4 py-2 text-sm text-teal-400">
          Next-generation insurance intelligence
        </span>

        <h1 className="mt-8 text-5xl font-bold leading-tight md:text-7xl">
          Smarter claims.
          <br />
          <span className="text-teal-400">Clearer decisions.</span>
        </h1>

        <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-slate-400">
          An AI-powered insurance platform bringing transparent claim
          assessment, personalized recommendations and efficient human
          review into one connected experience.
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            to="/login"
            className="flex items-center gap-2 rounded-xl bg-teal-500 px-7 py-4 font-semibold text-slate-950 hover:bg-teal-400"
          >
            Access your workspace
            <ArrowRight size={20} />
          </Link>

          <Link
            to="/register"
            className="rounded-xl border border-slate-700 px-7 py-4 hover:bg-slate-800"
          >
            Create an account
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-6 pb-24 md:grid-cols-3">
        {features.map((feature) => (
          <article
            key={feature.title}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-7"
          >
            <feature.icon className="mb-5 h-9 w-9 text-teal-400" />
            <h2 className="text-xl font-semibold">{feature.title}</h2>
            <p className="mt-3 leading-relaxed text-slate-400">{feature.text}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
