import { useState } from "react";
import { useListStudyPlans, useCreateStudyPlan, useDeleteStudyPlan, getListStudyPlansQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarDays, Loader2, Plus, Target, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function Planner() {
  const queryClient = useQueryClient();
  const { data: plans, isLoading } = useListStudyPlans();
  const createPlan = useCreateStudyPlan();
  const deletePlan = useDeleteStudyPlan();
  
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    subject: "",
    goal: "",
    targetExam: "",
    hoursPerDay: "2",
    deadline: "",
    skillLevel: "beginner"
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createPlan.mutate({
      data: {
        ...formData,
        hoursPerDay: parseInt(formData.hoursPerDay) || 2
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListStudyPlansQueryKey() });
        setOpen(false);
        setFormData({ subject: "", goal: "", targetExam: "", hoursPerDay: "2", deadline: "", skillLevel: "beginner" });
        toast.success("Study plan created!");
      },
      onError: () => toast.error("Failed to create study plan")
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Study Planner</h1>
          <p className="text-muted-foreground mt-1">AI-generated structured study schedules.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" /> New Plan</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Study Plan</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Subject</Label>
                <Input required value={formData.subject} onChange={e => setFormData(p => ({...p, subject: e.target.value}))} placeholder="e.g. Calculus I" />
              </div>
              <div className="space-y-2">
                <Label>Main Goal</Label>
                <Input required value={formData.goal} onChange={e => setFormData(p => ({...p, goal: e.target.value}))} placeholder="e.g. Master integration" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Skill Level</Label>
                  <Select value={formData.skillLevel} onValueChange={v => setFormData(p => ({...p, skillLevel: v}))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Hours/Day</Label>
                  <Input type="number" min="1" max="12" required value={formData.hoursPerDay} onChange={e => setFormData(p => ({...p, hoursPerDay: e.target.value}))} />
                </div>
              </div>
              <Button type="submit" className="w-full mt-4" disabled={createPlan.isPending}>
                {createPlan.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate Plan"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isLoading ? (
          [1,2,3].map(i => <Skeleton key={i} className="h-64 w-full rounded-xl" />)
        ) : plans?.length === 0 ? (
          <div className="col-span-full text-center py-12 border rounded-xl bg-muted/20">
            <CalendarDays className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-xl font-bold mb-2">No study plans yet</h3>
            <p className="text-muted-foreground mb-4">Create your first AI-generated study plan.</p>
            <Button onClick={() => setOpen(true)} variant="outline">Create Plan</Button>
          </div>
        ) : (
          plans?.map(plan => (
            <Card key={plan.id} className="relative overflow-hidden group">
              <div className="absolute top-4 right-4">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => deletePlan.mutate({ id: plan.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListStudyPlansQueryKey() }) })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <CardHeader>
                <CardDescription className="uppercase tracking-wider font-semibold text-xs text-primary">{plan.skillLevel}</CardDescription>
                <CardTitle className="text-2xl">{plan.subject}</CardTitle>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
                  <Target className="h-4 w-4" /> {plan.goal}
                </div>
              </CardHeader>
              <CardContent>
                <div className="prose dark:prose-invert text-sm line-clamp-4 text-muted-foreground">
                  {plan.planContent}
                </div>
                <div className="mt-6 flex items-center justify-between border-t pt-4">
                  <span className="text-xs font-medium bg-secondary px-2 py-1 rounded-md">{plan.hoursPerDay}h / day</span>
                  <Button variant="link" className="px-0 h-auto text-primary">View Full Plan</Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
