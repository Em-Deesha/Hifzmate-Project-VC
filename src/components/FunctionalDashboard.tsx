import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../hifzmate/components/ui/card";
import { Progress } from "../../hifzmate/components/ui/progress";
import { Badge } from "../../hifzmate/components/ui/badge";
import { Button } from "../../hifzmate/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../hifzmate/components/ui/tabs";
import { BookOpen, Target, TrendingUp, Award, Calendar, Flame } from "lucide-react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useAuth } from "../contexts/AuthContext";
import { statsService, progressService, mistakeService } from "../services/firebaseService";
import { toast } from "sonner";

interface DashboardProps {
  onNavigate: (view: string) => void;
  activeTab?: string;
}

export default function FunctionalDashboard({ onNavigate, activeTab = "overview" }: DashboardProps) {
  const { currentUser, userProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [progressData, setProgressData] = useState<any[]>([]);
  const [weeklyProgress, setWeeklyProgress] = useState<any[]>([]);
  const [mistakeTypes, setMistakeTypes] = useState<any[]>([]);
  const [stats, setStats] = useState<any[]>([]);

  useEffect(() => {
    if (!currentUser) return;
    loadDashboardData();
  }, [currentUser]);

  const loadDashboardData = async () => {
    if (!currentUser) return;

    try {
      setLoading(true);
      
      // Get user stats
      const userStats = await statsService.getUserStats(currentUser.uid);
      
      // Get all surah progress
      const allProgress = await progressService.getAllSurahProgress(currentUser.uid);
      
      // Convert progress to array format
      const progressArray = Object.entries(allProgress).map(([surah, data]) => ({
        surah,
        progress: data.completionPercentage,
      }));

      // Get weekly progress
      const weekly = await statsService.getWeeklyProgress(currentUser.uid);
      const weeklyFormatted = weekly.map((item) => ({
        day: item.date.toLocaleDateString('en-US', { weekday: 'short' }),
        ayahs: item.ayahs || 0,
      }));

      // Get mistake stats
      const mistakeStats = await mistakeService.getMistakeStats(currentUser.uid);
      const mistakeTypesArray = [
        { name: "Tajweed", value: mistakeStats.byType.tajweed, color: "#10b981" },
        { name: "Pronunciation", value: mistakeStats.byType.pronunciation, color: "#3b82f6" },
        { name: "Memory", value: mistakeStats.byType.memory, color: "#f59e0b" },
      ];

      // Set stats
      const statsArray = [
        {
          label: "Total Ayahs Memorized",
          value: userProfile?.totalAyahsMemorized?.toString() || "0",
          icon: BookOpen,
          color: "text-emerald-600"
        },
        {
          label: "Current Streak",
          value: `${userProfile?.currentStreak || 0} days`,
          icon: Flame,
          color: "text-orange-500"
        },
        {
          label: "Accuracy Rate",
          value: "87%", // Calculate from recitation sessions
          icon: Target,
          color: "text-blue-600"
        },
        {
          label: "Badges Earned",
          value: userStats?.achievements?.length?.toString() || "0",
          icon: Award,
          color: "text-purple-600"
        },
      ];

      setProgressData(progressArray);
      setWeeklyProgress(weeklyFormatted.length > 0 ? weeklyFormatted : [
        { day: "Mon", ayahs: 0 },
        { day: "Tue", ayahs: 0 },
        { day: "Wed", ayahs: 0 },
        { day: "Thu", ayahs: 0 },
        { day: "Fri", ayahs: 0 },
        { day: "Sat", ayahs: 0 },
        { day: "Sun", ayahs: 0 },
      ]);
      setMistakeTypes(mistakeTypesArray);
      setStats(statsArray);
    } catch (error: any) {
      console.error('Error loading dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const overallProgress = userProfile?.totalAyahsMemorized 
    ? ((userProfile.totalAyahsMemorized / 6236) * 100).toFixed(1)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-slate-900 mb-2">
          Welcome back{userProfile?.name ? `, ${userProfile.name}` : ''}! 🌙
        </h2>
        <p className="text-slate-600">Track your progress and continue your memorization</p>
      </div>

      <Tabs defaultValue={activeTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="tracker">Progress Tracker</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 mb-1">{stat.label}</p>
                      <p className={`text-2xl ${stat.color}`}>{stat.value}</p>
                    </div>
                    <stat.icon className={`w-8 h-8 ${stat.color} opacity-60`} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Weekly Progress */}
          <Card>
            <CardHeader>
              <CardTitle>Weekly Memorization Activity</CardTitle>
              <CardDescription>Ayahs memorized per day this week</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={weeklyProgress}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="ayahs" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => onNavigate("quran")}>
              <CardContent className="p-6">
                <BookOpen className="w-8 h-8 text-emerald-600 mb-3" />
                <h3 className="text-slate-900 mb-2">Continue Reading</h3>
                <p className="text-sm text-slate-600">Open the Quran viewer</p>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => onNavigate("planner")}>
              <CardContent className="p-6">
                <Calendar className="w-8 h-8 text-blue-600 mb-3" />
                <h3 className="text-slate-900 mb-2">Today's Plan</h3>
                <p className="text-sm text-slate-600">View your daily schedule</p>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => onNavigate("learning")}>
              <CardContent className="p-6">
                <Target className="w-8 h-8 text-purple-600 mb-3" />
                <h3 className="text-slate-900 mb-2">Practice Mode</h3>
                <p className="text-sm text-slate-600">Review with flashcards</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="tracker" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Surah Progress Tracker</CardTitle>
              <CardDescription>Your memorization progress by Surah</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {progressData.length > 0 ? (
                progressData.map((surah, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-900">{surah.surah}</span>
                      <Badge variant={surah.progress === 100 ? "default" : "secondary"}>
                        {surah.progress.toFixed(1)}%
                      </Badge>
                    </div>
                    <Progress value={surah.progress} className="h-2" />
                  </div>
                ))
              ) : (
                <p className="text-slate-600 text-center py-8">No progress data yet. Start memorizing to see your progress!</p>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Overall Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center space-y-4">
                  <div className="relative inline-flex">
                    <Progress value={parseFloat(overallProgress as string)} className="h-32 w-32" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-2xl text-emerald-600">{overallProgress}%</span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">of the entire Quran memorized</p>
                  <p className="text-slate-900">
                    {userProfile?.totalAyahsMemorized || 0} out of 6,236 ayahs
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Next Milestone</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-emerald-50 rounded-lg">
                  <h4 className="text-emerald-900 mb-2">Continue Your Journey</h4>
                  <p className="text-sm text-emerald-700 mb-3">Keep memorizing to reach your goals</p>
                  <Progress value={parseFloat(overallProgress as string)} className="h-2" />
                </div>
                <Button className="w-full" onClick={() => onNavigate("planner")}>
                  Update Your Plan
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Mistake Distribution</CardTitle>
                <CardDescription>Types of errors in recitation</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={mistakeTypes}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${value}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {mistakeTypes.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Retention Rate</CardTitle>
                <CardDescription>Memory strength over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={[
                    { week: 'Week 1', rate: 95 },
                    { week: 'Week 2', rate: 92 },
                    { week: 'Week 3', rate: 88 },
                    { week: 'Week 4', rate: 90 },
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="week" />
                    <YAxis domain={[80, 100]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="rate" stroke="#10b981" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

