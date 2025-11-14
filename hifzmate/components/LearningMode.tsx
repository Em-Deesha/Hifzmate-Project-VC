import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { ArrowLeft, ArrowRight, RotateCcw, CheckCircle, XCircle, Play, Pause, Repeat, Plus, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../src/contexts/AuthContext";
import { quranService, type Surah, type SurahWithAyahs, type Translation } from "../../src/services/quranService";
import { learningService, type FlashcardSet, type QuizQuestion } from "../../src/services/firebaseService";

export default function LearningMode() {
  const { currentUser } = useAuth();
  
  // Common state
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<number>(1);
  const [surahData, setSurahData] = useState<SurahWithAyahs | null>(null);
  const [translations, setTranslations] = useState<Translation[]>([]);
  const [loading, setLoading] = useState(true);

  // Flashcards state
  const [currentFlashcard, setCurrentFlashcard] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [flashcardAyahs, setFlashcardAyahs] = useState<Array<{ ayahNumber: number; arabic: string; translation: string }>>([]);
  const [selectedAyahRange, setSelectedAyahRange] = useState<{ start: number; end: number } | null>(null);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<{ [key: number]: string }>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [newQuestion, setNewQuestion] = useState({
    question: "",
    options: ["", "", "", ""],
    correct: 0,
  });

  // Audio Loop state
  const [isPlaying, setIsPlaying] = useState(false);
  const [repeatCount, setRepeatCount] = useState(3);
  const [currentAyahIndex, setCurrentAyahIndex] = useState(0);
  const [audioRange, setAudioRange] = useState<{ start: number; end: number } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentRepeat, setCurrentRepeat] = useState(0);
  
  // Refs for audio loop to avoid stale closures
  const currentAyahIndexRef = useRef(0);
  const currentRepeatRef = useRef(0);
  const isPlayingRef = useRef(false);
  const audioRangeRef = useRef<{ start: number; end: number } | null>(null);
  const repeatCountRef = useRef(3);

  // Load surahs on mount
  useEffect(() => {
    loadSurahs();
  }, []);

  // Load surah data when selected surah changes
  useEffect(() => {
    if (selectedSurah) {
      loadSurahData(selectedSurah);
    }
  }, [selectedSurah]);

  // Auto-save flashcards when surah data changes
  useEffect(() => {
    if (surahData && translations.length > 0 && currentUser && selectedAyahRange) {
      generateFlashcards();
    }
  }, [surahData, translations, selectedAyahRange]);

  // Load quiz questions for selected surah
  useEffect(() => {
    if (currentUser && selectedSurah) {
      loadQuizQuestions();
    }
  }, [currentUser, selectedSurah]);

  // Sync refs with state
  useEffect(() => {
    currentAyahIndexRef.current = currentAyahIndex;
    currentRepeatRef.current = currentRepeat;
    isPlayingRef.current = isPlaying;
    audioRangeRef.current = audioRange;
    repeatCountRef.current = repeatCount;
  }, [currentAyahIndex, currentRepeat, isPlaying, audioRange, repeatCount]);

  const loadSurahs = async () => {
    try {
      const surahsList = await quranService.getSurahs();
      setSurahs(surahsList);
      setLoading(false);
    } catch (error) {
      console.error("Error loading surahs:", error);
      toast.error("Failed to load surahs");
      setLoading(false);
    }
  };

  const loadSurahData = async (surahNumber: number) => {
    try {
      setLoading(true);
      const [surah, englishTranslation] = await Promise.all([
        quranService.getSurah(surahNumber),
        quranService.getTranslation(surahNumber, 'en'),
      ]);
      setSurahData(surah);
      setTranslations(englishTranslation);
      
      // Set default range to all ayahs
      setSelectedAyahRange({ start: 1, end: surah.numberOfAyahs });
      setAudioRange({ start: 1, end: surah.numberOfAyahs });
      
      setLoading(false);
    } catch (error) {
      console.error("Error loading surah data:", error);
      toast.error("Failed to load surah data");
      setLoading(false);
    }
  };

  const generateFlashcards = async () => {
    if (!surahData || !translations.length || !selectedAyahRange || !currentUser) return;

    const flashcards = [];
    for (let i = selectedAyahRange.start; i <= selectedAyahRange.end; i++) {
      const ayah = surahData.ayahs.find(a => a.numberInSurah === i);
      const translation = translations.find(t => t.numberInSurah === i);
      
      if (ayah && translation) {
        flashcards.push({
          ayahNumber: i,
          arabic: ayah.text,
          translation: translation.text,
        });
      }
    }

    setFlashcardAyahs(flashcards);
    setCurrentFlashcard(0);
    setShowAnswer(false);

    // Save to Firebase
    try {
      await learningService.saveFlashcardSet(currentUser.uid, {
        surah: selectedSurah,
        surahName: surahData.englishName,
        ayahs: flashcards,
      });
    } catch (error) {
      console.error("Error saving flashcard set:", error);
    }
  };

  const loadQuizQuestions = async () => {
    if (!currentUser) return;
    
    try {
      const questions = await learningService.getQuizQuestions(currentUser.uid, selectedSurah);
      setQuizQuestions(questions);
    } catch (error) {
      console.error("Error loading quiz questions:", error);
    }
  };

  const handleAddQuestion = async () => {
    if (!currentUser || !surahData) return;

    if (!newQuestion.question.trim() || newQuestion.options.some(opt => !opt.trim())) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      await learningService.saveQuizQuestion(currentUser.uid, {
        surah: selectedSurah,
        surahName: surahData.englishName,
        question: newQuestion.question,
        options: newQuestion.options,
        correct: newQuestion.correct,
      });

      toast.success("Question added successfully!");
      setNewQuestion({ question: "", options: ["", "", "", ""], correct: 0 });
      setShowAddQuestion(false);
      loadQuizQuestions();
    } catch (error) {
      console.error("Error adding question:", error);
      toast.error("Failed to add question");
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!currentUser) return;

    try {
      await learningService.deleteQuizQuestion(currentUser.uid, questionId);
      toast.success("Question deleted");
      loadQuizQuestions();
    } catch (error) {
      console.error("Error deleting question:", error);
      toast.error("Failed to delete question");
    }
  };

  const handleAnswer = (questionIndex: number, answerIndex: number) => {
    setQuizAnswers({ ...quizAnswers, [questionIndex]: answerIndex.toString() });
  };

  const submitQuiz = () => {
    setQuizSubmitted(true);
    const correctAnswers = quizQuestions.filter(
      (q, i) => parseInt(quizAnswers[i]) === q.correct
    ).length;
    toast.success(`Quiz completed! Score: ${correctAnswers}/${quizQuestions.length}`);
  };

  // Audio Loop functionality
  const playAudioLoop = async () => {
    if (!surahData || !audioRange) return;

    setIsPlaying(true);
    setCurrentAyahIndex(0);
    setCurrentRepeat(0);
    currentAyahIndexRef.current = 0;
    currentRepeatRef.current = 0;
    isPlayingRef.current = true;
    audioRangeRef.current = audioRange;
    playNextAyah();
  };

  const playNextAyah = async () => {
    if (!surahData || !audioRangeRef.current || !isPlayingRef.current) {
      setIsPlaying(false);
      return;
    }

    const range = audioRangeRef.current;
    const ayahIndex = currentAyahIndexRef.current;
    const repeat = currentRepeatRef.current;
    const currentAyah = range.start + ayahIndex;
    
    if (currentAyah > range.end) {
      // Finished all ayahs, check if we need to repeat
      if (repeat < repeatCountRef.current - 1) {
        const nextRepeat = repeat + 1;
        setCurrentRepeat(nextRepeat);
        setCurrentAyahIndex(0);
        currentRepeatRef.current = nextRepeat;
        currentAyahIndexRef.current = 0;
        // Small delay before next repeat
        setTimeout(() => {
          if (isPlayingRef.current) {
            playNextAyah();
          }
        }, 500);
      } else {
        setIsPlaying(false);
        isPlayingRef.current = false;
        toast.success("Audio loop completed");
      }
      return;
    }

    try {
      const audioUrl = quranService.getAudioUrlSync(selectedSurah, currentAyah);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        if (!isPlayingRef.current) return;
        const nextIndex = currentAyahIndexRef.current + 1;
        setCurrentAyahIndex(nextIndex);
        currentAyahIndexRef.current = nextIndex;
        playNextAyah();
      };

      audio.onerror = () => {
        console.error("Audio playback error");
        toast.error("Failed to play audio");
        setIsPlaying(false);
        isPlayingRef.current = false;
      };

      await audio.play();
    } catch (error) {
      console.error("Error playing audio:", error);
      toast.error("Failed to play audio");
      setIsPlaying(false);
      isPlayingRef.current = false;
    }
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
    isPlayingRef.current = false;
  };

  if (loading && !surahData) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-slate-900 mb-2">Interactive Learning Mode</h2>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-slate-900 mb-2">Interactive Learning Mode</h2>
        <p className="text-slate-600">Practice with flashcards, quizzes, and audio repetition for any surah</p>
      </div>

      {/* Surah Selection */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <Label htmlFor="surah-select" className="text-sm font-medium">Select Surah:</Label>
            <Select
              value={selectedSurah.toString()}
              onValueChange={(value) => setSelectedSurah(parseInt(value))}
            >
              <SelectTrigger className="w-[300px]">
                <SelectValue placeholder="Choose a surah" />
              </SelectTrigger>
              <SelectContent>
                {surahs.map((surah) => (
                  <SelectItem key={surah.number} value={surah.number.toString()}>
                    {surah.number}. {surah.englishName} ({surah.name}) - {surah.numberOfAyahs} Ayahs
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {surahData && (
              <Badge variant="secondary">
                {surahData.englishName} • {surahData.numberOfAyahs} Ayahs
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="flashcards" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="flashcards">Flashcards</TabsTrigger>
          <TabsTrigger value="quiz">Quiz</TabsTrigger>
          <TabsTrigger value="audio">Audio Loop</TabsTrigger>
        </TabsList>

        {/* Flashcards */}
        <TabsContent value="flashcards" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Ayah Flashcards</CardTitle>
                {flashcardAyahs.length > 0 && (
                  <Badge>
                    {currentFlashcard + 1} / {flashcardAyahs.length}
                  </Badge>
                )}
              </div>
              {flashcardAyahs.length > 0 && (
                <Progress value={((currentFlashcard + 1) / flashcardAyahs.length) * 100} className="h-2" />
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {surahData && (
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Label className="text-sm">Ayah Range:</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="1"
                        max={surahData.numberOfAyahs}
                        value={selectedAyahRange?.start || 1}
                        onChange={(e) => setSelectedAyahRange({
                          start: parseInt(e.target.value) || 1,
                          end: selectedAyahRange?.end || surahData.numberOfAyahs
                        })}
                        className="w-20"
                      />
                      <span>to</span>
                      <Input
                        type="number"
                        min="1"
                        max={surahData.numberOfAyahs}
                        value={selectedAyahRange?.end || surahData.numberOfAyahs}
                        onChange={(e) => setSelectedAyahRange({
                          start: selectedAyahRange?.start || 1,
                          end: parseInt(e.target.value) || surahData.numberOfAyahs
                        })}
                        className="w-20"
                      />
                      <Button onClick={generateFlashcards} size="sm">
                        Generate Flashcards
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {flashcardAyahs.length === 0 ? (
                <div className="min-h-[300px] bg-gradient-to-br from-emerald-50 to-teal-50 rounded-lg p-8 flex items-center justify-center">
                  <p className="text-slate-600">Select an ayah range and generate flashcards</p>
                </div>
              ) : (
                <>
                  <div
                    className="min-h-[300px] bg-gradient-to-br from-emerald-50 to-teal-50 rounded-lg p-8 flex items-center justify-center cursor-pointer transition-all hover:shadow-lg"
                    onClick={() => setShowAnswer(!showAnswer)}
                  >
                    <div className="text-center space-y-4">
                      {!showAnswer ? (
                        <>
                          <p
                            className="text-3xl leading-loose"
                            style={{ fontFamily: "'Amiri', 'Traditional Arabic', serif" }}
                          >
                            {flashcardAyahs[currentFlashcard].arabic}
                          </p>
                          <p className="text-sm text-slate-600">Click to reveal translation</p>
                        </>
                      ) : (
                        <>
                          <p
                            className="text-2xl leading-loose mb-4"
                            style={{ fontFamily: "'Amiri', 'Traditional Arabic', serif" }}
                          >
                            {flashcardAyahs[currentFlashcard].arabic}
                          </p>
                          <div className="border-t pt-4">
                            <p className="text-xl text-slate-900">
                              {flashcardAyahs[currentFlashcard].translation}
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <Button
                      variant="outline"
                      onClick={() => {
                        if (currentFlashcard > 0) {
                          setCurrentFlashcard(currentFlashcard - 1);
                          setShowAnswer(false);
                        }
                      }}
                      disabled={currentFlashcard === 0}
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Previous
                    </Button>

                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowAnswer(!showAnswer);
                      }}
                    >
                      <RotateCcw className="w-4 h-4 mr-2" />
                      Flip Card
                    </Button>

                    <Button
                      variant="outline"
                      onClick={() => {
                        if (currentFlashcard < flashcardAyahs.length - 1) {
                          setCurrentFlashcard(currentFlashcard + 1);
                          setShowAnswer(false);
                        }
                      }}
                      disabled={currentFlashcard === flashcardAyahs.length - 1}
                    >
                      Next
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Quiz */}
        <TabsContent value="quiz" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Knowledge Quiz</CardTitle>
                  <p className="text-sm text-slate-600 mt-1">
                    Test your understanding of {surahData?.englishName || "selected surah"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddQuestion(!showAddQuestion)}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Question
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Add Question Form */}
              {showAddQuestion && (
                <Card className="bg-slate-50">
                  <CardContent className="pt-6 space-y-4">
                    <div>
                      <Label>Question</Label>
                      <Textarea
                        value={newQuestion.question}
                        onChange={(e) => setNewQuestion({ ...newQuestion, question: e.target.value })}
                        placeholder="Enter your question..."
                        rows={2}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Options (select correct answer)</Label>
                      {newQuestion.options.map((option, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="correct"
                            checked={newQuestion.correct === index}
                            onChange={() => setNewQuestion({ ...newQuestion, correct: index })}
                            className="w-4 h-4"
                          />
                          <Input
                            value={option}
                            onChange={(e) => {
                              const newOptions = [...newQuestion.options];
                              newOptions[index] = e.target.value;
                              setNewQuestion({ ...newQuestion, options: newOptions });
                            }}
                            placeholder={`Option ${index + 1}`}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleAddQuestion}>
                        <Save className="w-4 h-4 mr-2" />
                        Save Question
                      </Button>
                      <Button variant="outline" onClick={() => {
                        setShowAddQuestion(false);
                        setNewQuestion({ question: "", options: ["", "", "", ""], correct: 0 });
                      }}>
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {quizQuestions.length === 0 ? (
                <div className="text-center py-8 text-slate-600">
                  <p>No questions yet. Add your first question to get started!</p>
                </div>
              ) : (
                <>
                  {quizQuestions.map((q, qIndex) => (
                    <div key={q.id} className="space-y-3">
                      <div className="flex items-start gap-3">
                        <Badge variant="outline">{qIndex + 1}</Badge>
                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <p className="text-slate-900 flex-1">{q.question}</p>
                            {!quizSubmitted && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => q.id && handleDeleteQuestion(q.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2 ml-10">
                        {q.options.map((option, oIndex) => {
                          const isSelected = quizAnswers[qIndex] === oIndex.toString();
                          const isCorrect = oIndex === q.correct;
                          const showResult = quizSubmitted;

                          return (
                            <button
                              key={oIndex}
                              onClick={() => !quizSubmitted && handleAnswer(qIndex, oIndex)}
                              disabled={quizSubmitted}
                              className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                                showResult && isCorrect
                                  ? "border-green-500 bg-green-50"
                                  : showResult && isSelected && !isCorrect
                                  ? "border-red-500 bg-red-50"
                                  : isSelected
                                  ? "border-emerald-500 bg-emerald-50"
                                  : "border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span>{option}</span>
                                {showResult && isCorrect && (
                                  <CheckCircle className="w-5 h-5 text-green-600" />
                                )}
                                {showResult && isSelected && !isCorrect && (
                                  <XCircle className="w-5 h-5 text-red-600" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {!quizSubmitted ? (
                    <Button
                      onClick={submitQuiz}
                      className="w-full"
                      disabled={Object.keys(quizAnswers).length !== quizQuestions.length || quizQuestions.length === 0}
                    >
                      Submit Quiz
                    </Button>
                  ) : (
                    <div className="text-center space-y-3">
                      <div className="p-4 bg-emerald-50 rounded-lg">
                        <p className="text-emerald-900">
                          Score:{" "}
                          {quizQuestions.filter((q, i) => parseInt(quizAnswers[i]) === q.correct).length}
                          /{quizQuestions.length}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setQuizAnswers({});
                          setQuizSubmitted(false);
                        }}
                      >
                        Retry Quiz
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audio Loop */}
        <TabsContent value="audio" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Audio Repetition Practice</CardTitle>
              <p className="text-sm text-slate-600">
                Listen to ayahs on repeat to improve memorization
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              {surahData && (
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Label className="text-sm">Ayah Range:</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="1"
                        max={surahData.numberOfAyahs}
                        value={audioRange?.start || 1}
                        onChange={(e) => setAudioRange({
                          start: parseInt(e.target.value) || 1,
                          end: audioRange?.end || surahData.numberOfAyahs
                        })}
                        className="w-20"
                      />
                      <span>to</span>
                      <Input
                        type="number"
                        min="1"
                        max={surahData.numberOfAyahs}
                        value={audioRange?.end || surahData.numberOfAyahs}
                        onChange={(e) => setAudioRange({
                          start: audioRange?.start || 1,
                          end: parseInt(e.target.value) || surahData.numberOfAyahs
                        })}
                        className="w-20"
                      />
                    </div>
                  </div>
                </div>
              )}

              {audioRange && surahData && (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-8">
                  <div className="text-center space-y-4">
                    {surahData.ayahs.find(a => a.numberInSurah === (audioRange.start + currentAyahIndex)) && (
                      <>
                        <p
                          className="text-3xl leading-loose"
                          style={{ fontFamily: "'Amiri', 'Traditional Arabic', serif" }}
                        >
                          {surahData.ayahs.find(a => a.numberInSurah === (audioRange.start + currentAyahIndex))?.text}
                        </p>
                        <p className="text-slate-700">
                          {translations.find(t => t.numberInSurah === (audioRange.start + currentAyahIndex))?.text}
                        </p>
                        <p className="text-sm text-slate-600">
                          Ayah {audioRange.start + currentAyahIndex} • Repeat {currentRepeat + 1}/{repeatCount}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Repetitions:</span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRepeatCount(Math.max(1, repeatCount - 1))}
                    >
                      -
                    </Button>
                    <Badge variant="secondary">{repeatCount}x</Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRepeatCount(Math.min(10, repeatCount + 1))}
                    >
                      +
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-4">
                  <Button
                    size="lg"
                    onClick={() => isPlaying ? stopAudio() : playAudioLoop()}
                    className="w-32"
                    disabled={!audioRange}
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-5 h-5 mr-2" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-5 h-5 mr-2" />
                        Play
                      </>
                    )}
                  </Button>
                </div>

                <div className="text-center">
                  <p className="text-sm text-slate-600">
                    {isPlaying ? "Playing..." : "Ready to play"} • Repeat {repeatCount} times
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
