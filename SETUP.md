# Detailed Firebase Setup Guide

## Step-by-Step Firebase Configuration

### Step 1: Create Firebase Project

1. Visit [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" or "Create a project"
3. Enter project name: `HifzMate` (or your preferred name)
4. Enable/disable Google Analytics (optional for development)
5. Click "Create project"
6. Wait for project to be created

### Step 2: Enable Authentication

1. In Firebase Console, click "Authentication" in the left sidebar
2. Click "Get started"
3. Go to the "Sign-in method" tab
4. Click on "Email/Password"
5. Enable the first toggle (Email/Password)
6. Click "Save"

### Step 3: Create Firestore Database

1. Click "Firestore Database" in the left sidebar
2. Click "Create database"
3. Choose "Start in test mode" (for development)
   - ⚠️ **Important**: For production, you'll need proper security rules
4. Select a location (choose closest to your users)
5. Click "Enable"
6. Wait for database to be created

### Step 4: Get Firebase Config

1. Click the gear icon ⚙️ next to "Project Overview"
2. Click "Project settings"
3. Scroll down to "Your apps" section
4. If you don't have a web app, click the `</>` (web) icon
5. Register your app:
   - App nickname: `HifzMate Web`
   - Firebase Hosting: (optional, can skip)
6. Click "Register app"
7. Copy the config object that appears

The config will look like this:
```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

### Step 5: Update Environment Variables

1. In your project root, create `.env.local` file
2. Copy the values from Firebase config:

```env
VITE_FIREBASE_API_KEY=AIza... (from apiKey)
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

### Step 6: Set Up Firestore Security Rules

1. In Firebase Console, go to "Firestore Database"
2. Click on the "Rules" tab
3. Replace the default rules with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own data
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

4. Click "Publish"

### Step 7: Test the Setup

1. Restart your dev server: `npm run dev`
2. Try creating an account
3. Check Firebase Console > Authentication to see if user was created
4. Check Firestore Database to see if user document was created

## Troubleshooting

### "Missing Firebase environment variables" warning

- Make sure `.env.local` exists in project root
- Restart dev server after creating/updating `.env.local`
- Check that variable names start with `VITE_`

### Authentication errors

- Verify Email/Password is enabled in Firebase Console
- Check browser console for specific error messages
- Ensure you're using the correct Firebase project

### Firestore permission errors

- Verify security rules are published
- Check that user is authenticated
- Ensure userId matches the authenticated user's UID

### API errors (Quran API)

- Check internet connection
- Verify API endpoint is accessible: https://api.alquran.cloud/v1/
- Some browsers may block CORS - check console

## Production Deployment

### Before deploying:

1. **Update Security Rules** for production:
   - Review and tighten Firestore rules
   - Consider adding rate limiting
   - Add validation rules

2. **Environment Variables**:
   - Set up production environment variables
   - Don't commit `.env.local` to git

3. **Firebase Hosting** (optional):
   - Can deploy directly to Firebase Hosting
   - Or deploy to Vercel, Netlify, etc.

4. **Enable additional security**:
   - Enable App Check (optional)
   - Set up Firebase Storage rules if needed
   - Configure CORS if using external APIs

## Free Tier Limits

Firebase free tier (Spark plan) includes:
- Authentication: Unlimited
- Firestore: 
  - 50K reads/day
  - 20K writes/day
  - 20K deletes/day
  - 1 GB storage

For most personal/small projects, this is sufficient!

