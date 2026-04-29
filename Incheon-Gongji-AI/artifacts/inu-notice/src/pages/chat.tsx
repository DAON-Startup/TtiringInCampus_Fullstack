import { Layout } from "@/components/layout";
import { useState, useRef, useEffect } from "react";
import { 
  useListChatSessions, 
  useCreateChatSession, 
  useGetChatSession, 
  useSendChatMessage,
  useDeleteChatSession,
  getListChatSessionsQueryKey,
  getGetChatSessionQueryKey,
  ChatMessageRole
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { MessageCirclePlus, Send, Sparkles, MessageSquare, Menu, Trash2, X, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

export default function Chat() {
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [input, setInput] = useState("");
  
  const { data: sessions, isLoading: isLoadingSessions } = useListChatSessions();
  const createSession = useCreateChatSession();
  const deleteSession = useDeleteChatSession();
  const sendMessage = useSendChatMessage();
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: activeSession, isLoading: isLoadingChat } = useGetChatSession(
    activeSessionId || 0,
    { query: { enabled: !!activeSessionId, queryKey: getGetChatSessionQueryKey(activeSessionId || 0) } }
  );

  // Auto-select first session if none selected
  useEffect(() => {
    if (!activeSessionId && sessions && sessions.length > 0) {
      setActiveSessionId(sessions[0].id);
    }
  }, [sessions, activeSessionId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeSession?.messages, sendMessage.isPending]);

  const handleNewSession = async () => {
    try {
      const res = await createSession.mutateAsync({ data: { title: "새 대화" } });
      setActiveSessionId(res.id);
      setIsSidebarOpen(false);
      queryClient.invalidateQueries({ queryKey: getListChatSessionsQueryKey() });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteSession = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteSession.mutateAsync({ sessionId: id });
      if (activeSessionId === id) setActiveSessionId(null);
      queryClient.invalidateQueries({ queryKey: getListChatSessionsQueryKey() });
    } catch (e) {
      console.error(e);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeSessionId) return;

    const userMessage = input.trim();
    setInput("");

    // Optimistic update for UI feel
    const prevSession = queryClient.getQueryData<any>(getGetChatSessionQueryKey(activeSessionId));
    if (prevSession) {
      queryClient.setQueryData(getGetChatSessionQueryKey(activeSessionId), {
        ...prevSession,
        messages: [...prevSession.messages, {
          id: Date.now(),
          sessionId: activeSessionId,
          role: "user",
          content: userMessage,
          relatedNoticeIds: [],
          createdAt: new Date().toISOString()
        }]
      });
    }

    try {
      await sendMessage.mutateAsync({
        sessionId: activeSessionId,
        data: { content: userMessage }
      });
      queryClient.invalidateQueries({ queryKey: getGetChatSessionQueryKey(activeSessionId) });
      queryClient.invalidateQueries({ queryKey: getListChatSessionsQueryKey() }); // Updates message count
    } catch (error) {
      // Revert on error
      queryClient.invalidateQueries({ queryKey: getGetChatSessionQueryKey(activeSessionId) });
    }
  };

  return (
    <Layout title="AI 공지 요약">
      <div className="flex flex-col h-[calc(100dvh-120px)] bg-background relative overflow-hidden">
        
        {/* Mobile Header Overlay to open sidebar */}
        <div className="flex items-center gap-2 p-2 border-b border-border bg-muted/30">
          <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </Button>
          <div className="font-medium text-sm flex-1 truncate">
            {activeSession?.title || "새 대화"}
          </div>
          <Button variant="ghost" size="icon" onClick={handleNewSession} className="text-primary">
            <MessageCirclePlus className="w-5 h-5" />
          </Button>
        </div>

        {/* Sidebar Overlay */}
        {isSidebarOpen && (
          <div className="absolute inset-0 z-50 flex">
            <div className="w-3/4 max-w-[280px] bg-background shadow-2xl border-r border-border flex flex-col h-full">
              <div className="p-4 border-b border-border flex items-center justify-between">
                <span className="font-bold text-primary">대화 기록</span>
                <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <div className="p-3">
                <Button className="w-full justify-start gap-2" onClick={handleNewSession}>
                  <MessageCirclePlus className="w-4 h-4" /> 새 채팅 시작
                </Button>
              </div>
              <ScrollArea className="flex-1 p-2">
                <div className="flex flex-col gap-1">
                  {isLoadingSessions ? (
                    <Skeleton className="h-10 w-full" />
                  ) : sessions?.map(session => (
                    <div 
                      key={session.id}
                      className={cn(
                        "flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors group",
                        activeSessionId === session.id ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted"
                      )}
                      onClick={() => {
                        setActiveSessionId(session.id);
                        setIsSidebarOpen(false);
                      }}
                    >
                      <div className="flex items-center gap-2 truncate flex-1">
                        <MessageSquare className="w-4 h-4 shrink-0 opacity-70" />
                        <span className="text-sm truncate">{session.title}</span>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 hover:text-destructive shrink-0"
                        onClick={(e) => handleDeleteSession(session.id, e)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
            <div className="flex-1 bg-black/20 backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)} />
          </div>
        )}

        {/* Chat Area */}
        {!activeSessionId ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
            <Sparkles className="w-12 h-12 mb-4 text-primary/40" />
            <h2 className="text-lg font-bold text-foreground mb-2">무엇이든 물어보세요</h2>
            <p className="text-sm">학사일정, 장학금 신청 기간, 행사 정보 등 인천대 공지사항에 대해 AI가 답변해 드립니다.</p>
            <Button className="mt-6 rounded-full" onClick={handleNewSession}>대화 시작하기</Button>
          </div>
        ) : (
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
              {isLoadingChat ? (
                <div className="flex justify-center py-4"><Skeleton className="h-8 w-8 rounded-full" /></div>
              ) : activeSession?.messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-sm">
                  <p>대화를 시작해보세요.</p>
                  <div className="flex flex-wrap justify-center gap-2 mt-4">
                    {["이번 달 주요 학사일정 알려줘", "최근 올라온 장학금 공지 있어?", "졸업 요건 관련된 공지 찾아줘"].map(q => (
                      <Badge 
                        key={q} 
                        variant="outline" 
                        className="cursor-pointer hover:bg-muted font-normal py-1.5"
                        onClick={() => setInput(q)}
                      >
                        {q}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : (
                activeSession?.messages.map((msg, i) => (
                  <div key={msg.id || i} className={cn("flex flex-col max-w-[85%]", msg.role === ChatMessageRole.user ? "self-end items-end" : "self-start items-start")}>
                    <div className={cn(
                      "p-3 rounded-2xl text-[15px] leading-relaxed break-words",
                      msg.role === ChatMessageRole.user 
                        ? "bg-primary text-primary-foreground rounded-tr-sm" 
                        : "bg-muted text-foreground rounded-tl-sm border border-border/50 shadow-sm"
                    )}>
                      {msg.role === ChatMessageRole.assistant && (
                        <div className="flex items-center gap-1 mb-1 text-primary">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span className="text-xs font-bold">AI Assistant</span>
                        </div>
                      )}
                      {msg.content}
                    </div>
                    
                    {/* Related Notices */}
                    {msg.role === ChatMessageRole.assistant && msg.relatedNoticeIds && msg.relatedNoticeIds.length > 0 && (
                      <div className="flex flex-col gap-1 mt-2 w-full">
                        {msg.relatedNoticeIds.map(nid => (
                          <Link key={nid} href={`/notices/${nid}`}>
                            <div className="flex items-center gap-2 p-2 rounded-lg border border-border/50 bg-background hover:bg-muted transition-colors text-xs text-primary cursor-pointer w-fit shadow-sm">
                              <AlertCircle className="w-3 h-3" />
                              <span>관련 공지 #{nid} 확인하기</span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
              {sendMessage.isPending && (
                <div className="self-start max-w-[85%] p-4 rounded-2xl rounded-tl-sm bg-muted border border-border/50 flex gap-1 items-center">
                  <div className="w-2 h-2 rounded-full bg-primary/40 animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-primary/60 animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:0.4s]" />
                </div>
              )}
            </div>

            <div className="p-3 border-t border-border bg-background/80 backdrop-blur-md">
              <form onSubmit={handleSend} className="flex items-end gap-2 relative">
                <Input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="공지사항에 대해 질문해보세요..."
                  className="rounded-2xl bg-muted/50 border-transparent focus-visible:bg-background pr-12 min-h-[44px]"
                  disabled={sendMessage.isPending}
                />
                <Button 
                  type="submit" 
                  size="icon" 
                  className="absolute right-1 bottom-1 h-9 w-9 rounded-xl"
                  disabled={!input.trim() || sendMessage.isPending}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </div>
          </>
        )}
        
      </div>
      
    </Layout>
  );
}
