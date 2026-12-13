import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const user = await signIn({ email, password });

      const routes = {
        POLICYHOLDER: "/customer",
        OFFICER: "/officer",
        ADMIN: "/admin",
      };

      navigate(routes[user.role], { replace: true });
    } catch {
      setError("Unable to sign in. Check your credentials and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-slate-950 p-14 text-white lg:flex">
        <Link to="/" className="flex items-center gap-3 text-xl font-bold">
          <ShieldCheck className="h-9 w-9 text-teal-400" />
          ClaimPilot AI
        </Link>

        <div>
          <p className="mb-5 text-sm font-semibold uppercase tracking-widest text-teal-400">
            Intelligent insurance
          </p>
          <h1 className="max-w-lg text-5xl font-bold leading-tight">
            More clarity.
            <br />
            Less uncertainty.
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-slate-400">
            An intelligent platform connecting policyholders and insurance
            professionals through transparent, evidence-driven claim analysis.
          </p>
        </div>

        <p className="text-sm text-slate-500">
          AI-assisted. Human-reviewed. Evidence-driven.
        </p>
      </section>

      <section className="flex items-center justify-center bg-white p-8">
        <div className="w-full max-w-md">
          <ShieldCheck className="mb-8 h-12 w-12 text-teal-600" />

          <h2 className="text-3xl font-bold text-slate-900">
            Welcome back
          </h2>

          <p className="mt-2 text-slate-500">
            Sign in to your ClaimPilot workspace.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium">
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium">
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={visible ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 p-3 pr-12 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />

                <button
                  type="button"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? "Hide password" : "Show password"}
                  className="absolute right-4 top-3 text-slate-400"
                >
                  {visible ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 p-3 font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {busy ? "Signing in..." : "Sign in"}
              <ArrowRight size={18} />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            New to ClaimPilot?{" "}
            <Link to="/register" className="font-semibold text-teal-600">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
