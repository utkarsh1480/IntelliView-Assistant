import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useInterviews, useCreateInterview } from "@/hooks/use-interviews";
import { Navbar } from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Plus, Code2, Clock, CheckCircle2, ChevronRight, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { data: interviews, isLoading } = useInterviews();
  const createMutation = useCreateInterview();
  const [showModal, setShowModal] = useState(false);
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    
    createMutation.mutate({ topic, difficulty }, {
      onSuccess: (data) => {
        setShowModal(false);
        setLocation(`/interview/${data.id}`);
      }
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4">
          <div>
            <h1 className="text-4xl font-display font-bold text-white mb-2">Your Interviews</h1>
            <p className="text-muted-foreground text-lg">Practice, perform, and review your technical skills.</p>
          </div>
          <Button onClick={() => setShowModal(true)} size="lg" className="gap-2 shadow-primary/30">
            <Plus className="h-5 w-5" />
            New Interview
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 rounded-xl bg-card/50 border border-border animate-pulse" />
            ))}
          </div>
        ) : !interviews?.length ? (
          <div className="glass-panel text-center py-24 rounded-2xl">
            <div className="inline-flex items-center justify-center p-4 bg-primary/10 rounded-full mb-6 ring-8 ring-primary/5">
              <Sparkles className="h-12 w-12 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">No interviews yet</h2>
            <p className="text-muted-foreground max-w-md mx-auto mb-8">
              Start your first AI-powered technical interview to evaluate your coding and problem-solving skills.
            </p>
            <Button onClick={() => setShowModal(true)} size="lg">Start Your First Interview</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {interviews.map((interview, index) => (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                key={interview.id}
              >
                <Link href={interview.status === "completed" ? `/interview/${interview.id}/report` : `/interview/${interview.id}`} className="block h-full">
                  <Card className="h-full hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10 transition-all duration-300 group cursor-pointer bg-card/60 backdrop-blur-sm">
                    <CardHeader className="pb-4">
                      <div className="flex justify-between items-start mb-2">
                        <div className="bg-primary/10 p-2.5 rounded-lg text-primary group-hover:scale-110 transition-transform">
                          <Code2 className="h-5 w-5" />
                        </div>
                        <Badge variant={interview.status === "completed" ? "success" : "default"}>
                          {interview.status === "completed" ? "Completed" : "In Progress"}
                        </Badge>
                      </div>
                      <CardTitle className="text-xl group-hover:text-primary transition-colors">
                        {interview.topic}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-2">
                        <Clock className="h-4 w-4" />
                        {format(new Date(interview.createdAt), 'MMM d, yyyy h:mm a')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/50">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Difficulty:</span>
                          <Badge variant={interview.difficulty === "hard" ? "destructive" : interview.difficulty === "medium" ? "outline" : "secondary"}>
                            {interview.difficulty}
                          </Badge>
                        </div>
                        
                        {interview.score !== null && interview.score !== undefined ? (
                          <div className="flex items-center gap-1.5 font-bold text-success">
                            <CheckCircle2 className="h-4 w-4" />
                            {interview.score}%
                          </div>
                        ) : (
                          <div className="flex items-center text-primary font-medium text-sm">
                            Continue <ChevronRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-card w-full max-w-lg rounded-2xl border border-border shadow-2xl p-6 relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-accent" />
            <h2 className="text-2xl font-bold text-white mb-2">New Interview</h2>
            <p className="text-muted-foreground mb-6">Select a topic and difficulty to begin your session.</p>

            <form onSubmit={handleStart} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Topic / Subject</label>
                <input 
                  type="text" 
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  placeholder="e.g. React Hooks, System Design, Python Basics" 
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Difficulty</label>
                <div className="grid grid-cols-3 gap-3">
                  {(["easy", "medium", "hard"] as const).map(level => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={`py-3 rounded-lg text-sm font-medium transition-all capitalize ${
                        difficulty === level 
                          ? level === 'hard' ? 'bg-destructive/20 border-destructive text-destructive' : 'bg-primary/20 border-primary text-primary'
                          : 'bg-background border border-border text-muted-foreground hover:bg-muted'
                      } border`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" className="flex-1" disabled={createMutation.isPending || !topic.trim()}>
                  {createMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : "Start Interview"}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
