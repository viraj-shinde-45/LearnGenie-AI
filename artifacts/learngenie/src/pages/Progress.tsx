import { useGetProgress } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, Award, Flame, Target } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

export default function Progress() {
  const { data: progress, isLoading } = useGetProgress();

  if (isLoading) {
    return <div className="p-8"><Skeleton className="h-[500px] w-full" /></div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your Progress</h1>
        <p className="text-muted-foreground mt-1">Track your learning journey over time.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <Flame className="h-8 w-8 text-accent mb-2" />
            <div className="text-3xl font-bold">{progress?.streak || 0}</div>
            <div className="text-sm text-muted-foreground">Day Streak</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <Activity className="h-8 w-8 text-chart-1 mb-2" />
            <div className="text-3xl font-bold">{progress?.totalMinutes || 0}</div>
            <div className="text-sm text-muted-foreground">Minutes Learned</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <Target className="h-8 w-8 text-chart-2 mb-2" />
            <div className="text-3xl font-bold">{progress?.topicsCompleted || 0}</div>
            <div className="text-sm text-muted-foreground">Topics Completed</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <Award className="h-8 w-8 text-chart-4 mb-2" />
            <div className="text-3xl font-bold">{progress?.achievements?.length || 0}</div>
            <div className="text-sm text-muted-foreground">Achievements</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Study Time (Last 7 Days)</CardTitle>
            <CardDescription>Minutes spent learning each day</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {progress?.dailySessions?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progress.dailySessions}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, { weekday: 'short' })} axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: 'hsl(var(--muted))' }}
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }} 
                  />
                  <Bar dataKey="minutes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">No data available yet</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quiz Performance</CardTitle>
            <CardDescription>Recent quiz scores trend</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
             {progress?.quizScores?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progress.quizScores}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }} 
                  />
                  <Line type="monotone" dataKey="score" stroke="hsl(var(--chart-4))" strokeWidth={3} dot={{ r: 4, fill: "hsl(var(--chart-4))" }} />
                </LineChart>
              </ResponsiveContainer>
             ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">No quizzes taken yet</div>
             )}
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-4">Achievements Unlocked</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {progress?.achievements?.map((ach) => (
            <div key={ach.id} className="flex items-center gap-4 p-4 border rounded-xl bg-card">
              <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center text-2xl">
                {ach.icon}
              </div>
              <div>
                <h4 className="font-bold">{ach.title}</h4>
                <p className="text-xs text-muted-foreground">{ach.description}</p>
              </div>
            </div>
          ))}
          {(!progress?.achievements || progress.achievements.length === 0) && (
            <div className="col-span-full p-8 border border-dashed rounded-xl text-center text-muted-foreground">
              Keep learning to unlock achievements!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
