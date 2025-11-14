# HifzMate - Quran Memorization App

A modern, fully-functional web application for Quran memorization (Hifz) built with React, TypeScript, Firebase, and Tailwind CSS.

## Features

✅ **User Authentication**
- Email/password sign up and login
- Password reset functionality
- Protected routes

✅ **Quran Reader**
- Real Arabic text from Quran API
- Multiple translations (English, Urdu)
- Audio playback with multiple reciters
- Surah navigation and search

✅ **Progress Tracking**
- Track memorization progress by surah
- Mark ayahs as memorized
- View overall progress statistics
- Weekly activity charts

✅ **Daily Planner**
- Create custom memorization schedules
- Set daily goals
- Track completed tasks

✅ **Bookmarks**
- Save favorite ayahs
- Organize by categories
- Quick access to bookmarked verses

✅ **Recitation Feedback**
- Record recitation sessions
- Track mistakes and improvements
- Analyze accuracy over time

✅ **Mistake History**
- Log and categorize mistakes (Tajweed, Pronunciation, Memory)
- View mistake trends
- Analytics and charts

✅ **Rewards & Achievements**
- Earn badges for milestones
- XP and leveling system
- Track achievements

✅ **Learning Mode**
- Flashcard practice
- Quiz mode
- Spaced repetition reminders

## Tech Stack

- **Frontend**: React 18 + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui components
- **Backend**: Firebase (Authentication + Firestore)
- **Build Tool**: Vite
- **Routing**: React Router
- **Charts**: Recharts
- **API**: Al-Quran Cloud API

## Prerequisites

- Node.js 18+ and npm
- Firebase project (free tier works)

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd Hifzmate_project
npm install
```

### 2. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project (or use existing)
3. Enable **Authentication**:
   - Go to Authentication > Sign-in method
   - Enable "Email/Password"
4. Create **Firestore Database**:
   - Go to Firestore Database > Create database
   - Start in **test mode** (for development)
   - Choose a location
5. Get your Firebase config:
   - Go to Project Settings (gear icon) > General
   - Scroll to "Your apps"
   - Click the web icon `</>`
   - Register your app
   - Copy the config values

### 3. Environment Variables

Create a `.env.local` file in the root directory:

```env
VITE_FIREBASE_API_KEY=your-api-key-here
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

### 4. Firestore Security Rules

Go to Firestore > Rules and paste:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

**Important**: For production, modify rules as needed. Test mode allows all reads/writes.

### 5. Run the Development Server

```bash
npm run dev
```

The app will open at `http://localhost:5173`

## Project Structure

```
Hifzmate_project/
├── src/
│   ├── components/
│   │   ├── auth/          # Authentication components
│   │   ├── MainApp.tsx    # Main app layout
│   │   └── ...
│   ├── contexts/
│   │   └── AuthContext.tsx
│   ├── services/
│   │   ├── firebaseService.ts
│   │   ├── quranService.ts
│   │   └── audioService.ts
│   ├── config/
│   │   └── firebase.ts
│   └── App.tsx
├── hifzmate/
│   ├── components/         # UI components
│   └── styles/
└── package.json
```

## Database Schema

### Users Collection

```
users/
  {userId}/
    name: string
    email: string
    createdAt: timestamp
    currentStreak: number
    totalAyahsMemorized: number
    level: number
    xp: number
```

### Subcollections

- `bookmarks/` - User bookmarks
- `progress/` - Surah progress tracking
- `recitationSessions/` - Recitation history
- `dailyPlans/` - Daily memorization plans
- `achievements/` - Earned badges
- `mistakes/` - Logged mistakes

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Features Roadmap

- [ ] Speech-to-text for recitation feedback
- [ ] Advanced spaced repetition algorithm
- [ ] Voice commands
- [ ] Offline mode with PWA
- [ ] Multiple language support
- [ ] Social features (leaderboards, sharing)
- [ ] Mobile app version

## Contributing

Contributions welcome! Please open an issue or submit a pull request.

## License

MIT License

## Support

For issues or questions, please open an issue on GitHub.

---

Built with ❤️ for the Muslim community

