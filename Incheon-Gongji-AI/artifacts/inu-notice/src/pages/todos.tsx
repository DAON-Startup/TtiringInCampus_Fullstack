import { useState } from "react";
import { Layout } from "@/components/layout";
import { 
  useListTodos, 
  useCreateTodo, 
  useUpdateTodo, 
  useDeleteTodo,
  useGetNotice,
  getListTodosQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trash2, Plus, Calendar as CalendarIcon, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Link, useSearch } from "wouter";

export default function Todos() {
  const searchParams = new URLSearchParams(useSearch());
  const addNoticeId = searchParams.get("add");
  const parsedNoticeId = addNoticeId ? Number(addNoticeId) : null;
  
  const { data: todos, isLoading } = useListTodos();
  const createTodo = useCreateTodo();
  const updateTodo = useUpdateTodo();
  const deleteTodo = useDeleteTodo();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [showAddForm, setShowAddForm] = useState(!!addNoticeId);

  // If opened via "Add to Todo" from notice detail, optionally fetch notice info to prefill
  const { data: linkedNotice } = useGetNotice(parsedNoticeId || 0, { 
    query: { enabled: !!parsedNoticeId } 
  });

  const handleToggle = async (id: number, currentCompleted: boolean) => {
    try {
      // Optimistic update
      queryClient.setQueryData(getListTodosQueryKey(), (old: any) => {
        if (!old) return old;
        return old.map((t: any) => t.id === id ? { ...t, completed: !currentCompleted } : t);
      });
      
      await updateTodo.mutateAsync({ id, data: { completed: !currentCompleted } });
      queryClient.invalidateQueries({ queryKey: getListTodosQueryKey() });
    } catch (e) {
      toast({ variant: "destructive", description: "상태 변경 실패" });
      queryClient.invalidateQueries({ queryKey: getListTodosQueryKey() });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteTodo.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListTodosQueryKey() });
      toast({ description: "할일이 삭제되었습니다." });
    } catch (e) {
      toast({ variant: "destructive", description: "삭제 실패" });
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() && !linkedNotice) return;

    try {
      const title = newTaskTitle.trim() || (linkedNotice ? `[공지 확인] ${linkedNotice.title}` : "새 할일");
      
      await createTodo.mutateAsync({
        data: {
          title,
          priority: "medium",
          sourceNoticeId: parsedNoticeId,
        }
      });
      
      setNewTaskTitle("");
      setShowAddForm(false);
      queryClient.invalidateQueries({ queryKey: getListTodosQueryKey() });
      toast({ description: "할일이 추가되었습니다." });
      
      // Clear URL params if added from notice
      if (addNoticeId) {
        window.history.replaceState(null, "", "/todos");
      }
    } catch (e) {
      toast({ variant: "destructive", description: "할일 추가 실패" });
    }
  };

  const pendingTodos = todos?.filter(t => !t.completed) || [];
  const completedTodos = todos?.filter(t => t.completed) || [];

  return (
    <Layout title="할일 관리">
      <div className="p-4 flex flex-col gap-6">
        
        {/* Add Form */}
        {showAddForm ? (
          <Card className="p-4 border-primary/20 bg-primary/5">
            <form onSubmit={handleAdd} className="flex flex-col gap-3">
              <Label className="font-bold text-primary">새 할일 추가</Label>
              {linkedNotice && (
                <div className="text-xs text-muted-foreground bg-background p-2 rounded-md border flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-primary" />
                  <span className="line-clamp-2">연결된 공지: {linkedNotice.title}</span>
                </div>
              )}
              <Input 
                autoFocus
                placeholder={linkedNotice ? "할일 제목 (비워두면 공지 제목 사용)" : "할일 제목을 입력하세요"} 
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="bg-background"
              />
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="ghost" onClick={() => {
                  setShowAddForm(false);
                  if (addNoticeId) window.history.replaceState(null, "", "/todos");
                }}>취소</Button>
                <Button type="submit">저장하기</Button>
              </div>
            </form>
          </Card>
        ) : (
          <Button 
            className="w-full rounded-xl h-12 shadow-sm border-dashed" 
            variant="outline"
            onClick={() => setShowAddForm(true)}
          >
            <Plus className="w-5 h-5 mr-2" /> 새 할일 추가
          </Button>
        )}

        {/* Todo List */}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-bold text-foreground px-1 mb-1">
            진행중 <span className="text-primary ml-1">{pendingTodos.length}</span>
          </h3>
          
          {pendingTodos.length === 0 && !isLoading ? (
            <div className="text-center py-8 text-sm text-muted-foreground bg-muted/30 rounded-xl border border-dashed">
              진행중인 할일이 없습니다.
            </div>
          ) : (
            pendingTodos.map(todo => (
              <TodoItem 
                key={todo.id} 
                todo={todo} 
                onToggle={() => handleToggle(todo.id, todo.completed)} 
                onDelete={() => handleDelete(todo.id)} 
              />
            ))
          )}
        </div>

        {completedTodos.length > 0 && (
          <div className="flex flex-col gap-2 opacity-60">
            <h3 className="text-sm font-bold text-foreground px-1 mb-1">
              완료됨 <span className="ml-1">{completedTodos.length}</span>
            </h3>
            {completedTodos.map(todo => (
              <TodoItem 
                key={todo.id} 
                todo={todo} 
                onToggle={() => handleToggle(todo.id, todo.completed)} 
                onDelete={() => handleDelete(todo.id)} 
              />
            ))}
          </div>
        )}

      </div>
    </Layout>
  );
}

function TodoItem({ todo, onToggle, onDelete }: { todo: any, onToggle: () => void, onDelete: () => void }) {
  return (
    <Card className={cn(
      "overflow-hidden transition-all",
      todo.completed ? "bg-muted/50" : "bg-background shadow-sm hover:shadow-md"
    )}>
      <div className="p-3 flex items-start gap-3">
        <Checkbox 
          checked={todo.completed} 
          onCheckedChange={onToggle}
          className="mt-1 rounded-full w-5 h-5"
        />
        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <span className={cn(
            "text-sm font-medium leading-snug",
            todo.completed && "line-through text-muted-foreground"
          )}>
            {todo.title}
          </span>
          
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {todo.priority === 'high' && !todo.completed && (
              <Badge variant="destructive" className="text-[9px] px-1.5 py-0 h-4">중요</Badge>
            )}
            {todo.dueDate && (
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                <CalendarIcon className="w-3 h-3" />
                {format(new Date(todo.dueDate), "MM.dd")}
              </div>
            )}
            {todo.sourceNoticeId && (
              <Link href={`/notices/${todo.sourceNoticeId}`}>
                <span className="text-[10px] text-primary hover:underline cursor-pointer flex items-center gap-0.5">
                  <AlertCircle className="w-3 h-3" />
                  관련 공지
                </span>
              </Link>
            )}
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0" onClick={onDelete}>
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
}
