import axios from 'axios';

const BASE_URL = 'https://api.alquran.cloud/v1';

export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export interface Ayah {
  number: number;
  text: string;
  numberInSurah: number;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean;
}

export interface SurahWithAyahs {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
  ayahs: Ayah[];
}

export interface Translation {
  number: number;
  text: string;
  numberInSurah: number;
  surah?: {
    number: number;
    name: string;
    englishName: string;
    englishNameTranslation: string;
    numberOfAyahs: number;
  };
}

export interface QuranData {
  surahs: Surah[];
  surah?: SurahWithAyahs;
  translation?: Translation[];
}

class QuranService {
  private surahsCache: Surah[] | null = null;

  // Get list of all surahs
  async getSurahs(): Promise<Surah[]> {
    if (this.surahsCache) {
      return this.surahsCache;
    }

    try {
      const response = await axios.get(`${BASE_URL}/surah`);
      if (response.data && response.data.data) {
        this.surahsCache = response.data.data;
        return this.surahsCache;
      }
      throw new Error('Invalid response from Quran API');
    } catch (error: any) {
      console.error('Error fetching surahs:', error);
      throw new Error('Failed to fetch surahs');
    }
  }

  // Get specific surah by number with Arabic text
  async getSurah(surahNumber: number): Promise<SurahWithAyahs> {
    try {
      const response = await axios.get(`${BASE_URL}/surah/${surahNumber}`);
      if (response.data && response.data.data) {
        return response.data.data;
      }
      throw new Error('Invalid response from Quran API');
    } catch (error: any) {
      console.error(`Error fetching surah ${surahNumber}:`, error);
      throw new Error(`Failed to fetch surah ${surahNumber}`);
    }
  }

  // Get translation of a surah
  async getTranslation(
    surahNumber: number,
    language: 'en' | 'ur' | 'ar' = 'en'
  ): Promise<Translation[]> {
    try {
      // Map language codes to API format
      const translationMap: Record<string, string> = {
        en: 'en.asad',
        ur: 'ur.ahmedali',
        ar: 'ar.arabic',
      };

      const translation = translationMap[language] || 'en.asad';
      const response = await axios.get(
        `${BASE_URL}/surah/${surahNumber}/${translation}`
      );

      if (response.data && response.data.data) {
        return response.data.data.ayahs || [];
      }
      throw new Error('Invalid response from Quran API');
    } catch (error: any) {
      console.error(`Error fetching translation for surah ${surahNumber}:`, error);
      throw new Error(`Failed to fetch translation`);
    }
  }

  // Get specific ayah
  async getAyah(surahNumber: number, ayahNumber: number): Promise<Ayah | null> {
    try {
      const surah = await this.getSurah(surahNumber);
      return surah.ayahs.find((ayah) => ayah.numberInSurah === ayahNumber) || null;
    } catch (error: any) {
      console.error(`Error fetching ayah ${surahNumber}:${ayahNumber}:`, error);
      return null;
    }
  }

  // Get audio URL - tries multiple sources
  async getAudioUrl(
    surahNumber: number,
    ayahNumber?: number,
    reciter: string = 'abdul_basit_murattal'
  ): Promise<string> {
    // Map reciter names to Al-Quran Cloud edition codes
    const reciterMap: Record<string, string> = {
      'abdul_basit_murattal': 'ar.abdulbasitmurattal',
      'abdullah_basfar': 'ar.abdullahbasfar',
      'abdurrahmaan_alsudais': 'ar.abdurrahmaansudais',
      'saad_al_ghamdi': 'ar.saadalgamdi',
      'mishary_rashid_alafasy': 'ar.alafasy',
    };

    const editionCode = reciterMap[reciter] || 'ar.abdulbasitmurattal';

    if (ayahNumber) {
      // Try to get audio from Al-Quran Cloud API first
      try {
        const response = await axios.get(
          `${BASE_URL}/ayah/${surahNumber}:${ayahNumber}/${editionCode}`
        );
        
        if (response.data?.data?.audio) {
          return response.data.data.audio;
        }
      } catch (error) {
        console.log('API audio fetch failed, using CDN fallback');
      }

      // Fallback 1: Al-Quran Cloud CDN
      const ayahKey = `${surahNumber}:${ayahNumber}`;
      return `https://cdn.islamic.network/quran/audio/128/${editionCode}/${ayahKey}.mp3`;
    }
    
    // Full surah audio
    return `https://cdn.islamic.network/quran/audio/128/${editionCode}/${surahNumber}.mp3`;
  }

  // Synchronous version for quick access (with fallback)
  getAudioUrlSync(
    surahNumber: number,
    ayahNumber?: number,
    reciter: string = 'abdul_basit_murattal'
  ): string {
    // Map reciter names to edition codes
    const reciterMap: Record<string, string> = {
      'abdul_basit_murattal': 'ar.abdulbasitmurattal',
      'abdullah_basfar': 'ar.abdullahbasfar',
      'abdurrahmaan_alsudais': 'ar.abdurrahmaansudais',
      'saad_al_ghamdi': 'ar.saadalgamdi',
      'mishary_rashid_alafasy': 'ar.alafasy',
    };

    const editionCode = reciterMap[reciter] || 'ar.abdulbasitmurattal';

    if (ayahNumber) {
      const ayahKey = `${surahNumber}:${ayahNumber}`;
      // Primary: Al-Quran Cloud CDN
      return `https://cdn.islamic.network/quran/audio/128/${editionCode}/${ayahKey}.mp3`;
    }
    
    return `https://cdn.islamic.network/quran/audio/128/${editionCode}/${surahNumber}.mp3`;
  }

  // Get audio URL by reciter with proper format
  getAudioUrlByReciter(
    surahNumber: number,
    ayahNumber: number,
    reciter: 'abdul_basit_murattal' | 'abdullah_basfar' | 'abdurrahmaan_alsudais' | 'saad_al_ghamdi' | 'mishary_rashid_alafasy' = 'abdul_basit_murattal'
  ): string {
    return this.getAudioUrl(surahNumber, ayahNumber, reciter);
  }

  // Search surahs by name
  async searchSurahs(query: string): Promise<Surah[]> {
    const surahs = await this.getSurahs();
    const lowerQuery = query.toLowerCase();
    return surahs.filter(
      (surah) =>
        surah.name.toLowerCase().includes(lowerQuery) ||
        surah.englishName.toLowerCase().includes(lowerQuery) ||
        surah.englishNameTranslation.toLowerCase().includes(lowerQuery)
    );
  }
}

export const quranService = new QuranService();

