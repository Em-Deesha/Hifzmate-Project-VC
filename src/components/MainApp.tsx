import { useState } from "react";
import { Home, BookOpen, Target, Calendar, GraduationCap, Mic, TrendingUp, Award, Bookmark, User, Settings, LogOut } from "lucide-react";
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarTrigger } from "../../hifzmate/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../hifzmate/components/ui/tabs";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import FunctionalDashboard from "./FunctionalDashboard";
import QuranViewer from "../../hifzmate/components/QuranViewer";
import RecitationFeedback from "../../hifzmate/components/RecitationFeedback";
import DailyPlanner from "../../hifzmate/components/DailyPlanner";
import LearningMode from "../../hifzmate/components/LearningMode";
import MistakeHistory from "../../hifzmate/components/MistakeHistory";
import RewardsAchievements from "../../hifzmate/components/RewardsAchievements";
import BookmarksList from "../../hifzmate/components/BookmarksList";
import { Button } from "../../hifzmate/components/ui/button";
import { toast } from "sonner";

export default function MainApp() {
  const [activeView, setActiveView] = useState("dashboard");
  const [quranViewerParams, setQuranViewerParams] = useState<{ surah?: number; ayah?: number } | null>(null);
  const { logout, userProfile } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error) {
      toast.error('Failed to log out');
    }
  };

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "quran", label: "Quran Viewer", icon: BookOpen },
    { id: "tracker", label: "Hifz Tracker", icon: Target },
    { id: "planner", label: "Daily Planner", icon: Calendar },
    { id: "learning", label: "Learning Mode", icon: GraduationCap },
    { id: "recitation", label: "Recitation Feedback", icon: Mic },
    { id: "mistakes", label: "Mistake History", icon: TrendingUp },
    { id: "rewards", label: "Rewards & Badges", icon: Award },
    { id: "bookmarks", label: "Bookmarks", icon: Bookmark },
  ];

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-gradient-to-br from-emerald-50 via-white to-blue-50">
        <Sidebar>
          <SidebarHeader className="p-6 border-b">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-emerald-900">HifzMate</h1>
                <p className="text-sm text-slate-600">Quran Memorization</p>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    onClick={() => setActiveView(item.id)}
                    isActive={activeView === item.id}
                    className="w-full"
                  >
                    <item.icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
            
            <div className="mt-auto p-4 border-t">
              <div className="mb-2 px-2">
                <p className="text-sm font-medium text-slate-900">{userProfile?.name || 'User'}</p>
                <p className="text-xs text-slate-600">{userProfile?.email}</p>
              </div>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </SidebarContent>
        </Sidebar>

        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">
            <SidebarTrigger className="mb-4" />
            
            {activeView === "dashboard" && <FunctionalDashboard onNavigate={setActiveView} />}
            {activeView === "quran" && <QuranViewer initialSurah={quranViewerParams?.surah} initialAyah={quranViewerParams?.ayah} />}
            {activeView === "tracker" && <FunctionalDashboard onNavigate={setActiveView} activeTab="tracker" />}
            {activeView === "planner" && <DailyPlanner />}
            {activeView === "learning" && <LearningMode />}
            {activeView === "recitation" && <RecitationFeedback />}
            {activeView === "mistakes" && <MistakeHistory />}
            {activeView === "rewards" && <RewardsAchievements />}
            {activeView === "bookmarks" && <BookmarksList onNavigateToQuran={(surah, ayah) => {
              setQuranViewerParams({ surah, ayah });
              setActiveView("quran");
            }} />}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}

