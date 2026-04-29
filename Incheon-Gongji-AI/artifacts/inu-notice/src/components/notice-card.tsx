import { useRef, useState } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import {
  Notice,
  useListBookmarks,
  useCreateBookmark,
  useDeleteBookmark,
  getListBookmarksQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Eye, Paperclip, Bookmark, BookmarkCheck, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface NoticeCardProps {
  notice: Notice;
  compact?: boolean;
}

const SWIPE_MAX = 72;

export function NoticeCard({ notice, compact = false }: NoticeCardProps) {
  const [offsetX, setOffsetX] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const startXRef = useRef(0);
  const dragging = useRef(false);

  const { data: bookmarks } = useListBookmarks();
  const isBookmarked = bookmarks?.some((b) => b.noticeId === notice.id);
  const createBookmark = useCreateBookmark();
  const deleteBookmark = useDeleteBookmark();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      if (isBookmarked) {
        await deleteBookmark.mutateAsync({ noticeId: notice.id });
        toast({ description: "북마크가 해제되었습니다." });
      } else {
        await createBookmark.mutateAsync({ data: { noticeId: notice.id } });
        toast({ description: "북마크에 추가되었습니다." });
      }
      queryClient.invalidateQueries({ queryKey: getListBookmarksQueryKey() });
    } catch {
      toast({ variant: "destructive", description: "오류가 발생했습니다." });
    }
  };

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/notices/${notice.id}`;
    if (navigator.share) {
      navigator.share({ title: notice.title, url }).catch(console.error);
    } else {
      navigator.clipboard.writeText(url);
      toast({ description: "링크가 복사되었습니다." });
    }
    setOffsetX(0);
    setRevealed(false);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    startXRef.current = e.touches[0].clientX;
    dragging.current = true;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!dragging.current) return;
    const dx = e.touches[0].clientX - startXRef.current;
    if (revealed) {
      const newX = Math.min(0, Math.max(-SWIPE_MAX, -SWIPE_MAX + dx));
      setOffsetX(newX);
    } else if (dx < 0) {
      setOffsetX(Math.max(dx, -SWIPE_MAX));
    }
  };

  const onTouchEnd = () => {
    dragging.current = false;
    if (offsetX < -SWIPE_MAX / 2) {
      setOffsetX(-SWIPE_MAX);
      setRevealed(true);
    } else {
      setOffsetX(0);
      setRevealed(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-xl">
      {/* Share action behind card */}
      <div className="absolute right-0 top-0 h-full w-[72px] flex items-center justify-center bg-blue-500 rounded-r-xl z-0">
        <button
          onClick={handleShare}
          className="flex flex-col items-center gap-1 text-white w-full h-full justify-center"
        >
          <Share2 className="w-5 h-5" />
          <span className="text-[10px] font-medium">공유</span>
        </button>
      </div>

      {/* Card (slides left to reveal share) */}
      <div
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: dragging.current ? "none" : "transform 0.22s ease",
          position: "relative",
          zIndex: 1,
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <Link href={`/notices/${notice.id}`}>
          <Card
            className={cn(
              "cursor-pointer hover-elevate transition-all border-l-4 relative",
              notice.isImportant ? "border-l-destructive" : "border-l-transparent"
            )}
          >
            {/* Bookmark button */}
            <button
              onClick={handleBookmark}
              className="absolute top-2.5 right-2.5 z-10 p-1 rounded-full text-muted-foreground hover:text-primary transition-colors"
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 text-primary" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>

            <CardContent className={cn("p-4 pr-10 flex flex-col gap-2", compact && "py-3")}>
              <div className="flex items-start gap-2">
                <div className="flex flex-wrap items-center gap-1.5 flex-1">
                  {notice.isImportant && (
                    <Badge
                      variant="destructive"
                      className="px-1.5 py-0 h-5 text-[10px] uppercase font-bold"
                    >
                      필독
                    </Badge>
                  )}
                  <Badge
                    variant="secondary"
                    className="px-1.5 py-0 h-5 text-[10px] font-medium bg-primary/10 text-primary hover:bg-primary/20"
                  >
                    {notice.category}
                  </Badge>
                  <h3 className="font-medium text-sm leading-tight line-clamp-2 flex-1">
                    {notice.title}
                  </h3>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
                <div className="flex items-center gap-3">
                  <span className="truncate max-w-[100px]">{notice.author}</span>
                  <span>{format(new Date(notice.postedAt), "yyyy.MM.dd")}</span>
                </div>
                <div className="flex items-center gap-2">
                  {notice.attachmentCount > 0 && (
                    <div className="flex items-center gap-0.5">
                      <Paperclip className="w-3 h-3" />
                      <span>{notice.attachmentCount}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-0.5">
                    <Eye className="w-3 h-3" />
                    <span>{notice.viewCount}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
