<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/a800d036-49fd-4e1b-b8f9-8dc80e8e2037

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Deploy to Firebase Hosting

Prerequisites:
- Firebase project is already configured in [.firebaserc](.firebaserc)
- Firebase Hosting config points to `dist` in [firebase.json](firebase.json)

1. Login to Firebase CLI:
   `npx firebase-tools login`
2. Build and deploy hosting:
   `npm run deploy:hosting`

This will:
- run `vite build`
- deploy the `dist` folder to Firebase Hosting
