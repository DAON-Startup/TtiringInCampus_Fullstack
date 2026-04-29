import { useState } from "react";
import { Layout } from "@/components/layout";
import { useListNotices, useGetNoticeStats } from "@workspace/api-client-react";
import { NoticeCard } from "@/components/notice-card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Search, ChevronRight } from "lucide-react";
import { useSearch } from "wouter";
import { Link } from "wouter";

const CATEGORIES = ["전체", "학사일정", "장학", "취업/창업", "행사/공모전", "일반"];

export default function Home() {
  const searchParams = new URLSearchParams(useSearch());
  const initialCategory = searchParams.get("category") || "전체";

  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const { data: stats, isLoading: isStatsLoading } = useGetNoticeStats();
  const { data: noticesData, isLoading: isNoticesLoading } = useListNotices({
    category: category === "전체" ? undefined : category,
    search: debouncedSearch || undefined,
    limit: 30,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(search);
  };

  return (
    <Layout title="띠링인캠퍼스">
      <div className="flex flex-col">
        {/* Hero Banner */}
        <div className="bg-primary text-primary-foreground px-5 py-5 shadow-lg shadow-primary/20">
          <h2 className="text-lg font-bold mb-0.5">띠링인캠퍼스</h2>
          <div className="flex items-center justify-between">
            <p className="text-primary-foreground/80 text-xs">
              최근 공지 {isStatsLoading ? "..." : stats?.recentCount ?? 0}건 등록됨
            </p>
            <Link href="/recent">
              <button className="flex items-center gap-0.5 text-primary-foreground/90 hover:text-primary-foreground text-xs font-medium transition-opacity hover:opacity-90">
                최근 공지 보기
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </Link>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="sticky top-14 z-40 bg-background/95 backdrop-blur-md border-b border-border shadow-sm">
          <div className="p-3 pb-0">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="공지사항 검색..."
                className="pl-9 bg-muted/50 border-transparent focus-visible:bg-background h-10 rounded-xl"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (e.target.value === "") setDebouncedSearch("");
                }}
              />
            </form>
          </div>

          <ScrollArea className="w-full whitespace-nowrap pt-3 pb-2 px-3">
            <div className="flex w-max space-x-2 px-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                    category === cat
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted/50 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <ScrollBar orientation="horizontal" className="invisible" />
          </ScrollArea>
        </div>

        {/* Notice List */}
        <div className="flex-1 p-3 flex flex-col gap-2.5">
          {isNoticesLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="w-full h-28 rounded-xl" />
            ))
          ) : noticesData?.notices && noticesData.notices.length > 0 ? (
            noticesData.notices.map((notice) => (
              <NoticeCard key={notice.id} notice={notice} />
            ))
          ) : (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
              <Search className="w-8 h-8 mb-2 opacity-20" />
              <p className="text-sm">검색 결과가 없습니다.</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
