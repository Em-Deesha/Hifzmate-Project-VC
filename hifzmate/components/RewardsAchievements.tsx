import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { Award, Star, Trophy, Zap, Target, BookOpen, Calendar, Flame } from "lucide-react";

export default function RewardsAchievements() {
  const badges = [
    {
      id: 1,
      name: "First Steps",
      description: "Memorized your first ayah",
      icon: Star,
      earned: true,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
    },
    {
      id: 2,
      name: "Al-Fatiha Master",
      description: "Completed Surah Al-Fatiha",
      icon: Award,
      earned: true,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50",
    },
    {
      id: 3,
      name: "Week Warrior",
      description: "7-day streak maintained",
      icon: Flame,
      earned: true,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
    },
    {
      id: 4,
      name: "100 Ayahs",
      description: "Memorized 100 ayahs",
      icon: Target,
      earned: true,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      id: 5,
      name: "Perfect Recitation",
      description: "Achieved 100% accuracy in a session",
      icon: Trophy,
      earned: true,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
    {
      id: 6,
      name: "Daily Devotion",
      description: "Practiced for 30 consecutive days",
      icon: Calendar,
      earned: false,
      color: "text-slate-400",
      bgColor: "bg-slate-50",
    },
    {
      id: 7,
      name: "Juz Champion",
      description: "Completed your first Juz",
      icon: BookOpen,
      earned: false,
      color: "text-slate-400",
      bgColor: "bg-slate-50",
    },
    {
      id: 8,
      name: "Speed Learner",
      description: "Memorized 20 ayahs in one week",
      icon: Zap,
      earned: false,
      color: "text-slate-400",
      bgColor: "bg-slate-50",
    },
  ];

  const challenges = [
    {
      name: "Monthly Challenge",
      description: "Memorize 100 ayahs this month",
      progress: 65,
      reward: "Golden Trophy Badge",
      daysLeft: 12,
    },
    {
      name: "Streak Master",
      description: "Maintain a 30-day streak",
      progress: 50,
      reward: "Flame Badge",
      daysLeft: 15,
    },
    {
      name: "Surah Sprint",
      description: "Complete 3 new surahs",
      progress: 33,
      reward: "Sprint Champion Badge",
      daysLeft: 20,
    },
  ];

  const stats = [
    { label: "Total Badges", value: "12", icon: Award, color: "text-emerald-600" },
    { label: "Total Points", value: "2,450", icon: Star, color: "text-yellow-600" },
    { label: "Current Level", value: "5", icon: Zap, color: "text-purple-600" },
    { label: "Rank", value: "#47", icon: Trophy, color: "text-blue-600" },
  ];

  const recentAchievements = [
    {
      title: "100 Ayahs Milestone!",
      message: "You've memorized 100 ayahs! Keep up the amazing work! 🎉",
      date: "2 days ago",
      points: "+100",
    },
    {
      title: "Week Warrior Badge",
      message: "Congratulations on maintaining a 7-day streak!",
      date: "5 days ago",
      points: "+50",
    },
    {
      title: "Perfect Session",
      message: "You achieved 100% accuracy in your last recitation!",
      date: "1 week ago",
      points: "+75",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-slate-900 mb-2">Rewards & Achievements</h2>
        <p className="text-slate-600">Track your progress and earn badges for your dedication</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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

      {/* Level Progress */}
      <Card className="bg-gradient-to-br from-purple-50 to-indigo-50">
        <CardContent className="p-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-slate-900">Level 5 - Dedicated Learner</h3>
                <p className="text-sm text-slate-600">450 XP to Level 6</p>
              </div>
              <Badge variant="secondary" className="text-lg px-4 py-2">
                Level 5
              </Badge>
            </div>
            <Progress value={64} className="h-3" />
            <p className="text-sm text-slate-600">2,450 / 2,900 XP</p>
          </div>
        </CardContent>
      </Card>

      {/* Badges */}
      <Card>
        <CardHeader>
          <CardTitle>Your Badges</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`${badge.bgColor} rounded-lg p-6 text-center transition-all ${
                  badge.earned ? "shadow-md hover:shadow-lg cursor-pointer" : "opacity-50"
                }`}
              >
                <badge.icon className={`w-12 h-12 ${badge.color} mx-auto mb-3`} />
                <h4 className="text-slate-900 mb-1">{badge.name}</h4>
                <p className="text-sm text-slate-600">{badge.description}</p>
                {badge.earned && (
                  <Badge variant="default" className="mt-3">
                    Earned
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Active Challenges */}
      <Card>
        <CardHeader>
          <CardTitle>Active Challenges</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {challenges.map((challenge, index) => (
            <div key={index} className="border rounded-lg p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="text-slate-900 mb-1">{challenge.name}</h4>
                  <p className="text-sm text-slate-600">{challenge.description}</p>
                </div>
                <Badge variant="outline">{challenge.daysLeft} days left</Badge>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Progress</span>
                  <span className="text-slate-900">{challenge.progress}%</span>
                </div>
                <Progress value={challenge.progress} className="h-2" />
              </div>
              <div className="flex items-center gap-2 text-sm text-emerald-600">
                <Award className="w-4 h-4" />
                <span>Reward: {challenge.reward}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Recent Achievements */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Achievements</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recentAchievements.map((achievement, index) => (
            <div
              key={index}
              className="flex items-start gap-4 p-4 bg-emerald-50 rounded-lg border border-emerald-200"
            >
              <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                <Award className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-emerald-900 mb-1">{achievement.title}</h4>
                    <p className="text-sm text-emerald-700 mb-2">{achievement.message}</p>
                    <p className="text-sm text-emerald-600">{achievement.date}</p>
                  </div>
                  <Badge variant="default" className="bg-emerald-600">
                    {achievement.points}
                  </Badge>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
