import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Terminal, ArrowRight, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Register() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Registration failed");
      }

      login(data.token, data.user);
      setLocation("/");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      {/* Form Left Side */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12 z-10 bg-background/50 backdrop-blur-xl order-2 md:order-1">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-10 md:hidden">
            <Terminal className="h-10 w-10 text-primary mx-auto mb-4" />
            <h1 className="text-3xl font-display font-bold text-white">IntelliView</h1>
          </div>
          
          <div className="glass-panel p-8 sm:p-10 rounded-3xl">
            <h2 className="text-2xl font-bold text-white mb-2">Create an account</h2>
            <p className="text-muted-foreground mb-8">Start your technical interview journey.</p>

            {error && (
              <div className="bg-destructive/10 border border-destructive/30 text-destructive text-sm p-4 rounded-xl mb-6">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground ml-1">Full Name</label>
                <Input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe" 
                  required
                  className="h-12 bg-background/80"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground ml-1">Email</label>
                <Input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com" 
                  required
                  className="h-12 bg-background/80"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground ml-1">Password</label>
                <Input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters" 
                  minLength={6}
                  required
                  className="h-12 bg-background/80"
                />
              </div>
              
              <Button type="submit" className="w-full h-12 text-base mt-2" disabled={isLoading}>
                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                  <>
                    Sign Up
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </>
                )}
              </Button>
            </form>

            <p className="mt-8 text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="text-primary hover:text-primary/80 font-medium transition-colors">
                Log in
              </Link>
            </p>
          </div>
        </motion.div>
      </div>

      {/* Visual Right Side */}
      <div className="hidden md:flex flex-1 relative items-center justify-center overflow-hidden order-1 md:order-2">
        <div className="absolute inset-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
            alt="Hero Background" 
            className="w-full h-full object-cover opacity-40 scale-x-[-1]"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-background via-background/80 to-transparent" />
        </div>
        <div className="relative z-10 p-12 max-w-lg text-right ml-auto">
          <div className="bg-primary/20 p-4 rounded-2xl inline-block mb-6 border border-primary/30">
            <Terminal className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-5xl font-display font-bold text-white mb-6 leading-tight">
            Level up your career.
          </h1>
          <p className="text-xl text-muted-foreground leading-relaxed">
            Join thousands of developers practicing with our AI platform to land their dream roles at top tech companies.
          </p>
        </div>
      </div>
    </div>
  );
}
