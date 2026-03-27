import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { Navbar } from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, XCircle, ArrowRight, TrendingUp, BrainCircuit, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function ReportPage() {
  const { id } = useParams();
  const { apiFetch } = useApi();

  const { data: interview, isLoading } = useQuery({
    queryKey: ["/api/interviews", parseInt(id || "0")],
    queryFn: () => apiFetch<any>(`/api/interviews/${id}`),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!interview) return <div className="p-8 text-center text-white">Interview not found</div>;

  const score = interview.score || 0;
  const isExcellent = score >= 80;
  const isGood = score >= 60 && score < 80;

  let strengths: string[] = [];
  let weaknesses: string[] = [];
  try { strengths = JSON.parse(interview.strengths || "[]"); } catch { strengths = []; }
  try { weaknesses = JSON.parse(interview.weaknesses || "[]"); } catch { weaknesses = []; }
  const feedback = interview.feedback || "";
  const recommendation = interview.recommendation || "";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <Badge variant="outline" className="mb-4 text-primary border-primary/30 bg-primary/10">
            Interview Completed
          </Badge>
          <h1 className="text-4xl md:text-5xl font-display font-bold text-white mb-4">Performance Report</h1>
          <p className="text-xl text-muted-foreground">{interview.topic} • {interview.difficulty}</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

          {/* Score Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="md:col-span-1"
          >
            <Card className="h-full bg-card/60 backdrop-blur-sm border-border flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
              <div className={`absolute inset-0 bg-gradient-to-b opacity-10 ${isExcellent ? 'from-success' : isGood ? 'from-primary' : 'from-destructive'}`} />

              <div className="relative">
                <svg className="w-48 h-48 transform -rotate-90">
                  <circle cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-muted/30" />
                  <motion.circle
                    initial={{ strokeDashoffset: 553 }}
                    animate={{ strokeDashoffset: 553 - (553 * score) / 100 }}
                    transition={{ duration: 1.5, ease: "easeOut", delay: 0.5 }}
                    cx="96" cy="96" r="88"
                    stroke="currentColor"
                    strokeWidth="12"
                    fill="transparent"
                    strokeDasharray={553}
                    className={`${isExcellent ? 'text-success' : isGood ? 'text-primary' : 'text-destructive'} drop-shadow-[0_0_15px_currentColor]`}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-5xl font-display font-bold text-white">{score}</span>
                  <span className="text-sm font-medium text-muted-foreground mt-1">/ 100</span>
                </div>
              </div>

              <h3 className="text-xl font-bold text-white mt-8 mb-2">
                {isExcellent ? "Outstanding!" : isGood ? "Solid Performance" : "Needs Practice"}
              </h3>
              {recommendation && (
                <Badge variant="outline" className="mt-2 text-xs">{recommendation}</Badge>
              )}
            </Card>
          </motion.div>

          {/* Details Column */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="md:col-span-2 space-y-6"
          >
            <Card className="bg-card/60 backdrop-blur-sm border-border">
              <CardContent className="p-6 md:p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="bg-primary/20 p-2 rounded-lg text-primary">
                    <BrainCircuit className="h-6 w-6" />
                  </div>
                  <h2 className="text-2xl font-bold text-white">AI Feedback</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                  {/* Strengths */}
                  <div className="bg-success/5 border border-success/20 rounded-xl p-5">
                    <h4 className="text-success font-semibold flex items-center gap-2 mb-3">
                      <CheckCircle2 className="h-5 w-5" /> Key Strengths
                    </h4>
                    {strengths.length > 0 ? (
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        {strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-success mt-0.5">•</span> {s}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">No strengths data available.</p>
                    )}
                  </div>

                  {/* Weaknesses */}
                  <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-5">
                    <h4 className="text-destructive font-semibold flex items-center gap-2 mb-3">
                      <XCircle className="h-5 w-5" /> Areas to Improve
                    </h4>
                    {weaknesses.length > 0 ? (
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        {weaknesses.map((w, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-destructive mt-0.5">•</span> {w}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">No weaknesses data available.</p>
                    )}
                  </div>
                </div>

                {feedback && (
                  <div className="bg-accent/5 border border-accent/20 rounded-xl p-5 relative overflow-hidden mb-2">
                    <div className="absolute top-0 left-0 w-1 h-full bg-accent" />
                    <h4 className="text-white font-semibold flex items-center gap-2 mb-2">
                      <TrendingUp className="h-5 w-5 text-accent" /> Overall Feedback
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{feedback}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Link href="/">
                <Button size="lg" className="gap-2 px-8">
                  Dashboard <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
