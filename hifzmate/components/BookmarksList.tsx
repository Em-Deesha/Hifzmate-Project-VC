import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Bookmark, Search, Trash2, ExternalLink, Calendar, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../src/contexts/AuthContext";
import { bookmarkService, Bookmark as BookmarkType } from "../../src/services/firebaseService";

interface BookmarksListProps {
  onNavigateToQuran?: (surah: number, ayah: number) => void;
}

export default function BookmarksList({ onNavigateToQuran }: BookmarksListProps = {}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [bookmarks, setBookmarks] = useState<BookmarkType[]>([]);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (currentUser) {
      loadBookmarks();
    }
  }, [currentUser]);

  const loadBookmarks = async () => {
    if (!currentUser) return;
    
    try {
      setLoading(true);
      const data = await bookmarkService.getBookmarks(currentUser.uid);
      setBookmarks(data);
    } catch (error: any) {
      console.error("Failed to load bookmarks:", error);
      toast.error("Failed to load bookmarks");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (bookmarkId: string) => {
    if (!currentUser) return;
    
    try {
      await bookmarkService.deleteBookmark(currentUser.uid, bookmarkId);
      setBookmarks(bookmarks.filter(b => b.id !== bookmarkId));
      toast.success("Bookmark removed");
    } catch (error: any) {
      console.error("Failed to delete bookmark:", error);
      toast.error("Failed to delete bookmark");
    }
  };

  const handleViewInQuran = async (surah: string, ayahNumber: number) => {
    if (!onNavigateToQuran) {
      toast.error("Navigation not available");
      return;
    }

    try {
      // Convert surah name to number
      // Try to extract number from surah name (e.g., "سُورَةُ الْفَاتِحَةِ" or "Al-Fatiha" or "1. Al-Fatiha")
      let surahNumber = 1;
      
      // Check if surah name contains a number
      const numberMatch = surah.match(/(\d+)/);
      if (numberMatch) {
        surahNumber = parseInt(numberMatch[1]);
      } else {
        // Try to find surah by name
        const surahNames: Record<string, number> = {
          'al-fatiha': 1, 'al-faatiha': 1, 'الفاتحة': 1, 'الْفَاتِحَةِ': 1,
          'al-baqarah': 2, 'al-baqara': 2, 'البقرة': 2,
          'al-imran': 3, 'آل عمران': 3,
          'an-nisa': 4, 'النساء': 4,
          'al-maidah': 5, 'المائدة': 5,
          // Add more as needed
        };
        
        const surahKey = surah.toLowerCase().replace(/[^a-z0-9]/g, '');
        for (const [key, num] of Object.entries(surahNames)) {
          if (surahKey.includes(key) || key.includes(surahKey)) {
            surahNumber = num;
            break;
          }
        }
        
        // If still not found, try to get from quranService
        if (surahNumber === 1) {
          try {
            const { quranService } = await import('../../src/services/quranService');
            const surahs = await quranService.getSurahs();
            const foundSurah = surahs.find((s: any) => {
              const sName = s.name.toLowerCase();
              const sEnglish = s.englishName.toLowerCase();
              const sEnglishTrans = (s.englishNameTranslation || '').toLowerCase();
              const searchName = surah.toLowerCase();
              
              return sName.includes(searchName) || 
                     searchName.includes(sName) ||
                     sEnglish.includes(searchName) ||
                     searchName.includes(sEnglish) ||
                     sEnglishTrans.includes(searchName) ||
                     searchName.includes(sEnglishTrans);
            });
            if (foundSurah) {
              surahNumber = foundSurah.number;
            }
          } catch (error) {
            console.error("Error finding surah:", error);
          }
        }
      }

      // Navigate to QuranViewer with surah and ayah
      onNavigateToQuran(surahNumber, ayahNumber);
      toast.success(`Opening ${surah} Ayah ${ayahNumber}`);
    } catch (error: any) {
      console.error("Error navigating to Quran:", error);
      toast.error("Failed to navigate to Quran");
    }
  };

  const filteredBookmarks = bookmarks.filter(
    (bookmark) =>
      bookmark.surah.toLowerCase().includes(searchQuery.toLowerCase()) ||
      bookmark.arabic.includes(searchQuery) ||
      bookmark.translation.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "Unknown date";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getMostRecent = () => {
    if (bookmarks.length === 0) return "No bookmarks";
    const sorted = [...bookmarks].sort((a, b) => {
      const dateA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
      const dateB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
      return dateB - dateA;
    });
    return `${sorted[0].surah} ${sorted[0].ayahNumber}`;
  };

  const getCategories = () => {
    const categories = new Set(bookmarks.map(b => b.category));
    return categories.size;
  };

  const getThisWeekCount = () => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return bookmarks.filter(b => {
      const date = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
      return date >= weekAgo;
    }).length;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-slate-900 mb-2">Bookmarked Ayahs</h2>
        <p className="text-slate-600">Quick access to your saved ayahs for review and study</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Bookmark className="w-8 h-8 text-emerald-600" />
              <div>
                <p className="text-sm text-slate-600">Total Bookmarks</p>
                <p className="text-2xl text-slate-900">{bookmarks.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div>
              <p className="text-sm text-slate-600 mb-1">Most Recent</p>
              <p className="text-slate-900">{getMostRecent()}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div>
              <p className="text-sm text-slate-600 mb-1">Categories</p>
              <p className="text-slate-900">{getCategories()} different tags</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div>
              <p className="text-sm text-slate-600 mb-1">This Week</p>
              <p className="text-slate-900">{getThisWeekCount()} new bookmarks</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="Search bookmarks by surah, ayah, or translation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Bookmarks List */}
      <div className="space-y-4">
        {filteredBookmarks.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Bookmark className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600">No bookmarks found</p>
            </CardContent>
          </Card>
        ) : (
          filteredBookmarks.map((bookmark) => (
            <Card key={bookmark.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Bookmark className="w-5 h-5 text-emerald-600 fill-emerald-600" />
                      <div>
                        <h4 className="text-slate-900">
                          {bookmark.surah} • Ayah {bookmark.ayahNumber}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          <p className="text-sm text-slate-600">{formatDate(bookmark.createdAt)}</p>
                        </div>
                      </div>
                    </div>
                    <Badge variant="secondary">{bookmark.category}</Badge>
                  </div>

                  <div className="space-y-3 pl-8">
                    <p
                      className="text-2xl leading-loose text-right"
                      style={{ fontFamily: "'Amiri', 'Traditional Arabic', serif" }}
                    >
                      {bookmark.arabic}
                    </p>
                    <p className="text-slate-700">{bookmark.translation}</p>
                  </div>

                  <div className="flex items-center gap-2 pl-8">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="gap-2"
                      onClick={() => handleViewInQuran(bookmark.surah, bookmark.ayahNumber)}
                    >
                      <ExternalLink className="w-4 h-4" />
                      View in Quran
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 text-red-600 hover:text-red-700"
                      onClick={() => handleDelete(bookmark.id!)}
                    >
                      <Trash2 className="w-4 h-4" />
                      Remove
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {filteredBookmarks.length > 0 && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <Bookmark className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="text-blue-900 mb-1">Pro Tip</h4>
                <p className="text-sm text-blue-700">
                  Use bookmarks to mark ayahs you find difficult or want to review frequently. You can
                  access them anytime from the Quran Viewer by clicking the bookmark icon.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
