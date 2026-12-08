"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles } from "lucide-react";

export default function SignUpPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      if (res.ok) {
        toast.success("Account created! Please sign in.");
        router.push("/sign-in");
      } else {
        const data = await res.json();
        toast.error(data.error || "Sign up failed.");
      }
    } catch {
      toast.error("Network error.");
    }
  };

  return (
    <main className="min-h-dvh flex items-center justify-center p-4 bg-[#07080c]">
      <div className="mx-auto max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="size-8 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white font-bold">
              R
            </div>
            <span className="text-2xl font-bold text-white">Recaply</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Create account</h1>
          <p className="mt-2 text-white/60">Start generating your wrapped reports.</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 shadow-2xl shadow-black/40">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alite"
                required
                className="rounded-2xl border border-white/10 bg-white/3 px-4 py-3 text-white placeholder:text-white/30 focus-visible:ring-1 focus-visible:ring-fuchsia-400"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="rounded-2xl border border-white/10 bg-white/3 px-4 py-3 text-white placeholder:text-white/30 focus-visible:ring-1 focus-visible:ring-fuchsia-400"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="rounded-2xl border border-white/10 bg-white/3 px-4 py-3 text-white placeholder:text-white/30 focus-visible:ring-1 focus-visible:ring-fuchsia-400"
              />
            </div>
            <Button
              type="submit"
              className="w-full h-12 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-bold shadow-lg shadow-fuchsia-500/30"
            >
              Create account
            </Button>
          </form>
          <p className="mt-6 text-center text-xs text-white/50">
            Already have an account?{" "}
            <a href="/sign-in" className="text-violet-400 hover:text-violet-300 underline">Sign in</a>
          </p>
        </div>
      </div>
    </main>
  );
}
