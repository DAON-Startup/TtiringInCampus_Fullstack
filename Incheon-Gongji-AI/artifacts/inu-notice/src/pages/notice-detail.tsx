import { useParams } from "wouter";
import { Layout } from "@/components/layout";
import { useGetNotice, useCreateBookmark, useDeleteBookmark, useListBookmarks, getListBookmarksQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Eye, Paperclip, Share2, Bookmark, BookmarkCheck, CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";

export default function NoticeDetail() {
  const { id } = useParams();
  const noticeId = Number(id);
  const { data: notice, isLoading } = useGetNotice(noticeId, { query: { enabled: !!noticeId } });
  
  const { data: bookmarks } = useListBookmarks();
  const isBookmarked = bookmarks?.some(b => b.noticeId === noticeId);
  
  const createBookmark = useCreateBookmark();
  const deleteBookmark = useDeleteBookmark();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleBookmark = async () => {
    if (!notice) return;
    try {
      if (isBookmarked) {
        await deleteBookmark.mutateAsync({ noticeId });
        toast({ description: "북마크가 해제되었습니다." });
      } else {
        await createBookmark.mutateAsync({ data: { noticeId } });
        toast({ description: "북마크에 추가되었습니다." });
      }
      queryClient.invalidateQueries({ queryKey: getListBookmarksQueryKey() });
    } catch (error) {
      toast({ variant: "destructive", description: "오류가 발생했습니다." });
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: notice?.title,
        url: window.location.href
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast({ description: "링크가 클립보드에 복사되었습니다." });
    }
  };

  if (isLoading) {
    return (
      <Layout showBack hideBottomNav>
        <div className="p-4 flex flex-col gap-4">
          <Skeleton className="w-20 h-6 rounded-full" />
          <Skeleton className="w-full h-16" />
          <Skeleton className="w-full h-64" />
        </div>
      </Layout>
    );
  }

  if (!notice) return <Layout showBack hideBottomNav><div className="p-8 text-center">공지를 찾을 수 없습니다.</div></Layout>;

  return (
    <Layout showBack hideBottomNav title="공지사항 상세">
      <div className="bg-background min-h-full">
        {/* Header */}
        <div className="p-5 border-b border-border">
          <div className="flex items-center gap-2 mb-3">
            {notice.isImportant && <Badge variant="destructive">필독</Badge>}
            <Badge variant="secondary" className="bg-primary/10 text-primary">{notice.category}</Badge>
          </div>
          <h1 className="text-xl font-bold leading-snug mb-4">{notice.title}</h1>
          
          <div className="flex flex-wrap items-center justify-between gap-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-3">
              <span className="font-medium text-foreground/80">{notice.author}</span>
              <span>{format(new Date(notice.postedAt), "yyyy.MM.dd")}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <Eye className="w-4 h-4" />
                <span>{notice.viewCount}</span>
              </div>
              {notice.attachmentCount > 0 && (
                <div className="flex items-center gap-1">
                  <Paperclip className="w-4 h-4" />
                  <span>{notice.attachmentCount}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          <div 
            className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap break-words text-foreground/90 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: notice.content }}
          />
        </div>
      </div>

      {/* Fixed Action Bar at Bottom */}
      <div className="fixed bottom-0 left-0 right-0 p-3 bg-background/80 backdrop-blur-md border-t border-border flex gap-2 max-w-md mx-auto z-50">
        <Button variant="outline" size="icon" className="h-12 w-12 rounded-xl shrink-0" onClick={handleBookmark}>
          {isBookmarked ? <BookmarkCheck className="w-5 h-5 text-primary" /> : <Bookmark className="w-5 h-5" />}
        </Button>
        <Button variant="outline" size="icon" className="h-12 w-12 rounded-xl shrink-0" onClick={handleShare}>
          <Share2 className="w-5 h-5" />
        </Button>
        <Link href={`/todos?add=${notice.id}`} className="flex-1">
          <Button className="w-full h-12 rounded-xl font-bold shadow-lg shadow-primary/20">
            <CalendarPlus className="w-5 h-5 mr-2" />
            할일로 등록하기
          </Button>
        </Link>
      </div>
      {/* Pad bottom so content isn't hidden behind action bar */}
      <div className="h-20" />
    </Layout>
  );
}
