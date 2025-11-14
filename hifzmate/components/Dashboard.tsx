import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Progress } from "./ui/progress";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { BookOpen, Target, TrendingUp, Award, Calendar, Flame } from "lucide-react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

interface DashboardProps {
  onNavigate: (view: string) => void;
  activeTab?: string;
}

export default function Dashboard({ onNavigate, activeTab = "overview" }: DashboardProps) {
  const progressData = [
    { surah: "Al-Fatiha", progress: 100 },
    { surah: "Al-Baqarah", progress: 45 },
    { surah: "Al-Imran", progress: 30 },
    { surah: "An-Nisa", progress: 15 },
    { surah: "Al-Ma'idah", progress: 5 },
  ];

  const weeklyProgress = [
    { day: "Mon", ayahs: 12 },
    { day: "Tue", ayahs: 15 },
    { day: "Wed", ayahs: 10 },
    { day: "Thu", ayahs: 18 },
    { day: "Fri", ayahs: 14 },
    { day: "Sat", ayahs: 20 },
    { day: "Sun", ayahs: 16 },
  ];

  const mistakeTypes = [
    { name: "Tajweed", value: 35, color: "#10b981" },
    { name: "Pronunciation", value: 25, color: "#3b82f6" },
    { name: "Memory", value: 40, color: "#f59e0b" },
  ];

  const stats = [
    { label: "Total Ayahs Memorized", value: "287", icon: BookOpen, color: "text-emerald-600" },
    { label: "Current Streak", value: "15 days", icon: Flame, color: "text-orange-500" },
    { label: "Accuracy Rate", value: "87%", icon: Target, color: "text-blue-600" },
    { label: "Badges Earned", value: "12", icon: Award, color: "text-purple-600" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-slate-900 mb-2">Welcome back to your Hifz journey! 🌙</h2>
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
                <p className="text-sm text-slate-600">Resume from Al-Baqarah 2:145</p>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => onNavigate("planner")}>
              <CardContent className="p-6">
                <Calendar className="w-8 h-8 text-blue-600 mb-3" />
                <h3 className="text-slate-900 mb-2">Today's Plan</h3>
                <p className="text-sm text-slate-600">5 new ayahs scheduled</p>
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
              {progressData.map((surah, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-900">{surah.surah}</span>
                    <Badge variant={surah.progress === 100 ? "default" : "secondary"}>
                      {surah.progress}%
                    </Badge>
                  </div>
                  <Progress value={surah.progress} className="h-2" />
                </div>
              ))}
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
                    <Progress value={4.7} className="h-32 w-32" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-2xl text-emerald-600">4.7%</span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">of the entire Quran memorized</p>
                  <p className="text-slate-900">287 out of 6,236 ayahs</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Next Milestone</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-emerald-50 rounded-lg">
                  <h4 className="text-emerald-900 mb-2">Complete Al-Baqarah</h4>
                  <p className="text-sm text-emerald-700 mb-3">155 ayahs remaining</p>
                  <Progress value={45} className="h-2" />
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
                      label={({ name, value }) => `${name}: ${value}%`}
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
