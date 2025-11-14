import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { TrendingDown, AlertCircle, Calendar, Loader2 } from "lucide-react";
import { useAuth } from "../../src/contexts/AuthContext";
import { mistakeService, recitationService, Mistake, RecitationSession } from "../../src/services/firebaseService";
import { toast } from "sonner";

export default function MistakeHistory() {
  const [loading, setLoading] = useState(true);
  const [mistakeTimeline, setMistakeTimeline] = useState<any[]>([]);
  const [commonMistakes, setCommonMistakes] = useState<any[]>([]);
  const [recentSessions, setRecentSessions] = useState<any[]>([]);
  const [mistakeStats, setMistakeStats] = useState<any>(null);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [currentUser]);

  const loadData = async () => {
    if (!currentUser) return;

    try {
      setLoading(true);
      
      // Get mistakes
      const mistakes = await mistakeService.getMistakes(currentUser.uid);
      const stats = await mistakeService.getMistakeStats(currentUser.uid);
      setMistakeStats(stats);

      // Get recent sessions
      const sessions = await recitationService.getRecentSessions(currentUser.uid, 10);
      setRecentSessions(sessions.map(s => ({
        date: s.timestamp?.toDate ? s.timestamp.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Unknown',
        surah: s.surah,
        ayahs: s.ayahRange,
        errors: s.errors?.length || 0,
        accuracy: s.accuracy || 0,
      })));

      // Build timeline (last 7 days)
      const timeline: any[] = [];
      const today = new Date();
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        const dayMistakes = mistakes.filter(m => {
          const mistakeDate = m.timestamp?.toDate ? m.timestamp.toDate() : new Date(m.timestamp);
          return mistakeDate.toDateString() === date.toDateString();
        });

        timeline.push({
          date: dateStr,
          tajweed: dayMistakes.filter(m => m.type === 'tajweed').length,
          pronunciation: dayMistakes.filter(m => m.type === 'pronunciation').length,
          memory: dayMistakes.filter(m => m.type === 'memory').length,
        });
      }
      setMistakeTimeline(timeline);

      // Build common mistakes list
      const mistakeGroups: Record<string, number> = {};
      mistakes.forEach(m => {
        const key = m.issue || m.word || 'Unknown';
        mistakeGroups[key] = (mistakeGroups[key] || 0) + 1;
      });

      const common = Object.entries(mistakeGroups)
        .map(([error, count]) => ({
          error,
          count,
          trend: 'down' as const, // Could be calculated based on history
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      setCommonMistakes(common);
    } catch (error: any) {
      console.error("Failed to load mistake data:", error);
      toast.error("Failed to load mistake history");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  const totalErrors = mistakeStats?.total || 0;
  const avgErrorsPerSession = recentSessions.length > 0 
    ? Math.round(recentSessions.reduce((sum, s) => sum + s.errors, 0) / recentSessions.length)
    : 0;
  const mostCommonType = mistakeStats?.byType 
    ? Object.entries(mistakeStats.byType).sort(([,a], [,b]) => (b as number) - (a as number))[0]?.[0] || 'Tajweed'
    : 'Tajweed';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-slate-900 mb-2">Mistake History & Analytics</h2>
        <p className="text-slate-600">Track and analyze your recitation errors over time</p>
      </div>

      <Tabs defaultValue="timeline" className="space-y-6">
        <TabsList>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="common">Common Mistakes</TabsTrigger>
          <TabsTrigger value="sessions">Recent Sessions</TabsTrigger>
        </TabsList>

        <TabsContent value="timeline" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Mistake Frequency Over Time</CardTitle>
              <CardDescription>Daily breakdown of error types (Last 7 days)</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={mistakeTimeline}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="tajweed"
                    stroke="#10b981"
                    strokeWidth={2}
                    name="Tajweed Errors"
                  />
                  <Line
                    type="monotone"
                    dataKey="pronunciation"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    name="Pronunciation Errors"
                  />
                  <Line
                    type="monotone"
                    dataKey="memory"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    name="Memory Errors"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Total Errors (7 days)</p>
                    <p className="text-2xl text-slate-900">{totalErrors}</p>
                  </div>
                  <TrendingDown className="w-8 h-8 text-green-600" />
                </div>
                <p className="text-sm text-green-600 mt-2">Track your improvement</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Avg. Errors per Session</p>
                    <p className="text-2xl text-slate-900">{avgErrorsPerSession}</p>
                  </div>
                  <AlertCircle className="w-8 h-8 text-blue-600" />
                </div>
                <p className="text-sm text-blue-600 mt-2">Based on recent sessions</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Most Common Type</p>
                    <p className="text-2xl text-slate-900">{mostCommonType}</p>
                  </div>
                  <Calendar className="w-8 h-8 text-purple-600" />
                </div>
                <p className="text-sm text-purple-600 mt-2">
                  {mistakeStats?.byType?.[mostCommonType.toLowerCase()] || 0} occurrences
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="common" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Most Common Mistakes</CardTitle>
              <CardDescription>Frequent error patterns to focus on</CardDescription>
            </CardHeader>
            <CardContent>
              {commonMistakes.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={commonMistakes}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="error" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#10b981" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-12 text-slate-600">
                  No mistakes recorded yet. Keep practicing!
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Error Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {commonMistakes.length > 0 ? (
                commonMistakes.map((mistake, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">{index + 1}</Badge>
                      <div>
                        <p className="text-slate-900">{mistake.error}</p>
                        <p className="text-sm text-slate-600">{mistake.count} occurrences</p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        mistake.trend === "down"
                          ? "default"
                          : mistake.trend === "up"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {mistake.trend === "down" ? "↓ Improving" : mistake.trend === "up" ? "↑ Needs Focus" : "→ Stable"}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-600">
                  No common mistakes identified yet
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sessions" className="space-y-4">
          {recentSessions.length > 0 ? (
            recentSessions.map((session, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-600" />
                        <p className="text-sm text-slate-600">{session.date}</p>
                      </div>
                      <h4 className="text-slate-900">
                        {session.surah} • {session.ayahs}
                      </h4>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-orange-600" />
                          <span className="text-sm">
                            {session.errors} error{session.errors !== 1 ? "s" : ""}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={session.accuracy >= 90 ? "default" : "secondary"}>
                            {session.accuracy}% accuracy
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600">No recitation sessions recorded yet</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
