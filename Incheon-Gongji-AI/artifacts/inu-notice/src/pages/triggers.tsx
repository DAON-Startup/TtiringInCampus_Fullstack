import { useState } from "react";
import { Layout } from "@/components/layout";
import { 
  useListTriggers, 
  useCreateTrigger, 
  useUpdateTrigger, 
  useDeleteTrigger,
  getListTriggersQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Trash2, Plus, BellRing } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Triggers() {
  const { data: triggers, isLoading } = useListTriggers();
  const createTrigger = useCreateTrigger();
  const updateTrigger = useUpdateTrigger();
  const deleteTrigger = useDeleteTrigger();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [newKeyword, setNewKeyword] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyword.trim()) return;

    try {
      await createTrigger.mutateAsync({
        data: { keyword: newKeyword.trim() }
      });
      setNewKeyword("");
      queryClient.invalidateQueries({ queryKey: getListTriggersQueryKey() });
      toast({ description: "알림 키워드가 추가되었습니다." });
    } catch (e) {
      toast({ variant: "destructive", description: "추가 실패" });
    }
  };

  const handleToggle = async (id: number, isActive: boolean) => {
    try {
      // Optimistic
      queryClient.setQueryData(getListTriggersQueryKey(), (old: any) => {
        if (!old) return old;
        return old.map((t: any) => t.id === id ? { ...t, isActive: !isActive } : t);
      });
      
      await updateTrigger.mutateAsync({ id, data: { isActive: !isActive } });
      queryClient.invalidateQueries({ queryKey: getListTriggersQueryKey() });
    } catch (e) {
      toast({ variant: "destructive", description: "상태 변경 실패" });
      queryClient.invalidateQueries({ queryKey: getListTriggersQueryKey() });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteTrigger.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListTriggersQueryKey() });
      toast({ description: "키워드가 삭제되었습니다." });
    } catch (e) {
      toast({ variant: "destructive", description: "삭제 실패" });
    }
  };

  return (
    <Layout title="키워드 알림 설정" showBack hideBottomNav>
      <div className="p-4 flex flex-col gap-6">
        
        <div className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-xl border border-border">
          <BellRing className="w-5 h-5 mb-2 text-primary" />
          <p>등록한 키워드가 포함된 새로운 공지가 올라오면 푸시 알림을 받을 수 있습니다.</p>
        </div>

        <form onSubmit={handleAdd} className="flex gap-2">
          <Input 
            placeholder="예: 장학금, 토익, 근로장학생" 
            value={newKeyword}
            onChange={(e) => setNewKeyword(e.target.value)}
            className="flex-1 bg-background"
          />
          <Button type="submit" disabled={!newKeyword.trim() || createTrigger.isPending}>
            <Plus className="w-4 h-4 mr-1" /> 추가
          </Button>
        </form>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-foreground px-1">등록된 키워드 <span className="text-primary">{triggers?.length || 0}</span></h3>
          
          {isLoading ? (
            <div className="space-y-2">
              <div className="w-full h-16 bg-muted animate-pulse rounded-xl" />
              <div className="w-full h-16 bg-muted animate-pulse rounded-xl" />
            </div>
          ) : triggers && triggers.length > 0 ? (
            triggers.map(trigger => (
              <Card key={trigger.id} className="p-3 flex items-center justify-between bg-background shadow-sm hover:shadow-md transition-shadow">
                <div className="flex flex-col gap-1">
                  <span className="font-medium text-base">{trigger.keyword}</span>
                  <span className="text-xs text-muted-foreground">
                    매칭된 공지: {trigger.matchCount}건
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Switch 
                    checked={trigger.isActive} 
                    onCheckedChange={() => handleToggle(trigger.id, trigger.isActive)}
                  />
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(trigger.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            ))
          ) : (
            <div className="text-center py-10 text-muted-foreground border border-dashed rounded-xl">
              등록된 키워드가 없습니다.
            </div>
          )}
        </div>

      </div>
    </Layout>
  );
}
