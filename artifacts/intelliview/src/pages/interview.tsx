import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useInterview, useCompleteInterview, useSubmitCode } from "@/hooks/use-interviews";
import { useChatStream } from "@/hooks/use-chat-stream";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Play, SquareSquare, Send, CheckCircle2, XCircle, Clock, Zap, Bot, User, BrainCircuit } from "lucide-react";
import Editor from "@monaco-editor/react";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";

const LANGUAGES = [
  { id: 63, name: "JavaScript", monaco: "javascript" },
  { id: 74, name: "TypeScript", monaco: "typescript" },
  { id: 71, name: "Python", monaco: "python" },
  { id: 62, name: "Java", monaco: "java" },
  { id: 54, name: "C++", monaco: "cpp" },
  { id: 60, name: "Go", monaco: "go" },
];

export default function InterviewPage() {
  const { id } = useParams();
  const interviewId = parseInt(id || "0");
  const [, setLocation] = useLocation();

  const { data: interview, isLoading } = useInterview(interviewId);
  const completeMutation = useCompleteInterview();
  const codeMutation = useSubmitCode();
  
  const { sendMessage, isStreaming, streamedText } = useChatStream(interviewId);

  const [messages, setMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");
  
  const [code, setCode] = useState("// Write your solution here\n");
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [codeResult, setCodeResult] = useState<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (interview?.messages) {
      setMessages(interview.messages);
    }
  }, [interview]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamedText]);

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!interview) return <div className="p-8 text-center text-white">Interview not found</div>;

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isStreaming) return;

    const newMsg = {
      id: Date.now(),
      interviewId,
      role: "user",
      content: chatInput,
      createdAt: new Date().toISOString()
    };

    setMessages(prev => [...prev, newMsg]);
    setChatInput("");
    
    sendMessage(chatInput, (aiMsg) => {
      setMessages(prev => [...prev, aiMsg]);
    });
  };

  const handleRunCode = () => {
    // Basic context for the problem is the last AI message
    const lastAiMessage = messages.filter(m => m.role === 'assistant').pop()?.content || "Solve the problem";
    
    codeMutation.mutate({
      id: interviewId,
      code,
      language: language.name,
      languageId: language.id,
      problem: lastAiMessage
    }, {
      onSuccess: (data) => {
        setCodeResult(data);
      }
    });
  };

  const handleEndInterview = () => {
    if(confirm("Are you sure you want to end this interview and generate a report?")) {
      completeMutation.mutate(interviewId, {
        onSuccess: () => {
          setLocation(`/interview/${interviewId}/report`);
        }
      });
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* Top Header */}
      <header className="h-14 border-b border-border bg-card/50 flex items-center justify-between px-4 sm:px-6 flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-primary" />
            <span className="font-display font-bold text-white">IntelliView</span>
          </div>
          <div className="h-4 w-px bg-border hidden sm:block" />
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-sm font-medium text-foreground">{interview.topic}</span>
            <Badge variant="outline" className="text-[10px] uppercase">{interview.difficulty}</Badge>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Button variant="destructive" size="sm" onClick={handleEndInterview} disabled={completeMutation.isPending}>
            {completeMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <SquareSquare className="h-4 w-4 mr-2" />}
            End Interview
          </Button>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0">
        
        {/* Left: Chat Panel */}
        <div className="w-full lg:w-1/3 flex flex-col border-r border-border bg-card/20 min-h-0 h-[50vh] lg:h-full">
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {messages.length === 0 && !isStreaming && (
              <div className="text-center text-muted-foreground mt-10">
                <Bot className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p>The AI interviewer is ready. Say hello to begin!</p>
              </div>
            )}
            
            {messages.map((msg, idx) => (
              <div key={msg.id || idx} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${msg.role === 'user' ? 'bg-primary/20 text-primary' : 'bg-accent/20 text-accent'}`}>
                  {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${msg.role === 'user' ? 'bg-primary/10 border border-primary/20 text-white' : 'bg-muted/50 border border-border text-foreground'}`}>
                  <div className="markdown-body text-sm">
                    <ReactMarkdown
                      components={{
                        code({node, children, className, ...props}: any) {
                          const match = /language-(\w+)/.exec(className || '');
                          const isBlock = node?.position?.start?.line !== node?.position?.end?.line || match;
                          return isBlock && match ? (
                            <SyntaxHighlighter
                              style={vscDarkPlus as any}
                              language={match[1]}
                              PreTag="div"
                            >
                              {String(children).replace(/\n$/, '')}
                            </SyntaxHighlighter>
                          ) : (
                            <code className="bg-black/30 px-1 rounded text-xs font-mono" {...props}>
                              {children}
                            </code>
                          );
                        }
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            ))}
            
            {isStreaming && (
              <div className="flex gap-3">
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-accent/20 text-accent flex items-center justify-center">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-muted/50 border border-border text-foreground">
                  <div className="markdown-body text-sm">
                    <ReactMarkdown>{streamedText || "..."}</ReactMarkdown>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          
          <div className="p-4 border-t border-border bg-card/40 flex-shrink-0">
            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="Message your interviewer..."
                className="flex-1 bg-background border border-border rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50"
                disabled={isStreaming}
              />
              <Button type="submit" size="icon" disabled={!chatInput.trim() || isStreaming}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>

        {/* Right: Code Panel */}
        <div className="w-full lg:w-2/3 flex flex-col min-h-0 h-[50vh] lg:h-full">
          {/* Code Header */}
          <div className="h-12 border-b border-border bg-card/30 flex items-center justify-between px-4 flex-shrink-0">
            <div className="flex items-center gap-2">
              <select 
                value={language.id}
                onChange={e => {
                  const lang = LANGUAGES.find(l => l.id === parseInt(e.target.value));
                  if(lang) setLanguage(lang);
                }}
                className="bg-background border border-border rounded-md text-xs px-2 py-1.5 text-white focus:outline-none"
              >
                {LANGUAGES.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <Button size="sm" onClick={handleRunCode} disabled={codeMutation.isPending} className="h-8 text-xs bg-success hover:bg-success/90 text-success-foreground">
              {codeMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1.5" /> : <Play className="h-3 w-3 mr-1.5" />}
              Run Code
            </Button>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 min-h-0 relative">
            <Editor
              height="100%"
              language={language.monaco}
              theme="vs-dark"
              value={code}
              onChange={(val) => setCode(val || "")}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: "JetBrains Mono",
                padding: { top: 16 },
                scrollBeyondLastLine: false,
                lineHeight: 24,
              }}
            />
          </div>

          {/* Code Output Panel */}
          {codeResult && (
            <div className="h-[30%] border-t border-border flex flex-col bg-background/90 flex-shrink-0">
              <div className="flex items-center justify-between px-4 py-2 border-b border-border/50 bg-card/50">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Execution Result</span>
                <Badge variant={codeResult.status === "Accepted" ? "success" : "destructive"}>
                  {codeResult.status}
                </Badge>
              </div>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col md:flex-row gap-4">
                
                {/* Console Output */}
                <div className="flex-1 space-y-2">
                  <div className="text-xs font-medium text-foreground mb-1">Console Output</div>
                  <pre className="font-mono text-xs bg-black/50 p-3 rounded-lg border border-border/50 h-[calc(100%-1.5rem)] overflow-auto text-gray-300">
                    {codeResult.compileOutput || codeResult.stderr || codeResult.stdout || "No output"}
                  </pre>
                </div>
                
                {/* AI Evaluation */}
                <div className="flex-1 space-y-2">
                  <div className="text-xs font-medium text-foreground mb-1 flex items-center gap-1.5">
                    <Zap className="h-3 w-3 text-primary" /> AI Evaluation
                  </div>
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 h-[calc(100%-1.5rem)] overflow-auto text-sm">
                    <div className="flex items-center gap-4 mb-3 pb-3 border-b border-primary/10">
                      <div className="flex items-center gap-1">
                        {codeResult.aiEvaluation.correct ? <CheckCircle2 className="h-4 w-4 text-success" /> : <XCircle className="h-4 w-4 text-destructive" />}
                        <span className="font-medium text-white">{codeResult.aiEvaluation.correct ? "Correct" : "Incorrect"}</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3 w-3" /> O({codeResult.aiEvaluation.timeComplexity})
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <SquareSquare className="h-3 w-3" /> O({codeResult.aiEvaluation.spaceComplexity})
                      </div>
                    </div>
                    <p className="text-muted-foreground leading-relaxed text-xs">
                      {codeResult.aiEvaluation.feedback}
                    </p>
                  </div>
                </div>

              </div>
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
