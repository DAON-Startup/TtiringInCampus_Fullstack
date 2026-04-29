import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useListBookmarks,
  useListTriggers,
  useCreateTrigger,
  useUpdateTrigger,
  useDeleteTrigger,
  getListTriggersQueryKey,
  useListNotices,
} from "@workspace/api-client-react";
import { NoticeCard } from "@/components/notice-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  BellRing,
  Bookmark,
  Trash2,
  Plus,
  Bell,
  BellOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

type Tab = "bookmarks" | "keywords";

export default function My() {
  const [activeTab, setActiveTab] = useState<Tab>("bookmarks");
  const [newKeyword, setNewKeyword] = useState("");

  const queryClient = useQueryClient();
  const { toast } = useToast();

  /* --- Bookmarks --- */
  const { data: bookmarks, isLoading: isBookmarksLoading } = useListBookmarks();

  /* --- Triggers --- */
  const { data: triggers, isLoading: isTriggersLoading } = useListTriggers();
  const createTrigger = useCreateTrigger();
  const updateTrigger = useUpdateTrigger();
  const deleteTrigger = useDeleteTrigger();

  const activeKeywords = (triggers ?? [])
    .filter((t) => t.isActive)
    .map((t) => t.keyword);

  const { data: matchedNoticesData, isLoading: isMatchedLoading } = useListNotices(
    { search: activeKeywords.join(" "), limit: 30 },
    { query: { enabled: activeKeywords.length > 0 } }
  );

  const handleAddKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyword.trim()) return;
    try {
      await createTrigger.mutateAsync({ data: { keyword: newKeyword.trim() } });
      setNewKeyword("");
      queryClient.invalidateQueries({ queryKey: getListTriggersQueryKey() });
      toast({ description: "키워드가 추가되었습니다." });
    } catch {
      toast({ variant: "destructive", description: "추가 실패" });
    }
  };

  const handleToggle = async (id: number, isActive: boolean) => {
    try {
      queryClient.setQueryData(getListTriggersQueryKey(), (old: any) => {
        if (!old) return old;
        return old.map((t: any) => (t.id === id ? { ...t, isActive: !isActive } : t));
      });
      await updateTrigger.mutateAsync({ id, data: { isActive: !isActive } });
      queryClient.invalidateQueries({ queryKey: getListTriggersQueryKey() });
    } catch {
      toast({ variant: "destructive", description: "상태 변경 실패" });
      queryClient.invalidateQueries({ queryKey: getListTriggersQueryKey() });
    }
  };

  const handleDeleteKeyword = async (id: number) => {
    try {
      await deleteTrigger.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListTriggersQueryKey() });
      toast({ description: "키워드가 삭제되었습니다." });
    } catch {
      toast({ variant: "destructive", description: "삭제 실패" });
    }
  };

  return (
    <Layout>
      {/* Unified sticky header: title + tabs together */}
      <div className="sticky top-0 z-40 bg-background border-b border-border">
        <div className="h-14 flex items-center justify-center">
          <h1 className="text-lg font-bold">My 공지</h1>
        </div>
        <div className="flex border-t border-border/50">
        <button
          onClick={() => setActiveTab("bookmarks")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors border-b-2",
            activeTab === "bookmarks"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Bookmark className="w-4 h-4" />
          북마크
          {bookmarks && bookmarks.length > 0 && (
            <Badge variant="secondary" className="px-1.5 py-0 h-4 text-[10px]">
              {bookmarks.length}
            </Badge>
          )}
        </button>
        <button
          onClick={() => setActiveTab("keywords")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors border-b-2",
            activeTab === "keywords"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <BellRing className="w-4 h-4" />
          키워드 알림
          {triggers && triggers.length > 0 && (
            <Badge
              variant={activeKeywords.length > 0 ? "default" : "secondary"}
              className="px-1.5 py-0 h-4 text-[10px]"
            >
              {triggers.length}
            </Badge>
          )}
        </button>
        </div>
      </div>

      {/* Bookmarks Tab */}
      {activeTab === "bookmarks" && (
        <div className="p-3 flex flex-col gap-2.5">
          {isBookmarksLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="w-full h-28 rounded-xl" />
            ))
          ) : bookmarks && bookmarks.length > 0 ? (
            bookmarks.map((bookmark) => (
              <NoticeCard key={bookmark.id} notice={bookmark.notice} />
            ))
          ) : (
            <div className="flex flex-col items-center justify-center h-[55vh] text-muted-foreground">
              <Bookmark className="w-12 h-12 mb-4 opacity-20" />
              <p className="text-sm font-medium">북마크한 공지가 없습니다.</p>
              <p className="text-xs mt-1">공지 목록의 북마크 아이콘을 눌러 저장하세요.</p>
            </div>
          )}
        </div>
      )}

      {/* Keywords Tab */}
      {activeTab === "keywords" && (
        <div className="p-4 flex flex-col gap-5">
          {/* Tab header with link to full settings */}
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">키워드를 등록하면 관련 공지를 한눈에 볼 수 있어요.</p>
            <Link href="/triggers">
              <button className="flex items-center gap-1 text-xs text-primary font-medium hover:opacity-80 transition-opacity">
                <Bell className="w-3.5 h-3.5" />
                알림 설정
              </button>
            </Link>
          </div>

          {/* Add keyword form */}
          <form onSubmit={handleAddKeyword} className="flex gap-2">
            <Input
              placeholder="예: 장학금, 토익, 근로장학생"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              className="flex-1 bg-background"
            />
            <Button type="submit" disabled={!newKeyword.trim() || createTrigger.isPending}>
              <Plus className="w-4 h-4 mr-1" />
              추가
            </Button>
          </form>

          {/* Trigger list */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-bold text-muted-foreground px-1 uppercase tracking-wide">
              등록된 키워드{" "}
              <span className="text-primary normal-case">{triggers?.length ?? 0}개</span>
            </h3>

            {isTriggersLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="w-full h-16 bg-muted animate-pulse rounded-xl" />
                ))}
              </div>
            ) : triggers && triggers.length > 0 ? (
              triggers.map((trigger) => (
                <Card
                  key={trigger.id}
                  className="p-3 flex items-center justify-between bg-background shadow-sm"
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      {trigger.isActive ? (
                        <Bell className="w-3.5 h-3.5 text-primary" />
                      ) : (
                        <BellOff className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      <span className="font-medium text-sm">{trigger.keyword}</span>
                    </div>
                    <span className="text-xs text-muted-foreground pl-5">
                      매칭된 공지 {trigger.matchCount}건
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={trigger.isActive}
                      onCheckedChange={() => handleToggle(trigger.id, trigger.isActive)}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDeleteKeyword(trigger.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </Card>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground border border-dashed rounded-xl text-sm">
                등록된 키워드가 없습니다.
              </div>
            )}
          </div>

          {/* Matched Notices */}
          {activeKeywords.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                  키워드 매칭 공지
                </h3>
                <div className="flex gap-1 flex-wrap justify-end">
                  {activeKeywords.map((kw) => (
                    <Badge key={kw} variant="secondary" className="text-[10px] px-2 py-0">
                      {kw}
                    </Badge>
                  ))}
                </div>
              </div>

              {isMatchedLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="w-full h-24 rounded-xl" />
                ))
              ) : matchedNoticesData?.notices && matchedNoticesData.notices.length > 0 ? (
                matchedNoticesData.notices.map((notice) => (
                  <NoticeCard key={notice.id} notice={notice} compact />
                ))
              ) : (
                <div className="text-center py-6 text-sm text-muted-foreground bg-muted/40 rounded-xl">
                  활성 키워드와 일치하는 공지가 없습니다.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
