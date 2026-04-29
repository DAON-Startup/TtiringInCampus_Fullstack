import { Layout } from "@/components/layout";
import { useListBookmarks, useDeleteBookmark, getListBookmarksQueryKey } from "@workspace/api-client-react";
import { NoticeCard } from "@/components/notice-card";
import { Skeleton } from "@/components/ui/skeleton";
import { BookmarkMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function Bookmarks() {
  const { data: bookmarks, isLoading } = useListBookmarks();
  const deleteBookmark = useDeleteBookmark();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleRemove = async (noticeId: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      await deleteBookmark.mutateAsync({ noticeId });
      queryClient.invalidateQueries({ queryKey: getListBookmarksQueryKey() });
      toast({ description: "북마크가 삭제되었습니다." });
    } catch (error) {
      toast({ variant: "destructive", description: "삭제에 실패했습니다." });
    }
  };

  return (
    <Layout title="북마크한 공지" showBack hideBottomNav>
      <div className="p-3 flex flex-col gap-2.5">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="w-full h-28 rounded-xl" />
          ))
        ) : bookmarks && bookmarks.length > 0 ? (
          bookmarks.map((bookmark) => (
            <div key={bookmark.id} className="relative group">
              <NoticeCard notice={bookmark.notice} />
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 text-muted-foreground hover:text-destructive z-10 bg-background/80 backdrop-blur-sm"
                onClick={(e) => handleRemove(bookmark.noticeId, e)}
              >
                <BookmarkMinus className="w-4 h-4" />
              </Button>
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center h-[60vh] text-muted-foreground">
            <BookmarkMinus className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-sm font-medium">북마크한 공지사항이 없습니다.</p>
            <p className="text-xs mt-1">관심있는 공지를 북마크해 보세요.</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
