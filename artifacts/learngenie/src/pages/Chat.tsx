import { useState, useRef, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { 
  useListConversations, 
  useCreateConversation, 
  useGetConversation,
  useDeleteConversation,
  getListConversationsQueryKey,
  getGetConversationQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { MessageSquare, Plus, Trash2, Send, Bot, User, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

export default function Chat() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const currentId = params.id ? parseInt(params.id) : null;
  const queryClient = useQueryClient();

  const { data: conversations, isLoading: loadingConvos } = useListConversations();
  const createConvo = useCreateConversation();
  const deleteConvo = useDeleteConversation();

  const { data: currentConvo, isLoading: loadingCurrent } = useGetConversation(currentId as number, {
    query: { enabled: !!currentId, queryKey: getGetConversationQueryKey(currentId as number) }
  });

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [currentConvo?.messages, streamingContent]);

  const handleNewChat = () => {
    createConvo.mutate(
      { data: { title: "New Conversation" } },
      {
        onSuccess: (convo) => {
          queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
          setLocation(`/chat/${convo.id}`);
        }
      }
    );
  };

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteConvo.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
          if (currentId === id) setLocation("/chat");
          toast.success("Conversation deleted");
        }
      }
    );
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isStreaming) return;
    
    let targetId = currentId;

    if (!targetId) {
      try {
        const newConvo = await createConvo.mutateAsync({ data: { title: input.substring(0, 30) } });
        targetId = newConvo.id;
        setLocation(`/chat/${newConvo.id}`);
        queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      } catch (err) {
        toast.error("Failed to create conversation");
        return;
      }
    }

    const userMsg = input;
    setInput("");
    setIsStreaming(true);
    setStreamingContent("");

    // Optimistically update cache to show user message
    if (targetId) {
      queryClient.setQueryData(getGetConversationQueryKey(targetId), (old: any) => {
        if (!old) return old;
        return {
          ...old,
          messages: [...(old.messages || []), { id: Date.now(), role: "user", content: userMsg, createdAt: new Date().toISOString() }]
        };
      });
    }

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/chat/conversations/${targetId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMsg })
      });
      
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const lines = decoder.decode(value).split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = JSON.parse(line.slice(6));
            if (data.done) break;
            if (data.content) {
              setStreamingContent(prev => prev + data.content);
            }
          }
        }
      }
      
      queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(targetId!) });
    } catch (err) {
      toast.error("Failed to send message");
    } finally {
      setIsStreaming(false);
      setStreamingContent("");
    }
  };

  return (
    <div className="flex h-[calc(100vh-10rem)] border rounded-xl overflow-hidden bg-card animate-in fade-in zoom-in-95 duration-300">
      <div className="w-64 border-r bg-muted/30 flex flex-col hidden md:flex">
        <div className="p-4 border-b">
          <Button onClick={handleNewChat} className="w-full justify-start gap-2" variant="outline">
            <Plus className="h-4 w-4" /> New Chat
          </Button>
        </div>
        <ScrollArea className="flex-1 p-2">
          {loadingConvos ? (
            <div className="space-y-2 p-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : conversations?.length === 0 ? (
            <div className="text-center p-4 text-sm text-muted-foreground">No conversations yet</div>
          ) : (
            <div className="space-y-1">
              {conversations?.map(c => (
                <div 
                  key={c.id}
                  onClick={() => setLocation(`/chat/${c.id}`)}
                  className={`
                    flex items-center justify-between p-2 rounded-lg cursor-pointer text-sm transition-colors group
                    ${currentId === c.id ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted text-muted-foreground'}
                  `}
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <MessageSquare className="h-4 w-4 shrink-0" />
                    <span className="truncate">{c.title}</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive shrink-0"
                    onClick={(e) => handleDelete(c.id, e)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>
      
      <div className="flex-1 flex flex-col relative bg-background">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          {!currentId && !isStreaming ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                <Bot className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-2">How can I help you learn today?</h2>
              <p className="text-muted-foreground mb-8">Ask me to explain a concept, quiz you, or help you understand a difficult topic.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {["Explain quantum physics simply", "Quiz me on world history", "How do I study for calculus?", "Help me practice Spanish"].map(prompt => (
                  <Button key={prompt} variant="outline" className="h-auto py-3 justify-start text-left whitespace-normal" onClick={() => { setInput(prompt); }}>
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <AnimatePresence initial={false}>
                {currentConvo?.messages?.map((msg) => (
                  <motion.div 
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                  >
                    <div className={`h-8 w-8 shrink-0 rounded-full flex items-center justify-center ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                      {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>
                    <div className={`px-4 py-3 rounded-2xl max-w-[80%] ${msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-muted rounded-tl-sm'}`}>
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {isStreaming && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-4"
                >
                  <div className="h-8 w-8 shrink-0 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl max-w-[80%] bg-muted rounded-tl-sm">
                    {streamingContent ? (
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{streamingContent}</p>
                    ) : (
                      <div className="flex gap-1 items-center h-5">
                        <span className="h-1.5 w-1.5 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="h-1.5 w-1.5 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="h-1.5 w-1.5 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </>
          )}
        </div>
        
        <div className="p-4 bg-background border-t">
          <form onSubmit={handleSend} className="relative max-w-3xl mx-auto flex items-end gap-2">
            <Input 
              placeholder="Message AI Tutor..." 
              value={input}
              onChange={e => setInput(e.target.value)}
              className="pr-12 py-6 rounded-2xl bg-muted/50 border-muted-foreground/20 focus-visible:ring-primary/50"
              disabled={isStreaming}
            />
            <Button 
              type="submit" 
              size="icon" 
              disabled={!input.trim() || isStreaming}
              className="absolute right-2 bottom-2 h-9 w-9 rounded-xl"
            >
              {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
