import { useState } from "react";
import { Home, BookOpen, Target, Calendar, GraduationCap, Mic, TrendingUp, Palette, Bell, Award, Bookmark } from "lucide-react";
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarTrigger } from "./components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import Dashboard from "./components/Dashboard";
import QuranViewer from "./components/QuranViewer";
import RecitationFeedback from "./components/RecitationFeedback";
import DailyPlanner from "./components/DailyPlanner";
import LearningMode from "./components/LearningMode";
import MistakeHistory from "./components/MistakeHistory";
import RewardsAchievements from "./components/RewardsAchievements";
import BookmarksList from "./components/BookmarksList";

export default function App() {
  const [activeView, setActiveView] = useState("dashboard");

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
          </SidebarContent>
        </Sidebar>

        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">
            <SidebarTrigger className="mb-4" />
            
            {activeView === "dashboard" && <Dashboard onNavigate={setActiveView} />}
            {activeView === "quran" && <QuranViewer />}
            {activeView === "tracker" && <Dashboard onNavigate={setActiveView} activeTab="tracker" />}
            {activeView === "planner" && <DailyPlanner />}
            {activeView === "learning" && <LearningMode />}
            {activeView === "recitation" && <RecitationFeedback />}
            {activeView === "mistakes" && <MistakeHistory />}
            {activeView === "rewards" && <RewardsAchievements />}
            {activeView === "bookmarks" && <BookmarksList />}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
