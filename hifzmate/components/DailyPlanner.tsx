import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Calendar } from "./ui/calendar";
import { Badge } from "./ui/badge";
import { CheckCircle, Circle, Calendar as CalendarIcon, Target, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../src/contexts/AuthContext";
import { planService, DailyPlan } from "../../src/services/firebaseService";
import { Timestamp } from "firebase/firestore";

export default function DailyPlanner() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [ayahsPerDay, setAyahsPerDay] = useState("5");
  const [goal, setGoal] = useState("surah");
  const [difficulty, setDifficulty] = useState("moderate");
  const [reviewFrequency, setReviewFrequency] = useState("daily");
  const [loading, setLoading] = useState(false);
  const [activePlan, setActivePlan] = useState<DailyPlan | null>(null);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (currentUser) {
      loadActivePlan();
    }
  }, [currentUser]);

  const loadActivePlan = async () => {
    if (!currentUser) return;
    
    try {
      const plan = await planService.getActivePlan(currentUser.uid);
      if (plan) {
        setActivePlan(plan);
        setAyahsPerDay(plan.ayahsPerDay.toString());
        setGoal(plan.goal || "surah");
        if (plan.startDate) {
          const startDate = plan.startDate.toDate ? plan.startDate.toDate() : new Date(plan.startDate);
          setDate(startDate);
        }
      }
    } catch (error: any) {
      console.error("Failed to load plan:", error);
    }
  };

  const generatePlan = async () => {
    if (!currentUser || !date) {
      toast.error("Please select a start date");
      return;
    }

    try {
      setLoading(true);
      
      // Generate schedule (simplified - in real app, this would be more sophisticated)
      const schedule: any[] = [];
      const startDate = new Date(date);
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      
      for (let i = 0; i < 7; i++) {
        const dayDate = new Date(startDate);
        dayDate.setDate(startDate.getDate() + i);
        const tasks: any[] = [];
        
        // Add new memorization tasks
        for (let j = 0; j < parseInt(ayahsPerDay); j++) {
          tasks.push({
            id: `new-${i}-${j}`,
            ayah: `New Ayah ${j + 1}`,
            type: "New",
            completed: false,
          });
        }
        
        // Add review tasks based on frequency
        if (reviewFrequency === "daily" || (reviewFrequency === "alternate" && i % 2 === 0)) {
          tasks.push({
            id: `review-${i}`,
            ayah: "Previous Ayahs Review",
            type: "Review",
            completed: false,
          });
        }
        
        schedule.push({
          day: days[dayDate.getDay()],
          date: dayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          tasks,
        });
      }

      const planData: Omit<DailyPlan, 'id'> = {
        startDate: Timestamp.fromDate(date),
        ayahsPerDay: parseInt(ayahsPerDay),
        goal,
        schedule,
        active: true,
      };

      // Deactivate previous plans
      if (activePlan?.id) {
        await planService.updatePlanProgress(currentUser.uid, activePlan.id, { active: false });
      }

      // Create new plan
      const newPlan = await planService.createPlan(currentUser.uid, planData);
      setActivePlan({ ...planData, id: newPlan.id });
      
      toast.success("Daily plan generated successfully!");
    } catch (error: any) {
      console.error("Failed to generate plan:", error);
      toast.error("Failed to generate plan");
    } finally {
      setLoading(false);
    }
  };

  const toggleTaskComplete = async (taskId: string) => {
    if (!currentUser || !activePlan?.id) return;

    try {
      const updatedSchedule = activePlan.schedule.map((day: any) => ({
        ...day,
        tasks: day.tasks.map((task: any) =>
          task.id === taskId ? { ...task, completed: !task.completed } : task
        ),
      }));

      await planService.updatePlanProgress(currentUser.uid, activePlan.id, {
        schedule: updatedSchedule,
      });

      setActivePlan({ ...activePlan, schedule: updatedSchedule });
      toast.success("Task updated");
    } catch (error: any) {
      console.error("Failed to update task:", error);
      toast.error("Failed to update task");
    }
  };

  const schedule = activePlan?.schedule || [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-slate-900 mb-2">Daily Memorization Planner</h2>
        <p className="text-slate-600">Create a personalized schedule based on your goals and pace</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Settings */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Plan Settings</CardTitle>
            <CardDescription>Customize your memorization schedule</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ayahs">Ayahs per day</Label>
              <Input
                id="ayahs"
                type="number"
                value={ayahsPerDay}
                onChange={(e) => setAyahsPerDay(e.target.value)}
                min="1"
                max="20"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal">Memorization Goal</Label>
              <Select value={goal} onValueChange={setGoal}>
                <SelectTrigger id="goal">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="surah">Complete a Surah</SelectItem>
                  <SelectItem value="juz">Complete a Juz</SelectItem>
                  <SelectItem value="quran">Complete the Quran</SelectItem>
                  <SelectItem value="custom">Custom Goal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="difficulty">Difficulty Level</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger id="difficulty">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy (3-4 ayahs/day)</SelectItem>
                  <SelectItem value="moderate">Moderate (5-7 ayahs/day)</SelectItem>
                  <SelectItem value="challenging">Challenging (8-10 ayahs/day)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Review Frequency</Label>
              <Select value={reviewFrequency} onValueChange={setReviewFrequency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily Review</SelectItem>
                  <SelectItem value="alternate">Every Other Day</SelectItem>
                  <SelectItem value="weekly">Weekly Review</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Start Date</Label>
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                className="rounded-md border"
              />
            </div>

            <Button onClick={generatePlan} className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                "Generate Plan"
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Schedule View */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Your Weekly Schedule</CardTitle>
            <CardDescription>
              {activePlan ? "Your active memorization and review plan" : "Generate a plan to see your schedule"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {schedule.length > 0 ? (
              schedule.map((day: any, dayIndex: number) => (
                <div key={dayIndex} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CalendarIcon className="w-5 h-5 text-emerald-600" />
                      <div>
                        <h4 className="text-slate-900">{day.day}</h4>
                        <p className="text-sm text-slate-600">{day.date}</p>
                      </div>
                    </div>
                    <Badge variant={day.tasks.every((t: any) => t.completed) ? "default" : "secondary"}>
                      {day.tasks.filter((t: any) => t.completed).length}/{day.tasks.length} Complete
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    {day.tasks.map((task: any) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between p-3 bg-slate-50 rounded-md"
                      >
                        <div className="flex items-center gap-3">
                          {task.completed ? (
                            <CheckCircle 
                              className="w-5 h-5 text-emerald-600 cursor-pointer" 
                              onClick={() => toggleTaskComplete(task.id)}
                            />
                          ) : (
                            <Circle 
                              className="w-5 h-5 text-slate-400 cursor-pointer" 
                              onClick={() => toggleTaskComplete(task.id)}
                            />
                          )}
                          <div>
                            <p className="text-slate-900">{task.ayah}</p>
                            <Badge variant="outline" className="mt-1">
                              {task.type}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-slate-600">
                <Target className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p>No active plan. Generate a plan to get started!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Statistics */}
      {activePlan && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Target className="w-8 h-8 text-emerald-600" />
                <div>
                  <p className="text-sm text-slate-600">Estimated Completion</p>
                  <p className="text-xl text-slate-900">
                    {Math.ceil((schedule.reduce((sum: number, day: any) => sum + day.tasks.length, 0) / parseInt(ayahsPerDay)))} days
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <CalendarIcon className="w-8 h-8 text-blue-600" />
                <div>
                  <p className="text-sm text-slate-600">Total Ayahs to Memorize</p>
                  <p className="text-xl text-slate-900">
                    {schedule.reduce((sum: number, day: any) => sum + day.tasks.filter((t: any) => t.type === "New").length, 0)} ayahs
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-8 h-8 text-purple-600" />
                <div>
                  <p className="text-sm text-slate-600">Review Sessions</p>
                  <p className="text-xl text-slate-900">
                    {schedule.reduce((sum: number, day: any) => sum + day.tasks.filter((t: any) => t.type === "Review").length, 0)} per week
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
