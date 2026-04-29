import { useState } from "react";
import { Layout } from "@/components/layout";
import { useListNotices } from "@workspace/api-client-react";
import { NoticeCard } from "@/components/notice-card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocation, useSearch } from "wouter";

const CATEGORIES = ["전체", "학사일정", "장학", "취업/창업", "행사/공모전", "일반"];

export default function Notices() {
  const searchParams = new URLSearchParams(useSearch());
  const initialCategory = searchParams.get("category") || "전체";
  
  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const { data, isLoading } = useListNotices({
    category: category === "전체" ? undefined : category,
    search: debouncedSearch || undefined,
    limit: 20
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(search);
  };

  return (
    <Layout title="공지사항">
      <div className="flex flex-col h-full">
        {/* Search & Filter Header */}
        <div className="sticky top-14 z-40 bg-background/95 backdrop-blur-md border-b border-border shadow-sm">
          <div className="p-3 pb-0">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="공지사항 검색..."
                className="pl-9 bg-muted/50 border-transparent focus-visible:bg-background h-10 rounded-xl"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="w-full h-28 rounded-xl" />
            ))
          ) : data?.notices && data.notices.length > 0 ? (
            data.notices.map((notice) => (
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
