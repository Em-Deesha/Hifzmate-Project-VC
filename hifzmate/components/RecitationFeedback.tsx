import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Mic, Square, PlayCircle, AlertCircle, CheckCircle, XCircle, Upload, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "./ui/alert";
import { toast } from "sonner";
import { quranService } from "../../src/services/quranService";
import { useAuth } from "../../src/contexts/AuthContext";
import { recitationService, mistakeService } from "../../src/services/firebaseService";

const API_BASE_URL = import.meta.env.VITE_RECITATION_API_URL || 'http://localhost:5000';

export default function RecitationFeedback() {
  const { currentUser } = useAuth();
  const [isRecording, setIsRecording] = useState(false);
  const [hasRecording, setHasRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [feedback, setFeedback] = useState<any>(null);
  const [selectedSurah, setSelectedSurah] = useState(1);
  const [selectedAyah, setSelectedAyah] = useState(1);
  const [surahs, setSurahs] = useState<any[]>([]);
  const [correctText, setCorrectText] = useState('');
  const [transcription, setTranscription] = useState('');
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Load surahs on mount
  useEffect(() => {
    const loadSurahs = async () => {
      try {
        const surahsList = await quranService.getSurahs();
        setSurahs(surahsList);
      } catch (error) {
        console.error("Failed to load surahs:", error);
      }
    };
    loadSurahs();
  }, []);

  // Fetch correct text when surah/ayah changes
  useEffect(() => {
    const fetchCorrectText = async () => {
      try {
        setCorrectText(''); // Clear previous text while loading
        const surahData = await quranService.getSurah(selectedSurah);
        const ayah = surahData.ayahs.find((a: any) => a.numberInSurah === selectedAyah);
        if (ayah) {
          setCorrectText(ayah.text);
        } else {
          toast.error(`Ayah ${selectedAyah} not found in surah ${selectedSurah}`);
        }
      } catch (error: any) {
        console.error("Failed to fetch correct text:", error);
        const errorMessage = error?.message || "Failed to fetch verse text";
        toast.error(errorMessage);
        setCorrectText('');
      }
    };
    if (selectedSurah && selectedAyah) {
      fetchCorrectText();
    }
  }, [selectedSurah, selectedAyah]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const url = URL.createObjectURL(audioBlob);
        setRecordingUrl(url);
        setHasRecording(true);
        toast.success("Recording saved!");
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      toast.info("Recording started. Recite the selected ayah.");
    } catch (error) {
      console.error("Error starting recording:", error);
      toast.error("Failed to access microphone. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check if file is audio
      if (!file.type.startsWith('audio/')) {
        toast.error("Please upload an audio file");
        return;
      }
      setUploadedFile(file);
      setRecordingUrl(URL.createObjectURL(file));
      setHasRecording(true);
      toast.success("File uploaded!");
    }
  };

  const analyzeRecitation = async () => {
    if (!hasRecording && !uploadedFile) {
      toast.error("Please record or upload an audio file first");
      return;
    }

    if (!correctText) {
      toast.error("Please select a surah and ayah first");
      return;
    }

    setAnalyzing(true);
    
    try {
      // Get audio blob
      let audioBlob: Blob;
      if (uploadedFile) {
        audioBlob = uploadedFile;
      } else if (recordingUrl) {
        // Fetch the recorded audio
        const response = await fetch(recordingUrl);
        audioBlob = await response.blob();
      } else {
        throw new Error("No audio available");
      }

      // Validate correct text is available
      if (!correctText || correctText.trim() === '') {
        throw new Error("Please wait for the verse text to load, or select a different surah/ayah");
      }

      // Create form data
      const formData = new FormData();
      formData.append('file', audioBlob, uploadedFile?.name || 'recitation.wav');
      formData.append('surah', selectedSurah.toString());
      formData.append('ayah', selectedAyah.toString());
      formData.append('correct_text', correctText.trim());
      
      console.log('📝 Sending correct_text (length):', correctText.length, 'characters');

      // Call API
      console.log('🚀 Calling API at:', `${API_BASE_URL}/api/transcribe`);
      console.log('📦 Request details:', {
        surah: selectedSurah,
        ayah: selectedAyah,
        fileSize: audioBlob.size,
        correctTextLength: correctText.length,
        apiBaseUrl: API_BASE_URL
      });
      
      let response: Response;
      try {
        // Create AbortController for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 120000); // 2 minutes timeout
        
        response = await fetch(`${API_BASE_URL}/api/transcribe`, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
          // Don't set Content-Type - let browser set it with boundary for FormData
        });
        
        clearTimeout(timeoutId);
      } catch (fetchError: any) {
        console.error('❌ Fetch error:', fetchError);
        if (fetchError.name === 'AbortError') {
          throw new Error('Request timed out. The transcription is taking too long. Please try with a shorter audio clip or check the API server.');
        }
        if (fetchError.message?.includes('Failed to fetch') || fetchError.message?.includes('NetworkError')) {
          throw new Error('Cannot connect to API server. Make sure the API server is running on http://localhost:5000');
        }
        throw fetchError;
      }

      if (!response.ok) {
        let errorMessage = 'Analysis failed';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
          console.error('❌ API Error:', errorData);
        } catch (parseError) {
          const errorText = await response.text();
          console.error('❌ API Error (text):', errorText);
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
          if (response.status === 0 || response.status >= 500) {
            errorMessage += '. Make sure the API server is running on http://localhost:5000';
          }
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      // Transform API response to component format
      setTranscription(data.transcription);
      
      const feedbackData = {
        overall: Math.round(data.accuracy),
        accuracy: data.accuracy,
        transcription: data.transcription,
        correct_text: data.correct_text,
        feedback: data.feedback,
        operations: data.operations,
        duration: data.duration,
      };
      
      setFeedback(feedbackData);
      
      // Save session to Firebase
      if (currentUser) {
        try {
          // Extract mistakes from feedback
          const mistakes: any[] = [];
          if (data.feedback?.specific_tips) {
            data.feedback.specific_tips.forEach((tip: string) => {
              // Parse mistake type from tip
              let type: 'tajweed' | 'pronunciation' | 'memory' = 'pronunciation';
              if (tip.includes('Tajweed') || tip.includes('Ghunnah') || tip.includes('Qalqalah')) {
                type = 'tajweed';
              } else if (tip.includes('Missing') || tip.includes('Extra')) {
                type = 'memory';
              }
              
              mistakes.push({
                type,
                word: '',
                issue: tip,
                severity: 'medium' as const,
                surah: selectedSurah.toString(),
                ayahNumber: selectedAyah,
              });
            });
          }

          // Save recitation session
          await recitationService.saveSession(currentUser.uid, {
            surah: selectedSurah.toString(),
            ayahRange: `${selectedSurah}:${selectedAyah}`,
            errors: mistakes,
            accuracy: data.accuracy,
            tajweedScore: data.feedback?.mistake_types?.includes('tajweed') ? 70 : 90,
            pronunciationScore: data.accuracy,
            fluencyScore: data.accuracy,
          });

          // Log individual mistakes
          for (const mistake of mistakes) {
            await mistakeService.logMistake(currentUser.uid, mistake);
          }
        } catch (saveError: any) {
          console.error("Failed to save session:", saveError);
          // Don't show error to user, just log it
        }
      }
      
      toast.success("Analysis complete!");
      
    } catch (error: any) {
      console.error("Analysis error:", error);
      toast.error(error.message || "Failed to analyze recitation. Make sure the API server is running.");
    } finally {
      setAnalyzing(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high":
        return "destructive";
      case "medium":
        return "default";
      case "low":
        return "secondary";
      default:
        return "secondary";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-slate-900 mb-2">AI Recitation Feedback</h2>
        <p className="text-slate-600">Record your recitation and receive instant AI-powered feedback</p>
      </div>

      {/* Verse Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Verse</CardTitle>
          <CardDescription>Choose the surah and ayah you want to recite</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="surah">Surah</Label>
              <Select value={selectedSurah.toString()} onValueChange={(v) => setSelectedSurah(parseInt(v))}>
                <SelectTrigger id="surah">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {surahs.map((surah) => (
                    <SelectItem key={surah.number} value={surah.number.toString()}>
                      {surah.number}. {surah.englishName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ayah">Ayah</Label>
              <Input
                id="ayah"
                type="number"
                min={1}
                value={selectedAyah}
                onChange={(e) => setSelectedAyah(parseInt(e.target.value) || 1)}
              />
            </div>
          </div>
          {correctText && (
            <div className="p-4 bg-slate-50 rounded-lg">
              <Label className="text-sm text-slate-600 mb-2 block">Correct Text:</Label>
              <p className="text-2xl text-right" style={{ fontFamily: "'Amiri', serif", direction: 'rtl' }}>
                {correctText}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recording Section */}
      <Card>
        <CardHeader>
          <CardTitle>Record or Upload Your Recitation</CardTitle>
          <CardDescription>Record directly or upload an audio file (WAV, MP3, FLAC, M4A, OGG)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Waveform Visualization */}
          <div className="bg-slate-100 rounded-lg p-8 flex items-center justify-center min-h-[120px]">
            {isRecording ? (
              <div className="flex items-center gap-2">
                {[...Array(20)].map((_, i) => (
                  <div
                    key={i}
                    className="w-1 bg-emerald-500 rounded-full animate-pulse"
                    style={{
                      height: `${Math.random() * 60 + 20}px`,
                      animationDelay: `${i * 0.05}s`,
                    }}
                  />
                ))}
              </div>
            ) : hasRecording ? (
              <div className="flex items-center gap-2">
                {[...Array(20)].map((_, i) => (
                  <div
                    key={i}
                    className="w-1 bg-slate-400 rounded-full"
                    style={{ height: `${Math.random() * 60 + 20}px` }}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center text-slate-500">
                <Mic className="w-12 h-12 mx-auto mb-2 opacity-40" />
                <p>No recording yet</p>
              </div>
            )}
          </div>

          {/* Audio Player */}
          {recordingUrl && (
            <div className="flex items-center justify-center">
              <audio ref={audioPlayerRef} src={recordingUrl} controls className="w-full max-w-md" />
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-center gap-4 flex-wrap">
            {!isRecording && !hasRecording && (
              <>
                <Button onClick={startRecording} size="lg" className="gap-2">
                  <Mic className="w-5 h-5" />
                  Start Recording
                </Button>
                <div className="relative">
                  <Input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="audio-upload"
                  />
                  <Button
                    variant="outline"
                    size="lg"
                    className="gap-2"
                    onClick={() => document.getElementById('audio-upload')?.click()}
                  >
                    <Upload className="w-5 h-5" />
                    Upload Audio
                  </Button>
                </div>
              </>
            )}

            {isRecording && (
              <Button onClick={stopRecording} size="lg" variant="destructive" className="gap-2">
                <Square className="w-5 h-5" />
                Stop Recording
              </Button>
            )}

            {hasRecording && !isRecording && (
              <>
                {recordingUrl && (
                  <Button
                    variant="outline"
                    size="lg"
                    className="gap-2"
                    onClick={() => audioPlayerRef.current?.play()}
                  >
                    <PlayCircle className="w-5 h-5" />
                    Play Recording
                  </Button>
                )}
                <Button onClick={analyzeRecitation} size="lg" className="gap-2" disabled={analyzing || !correctText}>
                  {analyzing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    "Analyze Recitation"
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setHasRecording(false);
                    setFeedback(null);
                    setUploadedFile(null);
                    setRecordingUrl(null);
                    setTranscription('');
                    audioChunksRef.current = [];
                    if (audioPlayerRef.current) {
                      audioPlayerRef.current.src = '';
                    }
                  }}
                >
                  Record Again
                </Button>
              </>
            )}
          </div>

          {analyzing && (
            <div className="text-center space-y-2">
              <Progress value={66} className="h-2" />
              <p className="text-sm text-slate-600">Analyzing your recitation with AI... This may take a moment.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Feedback Results */}
      {feedback && (
        <div className="space-y-6">
          {/* Transcription Results */}
          {(transcription || feedback.transcription) && (
            <Card>
              <CardHeader>
                <CardTitle>Transcription Results</CardTitle>
                <CardDescription>What the AI heard from your recitation</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm text-slate-600 mb-2 block">Your Recitation (Transcribed):</Label>
                  <p className="text-2xl text-right p-4 bg-slate-50 rounded-lg" style={{ fontFamily: "'Amiri', serif", direction: 'rtl' }}>
                    {transcription || feedback.transcription}
                  </p>
                </div>
                <div>
                  <Label className="text-sm text-slate-600 mb-2 block">Correct Text:</Label>
                  <p className="text-2xl text-right p-4 bg-emerald-50 rounded-lg" style={{ fontFamily: "'Amiri', serif", direction: 'rtl' }}>
                    {feedback.correct_text || correctText}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Overall Score */}
          <Card className="bg-gradient-to-br from-emerald-50 to-teal-50">
            <CardContent className="p-6">
              <div className="text-center space-y-3">
                <h3 className="text-slate-900">Overall Accuracy</h3>
                <div className="text-5xl text-emerald-600">{feedback.accuracy?.toFixed(1) || feedback.overall}%</div>
                <p className="text-slate-600">{feedback.feedback?.overall_assessment || "Great job! Keep practicing to improve further."}</p>
              </div>
            </CardContent>
          </Card>

          {/* Specific Feedback */}
          {feedback.feedback?.specific_tips && feedback.feedback.specific_tips.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Specific Feedback</CardTitle>
                <CardDescription>Detailed tips based on your recitation</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {feedback.feedback.specific_tips.map((tip: string, index: number) => (
                  <Alert key={index}>
                    <AlertCircle className="w-5 h-5" />
                    <AlertDescription>{tip}</AlertDescription>
                  </Alert>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Improvement Areas */}
          {feedback.feedback?.improvement_areas && feedback.feedback.improvement_areas.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Improvement Suggestions</CardTitle>
                <CardDescription>Areas to focus on for better recitation</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {feedback.feedback.improvement_areas.map((area: string, index: number) => (
                  <div key={index} className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                    <p className="text-slate-900">{area}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Detailed Differences (Collapsible) */}
          {feedback.operations && feedback.operations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Detailed Differences</CardTitle>
                <CardDescription>Word-by-word comparison details</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  {feedback.operations.map((op: any, index: number) => (
                    <div key={index} className="p-3 bg-slate-50 rounded-lg">
                      <Badge variant="outline" className="mb-2">
                        {op[0]}
                      </Badge>
                      <div className="mt-2 space-y-1">
                        <p className="text-slate-600">
                          <span className="font-medium">Expected:</span> {op[1]?.join(' ') || '(none)'}
                        </p>
                        <p className="text-slate-600">
                          <span className="font-medium">Heard:</span> {op[2]?.join(' ') || '(none)'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
