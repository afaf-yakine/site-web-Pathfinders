# InternHub — React App

A full-featured internship management platform with role-based dashboards.

## Roles
- **Admin** — manage users, internships, assignments
- **Supervisor** — manage internships, tasks, attendance, chat
- **Intern** — view tasks, chat with supervisor

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Firebase
Open `src/firebase/config.js` and replace the placeholder values with your actual Firebase project config:

```js
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

You can find this in Firebase Console → Project Settings → Your Apps.

### 3. Firestore Collections Required
Make sure your Firebase project has these Firestore collections:
- `users` — must have `role` field: `admin` | `supervisor` | `intern`
- `internships`
- `internship_assignments`
- `tasks`
- `task_assignments`
- `task_chats` (with subcollection `messages`)
- `attendance_sessions`

### 4. Create first admin user
In Firebase Console → Authentication, create a user manually.
Then in Firestore → `users` collection, create a document with that user's UID:
```json
{
  "uid": "<firebase_auth_uid>",
  "email": "admin@example.com",
  "displayName": "Admin User",
  "role": "admin"
}
```

### 5. Run the app
```bash
npm start
```

## Firestore Security Rules (recommended)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    match /{collection}/{docId} {
      allow read, write: if request.auth != null;
    }
  }
}
```
