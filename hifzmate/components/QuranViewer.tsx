import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Play, Pause, SkipBack, SkipForward, Repeat, Bookmark, Mic, Loader2, Type, ArrowUp } from "lucide-react";
import { Badge } from "./ui/badge";
import { Slider } from "./ui/slider";
import { toast } from "sonner";
import { quranService, type Surah, type SurahWithAyahs, type Translation } from "../../src/services/quranService";
import { audioService, type Reciter } from "../../src/services/audioService";
import { bookmarkService } from "../../src/services/firebaseService";
import { useAuth } from "../../src/contexts/AuthContext";

interface AyahDisplay {
  number: number;
  numberInSurah: number;
  arabic: string;
  english?: string;
  urdu?: string;
}

type QuranFont = 'amiri' | 'naskh' | 'uthman' | 'lateef';

interface QuranViewerProps {
  initialSurah?: number;
  initialAyah?: number;
}

export default function QuranViewer({ initialSurah, initialAyah }: QuranViewerProps = {}) {
  const { currentUser } = useAuth();
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<number>(initialSurah || 1);
  const [surahData, setSurahData] = useState<SurahWithAyahs | null>(null);
  const [translations, setTranslations] = useState<Translation[]>([]);
  const [ayahs, setAyahs] = useState<AyahDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [showTajweed, setShowTajweed] = useState(false);
  const [repeatMode, setRepeatMode] = useState(false);
  const [currentAyah, setCurrentAyah] = useState(1);
  const [reciter, setReciter] = useState<Reciter>("abdul_basit_murattal");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [bookmarkedAyahs, setBookmarkedAyahs] = useState<Set<number>>(new Set());
  const [quranFont, setQuranFont] = useState<QuranFont>('amiri');
  const [fontSize, setFontSize] = useState(2.5);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Refs to track current state for event handlers
  const currentAyahRef = useRef(currentAyah);
  const surahDataRef = useRef(surahData);
  const selectedSurahRef = useRef(selectedSurah);
  const reciterRef = useRef(reciter);
  const repeatModeRef = useRef(repeatMode);
  
  // Update refs when state changes
  useEffect(() => {
    currentAyahRef.current = currentAyah;
  }, [currentAyah]);
  
  useEffect(() => {
    surahDataRef.current = surahData;
  }, [surahData]);
  
  useEffect(() => {
    selectedSurahRef.current = selectedSurah;
  }, [selectedSurah]);
  
  useEffect(() => {
    reciterRef.current = reciter;
  }, [reciter]);
  
  useEffect(() => {
    repeatModeRef.current = repeatMode;
  }, [repeatMode]);

  // Load surahs list on mount
  useEffect(() => {
    loadSurahs();
  }, []);

  // Load surah data when selection changes or initial props change
  useEffect(() => {
    if (selectedSurah) {
      loadSurah(selectedSurah);
    }
  }, [selectedSurah]);

  // Handle initial surah/ayah from props
  useEffect(() => {
    if (initialSurah && initialSurah !== selectedSurah) {
      setSelectedSurah(initialSurah);
    }
  }, [initialSurah]);

  // Sync audio service with current ayah
  useEffect(() => {
    const unsubscribe = audioService.onAyahChange((ayah) => {
      setCurrentAyah(ayah);
    });
    return unsubscribe;
  }, []);


  // Load list of all surahs
  const loadSurahs = async () => {
    try {
      setLoading(true);
      const surahsList = await quranService.getSurahs();
      setSurahs(surahsList);
      // Load bookmarks if user is logged in
      if (currentUser) {
        loadBookmarks();
      }
    } catch (error: any) {
      console.error("Error loading surahs:", error);
      toast.error("Failed to load surahs. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Load specific surah data
  const loadSurah = async (surahNumber: number) => {
    try {
      setLoadingSurah(true);
      
      // Fetch Arabic text
      const surah = await quranService.getSurah(surahNumber);
      setSurahData(surah);

      // Fetch translations
      const [englishTranslation, urduTranslation] = await Promise.all([
        quranService.getTranslation(surahNumber, 'en'),
        quranService.getTranslation(surahNumber, 'ur'),
      ]);

      setTranslations(englishTranslation);

      // Combine Arabic with translations
      const combinedAyahs: AyahDisplay[] = surah.ayahs.map((ayah) => {
        const english = englishTranslation.find((t) => t.numberInSurah === ayah.numberInSurah);
        const urdu = urduTranslation.find((t) => t.numberInSurah === ayah.numberInSurah);
        
        return {
          number: ayah.number,
          numberInSurah: ayah.numberInSurah,
          arabic: ayah.text,
          english: english?.text,
          urdu: urdu?.text,
        };
      });

      setAyahs(combinedAyahs);
      
      // Set current ayah (use initialAyah if provided and matches this surah, otherwise default to 1)
      const targetAyah = (initialAyah && initialSurah === surahNumber) ? initialAyah : 1;
      setCurrentAyah(targetAyah);
      
      // Reset audio to target ayah
      audioService.setSurahAyah(surahNumber, targetAyah, reciter);
      
      // Scroll to the ayah after a short delay to allow rendering
      if (targetAyah > 1) {
        setTimeout(() => {
          const ayahElement = document.querySelector(`[data-ayah="${targetAyah}"]`);
          if (ayahElement) {
            ayahElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 500);
      }
      
    } catch (error: any) {
      console.error("Error loading surah:", error);
      toast.error(`Failed to load surah ${surahNumber}. Please try again.`);
    } finally {
      setLoadingSurah(false);
    }
  };

  // Load user bookmarks
  const loadBookmarks = async () => {
    if (!currentUser) return;
    
    try {
      const bookmarks = await bookmarkService.getBookmarks(currentUser.uid);
      const ayahNumbers = new Set(
        bookmarks
          .filter((b) => b.surah === surahData?.name || b.surah === `Surah ${selectedSurah}`)
          .map((b) => b.ayahNumber)
      );
      setBookmarkedAyahs(ayahNumbers);
    } catch (error) {
      console.error("Error loading bookmarks:", error);
    }
  };

  // Handle surah selection
  const handleSurahChange = (value: string) => {
    const surahNumber = parseInt(value);
    setSelectedSurah(surahNumber);
  };

  // Play specific ayah audio (defined early for use in useEffect)
  const handlePlayAyah = async (ayahNumber: number) => {
    if (!surahData || !audioRef.current) return;

    // If clicking the same ayah that's playing, pause it
    if (currentAyah === ayahNumber && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    // If another ayah is playing, stop it first
    if (isPlaying && currentAyah !== ayahNumber) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    // Set current ayah
    setCurrentAyah(ayahNumber);
    audioService.setSurahAyah(selectedSurah, ayahNumber, reciter);

    try {
      // Try to get audio URL from API first (async)
      let audioUrl: string;
      try {
        audioUrl = await quranService.getAudioUrl(selectedSurah, ayahNumber, reciter);
      } catch {
        // Fallback to sync version
        audioUrl = quranService.getAudioUrlSync(selectedSurah, ayahNumber, reciter);
      }
      
      // Set up audio element with error handling
      audioRef.current.src = audioUrl;
      audioRef.current.load();
      
      // Add error handler with multiple fallbacks
      const handleError = () => {
        console.error("Audio error:", audioRef.current?.error);
        
        // Map to edition codes for fallback
        const editionCode = reciter === 'abdul_basit_murattal' ? 'ar.abdulbasitmurattal' :
                          reciter === 'abdullah_basfar' ? 'ar.abdullahbasfar' :
                          reciter === 'abdurrahmaan_alsudais' ? 'ar.abdurrahmaansudais' :
                          reciter === 'saad_al_ghamdi' ? 'ar.saadalgamdi' :
                          reciter === 'mishary_rashid_alafasy' ? 'ar.alafasy' :
                          'ar.abdulbasitmurattal';
        
        // Try fallback sources
        const fallbackSources = [
          // Fallback 1: Try with direct CDN format
          `https://cdn.islamic.network/quran/audio/128/${editionCode}/${selectedSurah}:${ayahNumber}.mp3`,
          // Fallback 2: Use Abdul Basit as default (most reliable)
          quranService.getAudioUrlSync(selectedSurah, ayahNumber, 'abdul_basit_murattal'),
          // Fallback 3: Try Alafasy (also very reliable)
          quranService.getAudioUrlSync(selectedSurah, ayahNumber, 'mishary_rashid_alafasy'),
        ];
        
        let attempt = 0;
        const tryNextFallback = () => {
          if (attempt >= fallbackSources.length) {
            console.error("All audio sources failed");
            setIsPlaying(false);
            return;
          }
          
          if (audioRef.current) {
            audioRef.current.src = fallbackSources[attempt];
            audioRef.current.load();
            
            audioRef.current.play()
              .then(() => {
                if (attempt > 0) {
                  console.log("Playing from fallback source");
                }
                setIsPlaying(true);
              })
              .catch(() => {
                attempt++;
                tryNextFallback();
              });
          }
        };
        
        tryNextFallback();
      };
      
      audioRef.current.addEventListener('error', handleError, { once: true });
      
      await audioRef.current.play();
      setIsPlaying(true);
      
      // Scroll to ayah
      setTimeout(() => {
        const element = document.querySelector(`[data-ayah="${ayahNumber}"]`);
        element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
      
    } catch (error: any) {
      console.error("Error playing audio:", error);
      
      // Try sync fallback
      try {
        const fallbackUrl = quranService.getAudioUrlSync(selectedSurah, ayahNumber, 'abdul_basit_murattal');
        if (audioRef.current) {
          audioRef.current.src = fallbackUrl;
          audioRef.current.load();
          await audioRef.current.play();
          setIsPlaying(true);
        }
      } catch (altError) {
        console.error("Audio playback unavailable:", altError);
        setIsPlaying(false);
        throw altError;
      }
    }
  };

  // Next ayah handler
  const handleNextAyah = () => {
    if (!surahData || currentAyah >= surahData.numberOfAyahs) return;
    
    const nextAyah = currentAyah + 1;
    handlePlayAyah(nextAyah);
  };

  // Initialize audio element (only once, don't recreate on state changes)
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      
      audioRef.current.addEventListener('play', () => setIsPlaying(true));
      audioRef.current.addEventListener('pause', () => setIsPlaying(false));
      
      // Set up ended handler - uses refs to get current state values
      audioRef.current.addEventListener('ended', () => {
        setIsPlaying(false);
        
        // Get current values from refs (always up-to-date)
        const currentAyahValue = currentAyahRef.current;
        const currentSurahData = surahDataRef.current;
        const currentSelectedSurah = selectedSurahRef.current;
        const currentReciter = reciterRef.current;
        const currentRepeatMode = repeatModeRef.current;
        
        if (!currentSurahData || !audioRef.current) return;
        
        if (currentRepeatMode) {
          // Replay current ayah
          (async () => {
            try {
              let audioUrl: string;
              try {
                audioUrl = await quranService.getAudioUrl(currentSelectedSurah, currentAyahValue, currentReciter);
              } catch {
                audioUrl = quranService.getAudioUrlSync(currentSelectedSurah, currentAyahValue, currentReciter);
              }
              if (audioRef.current) {
                audioRef.current.src = audioUrl;
                audioRef.current.load();
                await audioRef.current.play();
                setIsPlaying(true);
              }
            } catch (error) {
              console.error("Error replaying ayah:", error);
              const fallbackUrl = quranService.getAudioUrlSync(currentSelectedSurah, currentAyahValue, 'abdul_basit_murattal');
              if (audioRef.current) {
                audioRef.current.src = fallbackUrl;
                audioRef.current.load();
                audioRef.current.play().catch(console.error);
              }
            }
          })();
        } else if (currentAyahValue < currentSurahData.numberOfAyahs) {
          // Move to next ayah and play it automatically
          const nextAyah = currentAyahValue + 1;
          
          // Update state and refs
          setCurrentAyah(nextAyah);
          currentAyahRef.current = nextAyah;
          audioService.setSurahAyah(currentSelectedSurah, nextAyah, currentReciter);
          
          // Scroll to next ayah
          setTimeout(() => {
            const element = document.querySelector(`[data-ayah="${nextAyah}"]`);
            element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 100);
          
          // Play next ayah - use the same reliable logic as handlePlayAyah
          (async () => {
            if (!audioRef.current) return;
            
            try {
              let audioUrl: string;
              try {
                audioUrl = await quranService.getAudioUrl(currentSelectedSurah, nextAyah, currentReciter);
              } catch {
                audioUrl = quranService.getAudioUrlSync(currentSelectedSurah, nextAyah, currentReciter);
              }
              
              audioRef.current.src = audioUrl;
              audioRef.current.load();
              
              // Error handler with fallbacks
              const handleError = () => {
                if (!audioRef.current) return;
                
                const fallbackSources = [
                  quranService.getAudioUrlSync(currentSelectedSurah, nextAyah, 'abdul_basit_murattal'),
                  quranService.getAudioUrlSync(currentSelectedSurah, nextAyah, 'mishary_rashid_alafasy'),
                ];
                
                let attempt = 0;
                const tryNextFallback = () => {
                  if (attempt >= fallbackSources.length || !audioRef.current) {
                    console.error("Auto-advance: All audio sources failed for ayah", nextAyah);
                    return;
                  }
                  
                  audioRef.current.src = fallbackSources[attempt];
                  audioRef.current.load();
                  audioRef.current.play()
                    .then(() => {
                      setIsPlaying(true);
                      console.log(`Auto-advance: Playing ayah ${nextAyah} from fallback ${attempt + 1}`);
                    })
                    .catch(() => {
                      attempt++;
                      tryNextFallback();
                    });
                };
                
                tryNextFallback();
              };
              
              audioRef.current.addEventListener('error', handleError, { once: true });
              
              await audioRef.current.play();
              setIsPlaying(true);
              console.log(`Auto-advance: Successfully playing ayah ${nextAyah}`);
            } catch (error: any) {
              console.error("Error auto-playing next ayah:", error);
              // Try fallback with default reciter
              const fallbackUrl = quranService.getAudioUrlSync(currentSelectedSurah, nextAyah, 'abdul_basit_murattal');
              if (audioRef.current) {
                audioRef.current.src = fallbackUrl;
                audioRef.current.load();
                audioRef.current.play()
                  .then(() => {
                    setIsPlaying(true);
                    console.log(`Auto-advance: Playing ayah ${nextAyah} from default reciter fallback`);
                  })
                  .catch((fallbackError) => {
                    console.error("Auto-advance: Fallback also failed:", fallbackError);
                  });
              }
            }
          })();
        } else {
          // Reached end of surah - full playback complete
          console.log("Full surah playback completed");
          setIsPlaying(false);
          toast.success("Full surah playback completed!");
        }
      });
    }

    return () => {
      // Don't clean up audioRef on dependency changes, only on unmount
    };
  }, []); // Empty deps - only initialize once

  // Update audio source when ayah changes
  useEffect(() => {
    if (audioRef.current && surahData) {
      const audioUrl = quranService.getAudioUrlSync(selectedSurah, currentAyah, reciter);
      audioRef.current.src = audioUrl;
      audioRef.current.load(); // Reload to update source
    }
  }, [selectedSurah, currentAyah, reciter, surahData]);


  // Play/pause full surah audio (starts from ayah 1 and plays sequentially)
  const handlePlayPause = async () => {
    if (!surahData || !audioRef.current) return;

    if (isPlaying) {
      // Pause current playback
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      // Start full surah playback from ayah 1
      const startAyah = 1;
      setCurrentAyah(startAyah);
      await handlePlayAyah(startAyah);
      
      // Scroll to top
      setTimeout(() => {
        const element = document.querySelector(`[data-ayah="${startAyah}"]`);
        element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  };

  // Previous ayah
  const handlePreviousAyah = () => {
    if (currentAyah <= 1) return;
    
    const prevAyah = currentAyah - 1;
    setCurrentAyah(prevAyah);
    audioService.setSurahAyah(selectedSurah, prevAyah, reciter);
    
    // Scroll to previous ayah
    setTimeout(() => {
      const element = document.querySelector(`[data-ayah="${prevAyah}"]`);
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    
    // Continue playing if was playing
    if (isPlaying && audioRef.current) {
      const audioUrl = quranService.getAudioUrlSync(selectedSurah, prevAyah, reciter);
      audioRef.current.src = audioUrl;
      audioRef.current.load(); // Reload with new source
      audioRef.current.play().catch((error) => {
        console.error("Error playing previous ayah:", error);
        // Try default reciter as fallback
        const fallbackUrl = quranService.getAudioUrlSync(selectedSurah, prevAyah, 'abdul_basit_murattal');
        if (audioRef.current) {
          audioRef.current.src = fallbackUrl;
          audioRef.current.load();
          audioRef.current.play().catch(() => setIsPlaying(false));
        }
      });
    }
  };

  // Bookmark ayah
  const handleBookmark = async (ayahNumber: number) => {
    if (!currentUser) {
      toast.error("Please log in to bookmark ayahs");
      return;
    }

    if (!surahData) return;

    const isBookmarked = bookmarkedAyahs.has(ayahNumber);
    const currentAyah = ayahs.find((a) => a.numberInSurah === ayahNumber);

    try {
      if (isBookmarked) {
        // Find and delete bookmark
        const bookmarks = await bookmarkService.getBookmarks(currentUser.uid);
        const bookmark = bookmarks.find(
          (b) => b.surah === surahData.name && b.ayahNumber === ayahNumber
        );
        
        if (bookmark?.id) {
          await bookmarkService.deleteBookmark(currentUser.uid, bookmark.id);
          setBookmarkedAyahs((prev) => {
            const newSet = new Set(prev);
            newSet.delete(ayahNumber);
            return newSet;
          });
          toast.success("Bookmark removed");
        }
      } else {
        // Add bookmark
        await bookmarkService.addBookmark(currentUser.uid, {
          surah: surahData.name,
          ayahNumber,
          arabic: currentAyah?.arabic || "",
          translation: currentAyah?.english || "",
          category: "favorite",
        });
        
        setBookmarkedAyahs((prev) => new Set(prev).add(ayahNumber));
        toast.success(`Ayah ${ayahNumber} bookmarked!`);
      }
    } catch (error: any) {
      console.error("Error bookmarking:", error);
      toast.error("Failed to bookmark ayah");
    }
  };

  // Handle reciter change
  const handleReciterChange = (value: string) => {
    const newReciter = value as Reciter;
    setReciter(newReciter);
    audioService.setReciter(newReciter);
    
    // Update audio source with new reciter
    if (audioRef.current && surahData) {
      const audioUrl = quranService.getAudioUrlSync(selectedSurah, currentAyah, newReciter);
      audioRef.current.src = audioUrl;
      audioRef.current.load();
      
      // Continue playing if was playing
      if (isPlaying) {
        audioRef.current.play().catch((error) => {
          console.error("Error playing with new reciter:", error);
          // Try default reciter as fallback
          const fallbackUrl = quranService.getAudioUrlSync(selectedSurah, currentAyah, 'abdul_basit_murattal');
          if (audioRef.current) {
            audioRef.current.src = fallbackUrl;
            audioRef.current.load();
            audioRef.current.play().catch(() => {
              toast.error("Audio unavailable for this reciter. Please try another.");
              setIsPlaying(false);
            });
          }
        });
      }
    }
  };

  // Handle repeat mode
  const handleRepeatToggle = () => {
    const newRepeatMode = !repeatMode;
    setRepeatMode(newRepeatMode);
    audioService.toggleRepeat();
  };

  // Get font style based on selection
  const getFontStyle = () => {
    let fontFamily = '';
    switch (quranFont) {
      case 'uthman':
        fontFamily = "'KFGQPC Uthman Taha Naskh', 'Amiri', serif";
        break;
      case 'naskh':
        fontFamily = "'Noto Naskh Arabic', 'Amiri', serif";
        break;
      case 'lateef':
        fontFamily = "'Lateef', 'Amiri', serif";
        break;
      default:
        fontFamily = "'Amiri', serif";
    }
    
    return {
      fontFamily,
      fontSize: `${fontSize}rem`,
      lineHeight: fontSize * 1.2,
      direction: 'rtl',
      textAlign: 'right' as const,
      letterSpacing: '0.02em',
    };
  };

  // Handle voice command (placeholder for future implementation)
  const handleVoiceCommand = () => {
    setIsListening(true);
    setTimeout(() => {
      setIsListening(false);
      toast.info("Voice commands coming soon!");
    }, 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-emerald-600 mx-auto mb-4" />
          <p className="text-slate-600">Loading Quran...</p>
        </div>
      </div>
    );
  }

  if (!surahData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-slate-600">Select a surah to begin reading</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Surah Selection */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-slate-900 mb-2">{surahData.name} ({surahData.englishName})</h2>
          <p className="text-slate-600">
            {surahData.englishNameTranslation} • {surahData.revelationType} • {surahData.numberOfAyahs} Ayahs
          </p>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <Badge variant="secondary">Juz {surahData.ayahs[0]?.juz || "N/A"}</Badge>
          <Select value={selectedSurah.toString()} onValueChange={handleSurahChange}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select Surah" />
            </SelectTrigger>
            <SelectContent>
              {surahs.map((surah) => (
                <SelectItem key={surah.number} value={surah.number.toString()}>
                  {surah.number}. {surah.englishName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={currentAyah.toString()} onValueChange={(value) => {
            const ayahNum = parseInt(value);
            setCurrentAyah(ayahNum);
            // Scroll to selected ayah
            setTimeout(() => {
              const element = document.querySelector(`[data-ayah="${ayahNum}"]`);
              element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 100);
          }}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Jump to Ayah" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: surahData.numberOfAyahs }, (_, i) => i + 1).map((ayahNum) => (
                <SelectItem key={ayahNum} value={ayahNum.toString()}>
                  Ayah {ayahNum}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Scroll to top"
          >
            <ArrowUp className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Audio Controls */}
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Select value={reciter} onValueChange={handleReciterChange}>
                  <SelectTrigger className="w-56">
                    <SelectValue placeholder="Select Reciter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="abdul_basit_murattal">Abdul Basit Murattal</SelectItem>
                    <SelectItem value="abdullah_basfar">Abdullah Basfar</SelectItem>
                    <SelectItem value="abdurrahmaan_alsudais">Abdur Rahman Al-Sudais</SelectItem>
                    <SelectItem value="saad_al_ghamdi">Saad Al-Ghamdi</SelectItem>
                    <SelectItem value="mishary_rashid_alafasy">Mishary Rashid Alafasy</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  variant={isListening ? "default" : "outline"}
                  size="icon"
                  onClick={handleVoiceCommand}
                >
                  <Mic className={`w-4 h-4 ${isListening ? "animate-pulse" : ""}`} />
                </Button>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    id="tajweed"
                    checked={showTajweed}
                    onCheckedChange={setShowTajweed}
                  />
                  <Label htmlFor="tajweed">Tajweed Colors</Label>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4">
              <Button variant="outline" size="icon" onClick={handlePreviousAyah} disabled={currentAyah <= 1}>
                <SkipBack className="w-4 h-4" />
              </Button>
              <Button
                size="icon"
                className="w-12 h-12"
                onClick={handlePlayPause}
                disabled={loadingSurah}
                title={isPlaying ? "Pause full surah" : "Play full surah"}
              >
                {loadingSurah ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5" />
                )}
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                onClick={handleNextAyah} 
                disabled={!surahData || currentAyah >= surahData.numberOfAyahs}
              >
                <SkipForward className="w-4 h-4" />
              </Button>
              <Button
                variant={repeatMode ? "default" : "outline"}
                size="icon"
                onClick={handleRepeatToggle}
              >
                <Repeat className="w-4 h-4" />
              </Button>
            </div>

            {/* Ayah Completion Progress */}
            {surahData && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Progress</span>
                  <span className="font-medium text-slate-900">
                    Ayah {currentAyah} of {surahData.numberOfAyahs}
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div
                    className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${(currentAyah / surahData.numberOfAyahs) * 100}%`
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{surahData.numberOfAyahs - currentAyah} ayahs remaining</span>
                  <span>{Math.round((currentAyah / surahData.numberOfAyahs) * 100)}% complete</span>
                </div>
              </div>
            )}

            {/* Font Selection */}
            <div className="border-t pt-4 flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Type className="w-4 h-4 text-slate-600" />
                <Label className="text-sm">Font:</Label>
              </div>
              <Select value={quranFont} onValueChange={(value) => setQuranFont(value as QuranFont)}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="amiri">Amiri (Traditional)</SelectItem>
                  <SelectItem value="naskh">Noto Naskh</SelectItem>
                  <SelectItem value="uthman">Uthman Taha</SelectItem>
                  <SelectItem value="lateef">Lateef (Elegant)</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                <Label className="text-sm">Size:</Label>
                <Slider
                  value={[fontSize * 10]}
                  onValueChange={(value) => setFontSize(value[0] / 10)}
                  min={15}
                  max={40}
                  step={1}
                  className="w-32"
                />
                <span className="text-sm text-slate-600 w-10">{fontSize.toFixed(1)}rem</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {loadingSurah && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      )}

      {/* Ayahs Display */}
      {!loadingSurah && (
        <div className="space-y-4">
          {ayahs.map((ayah) => (
            <Card
              key={ayah.number}
              data-ayah={ayah.numberInSurah}
              className={`transition-all ${
                currentAyah === ayah.numberInSurah ? "ring-2 ring-emerald-500 shadow-lg" : ""
              }`}
            >
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-sm font-medium">
                        {ayah.numberInSurah}
                      </Badge>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handlePlayAyah(ayah.numberInSurah)}
                        className={`h-8 w-8 ${currentAyah === ayah.numberInSurah && isPlaying ? "bg-emerald-100 text-emerald-700" : ""}`}
                        title="Play this ayah"
                      >
                        {currentAyah === ayah.numberInSurah && isPlaying ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    <Button
                      variant={bookmarkedAyahs.has(ayah.numberInSurah) ? "default" : "outline"}
                      size="icon"
                      onClick={() => handleBookmark(ayah.numberInSurah)}
                      className={`h-8 w-8 ${
                        bookmarkedAyahs.has(ayah.numberInSurah) 
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white" 
                          : "hover:bg-emerald-50 hover:text-emerald-600"
                      }`}
                      title={bookmarkedAyahs.has(ayah.numberInSurah) ? "Remove bookmark" : "Bookmark this ayah"}
                    >
                      <Bookmark 
                        className={`w-4 h-4 ${
                          bookmarkedAyahs.has(ayah.numberInSurah) 
                            ? "fill-white" 
                            : "stroke-slate-600"
                        }`} 
                      />
                    </Button>
                  </div>

                  <div className="text-right">
                    <p style={getFontStyle()}>
                      {ayah.arabic}
                    </p>
                  </div>

                  <div className="space-y-2 border-t pt-4">
                    {ayah.english && (
                      <p className="text-slate-900">{ayah.english}</p>
                    )}
                    {ayah.urdu && (
                      <p className="text-slate-700 quran-urdu">
                        {ayah.urdu}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Tajweed Guide */}
      {showTajweed && (
        <Card className="bg-emerald-50 border-emerald-200">
          <CardHeader>
            <CardTitle className="text-emerald-900">Tajweed Guide</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-red-600"></div>
                <span className="text-sm">Lafzul Jalalah (Allah)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-blue-600"></div>
                <span className="text-sm">Ghunnah (Nasal Sound)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-green-600"></div>
                <span className="text-sm">Ikhfa (Concealment)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
