import { Layout } from "@/components/layout";
import { useGetRecentNotices } from "@workspace/api-client-react";
import { NoticeCard } from "@/components/notice-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock } from "lucide-react";

export default function Recent() {
  const { data: notices, isLoading } = useGetRecentNotices();

  return (
    <Layout title="최근 등록된 공지" showBack>
      <div className="p-3 flex flex-col gap-2.5">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="w-full h-28 rounded-xl" />
          ))
        ) : notices && notices.length > 0 ? (
          notices.map((notice) => (
            <NoticeCard key={notice.id} notice={notice} />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center h-[55vh] text-muted-foreground">
            <Clock className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-sm font-medium">최근 등록된 공지가 없습니다.</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
