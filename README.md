# Hello stranger

A random stranger chat. Press one button, get paired with another visitor under an animal name (like "Clever Duck"), then chat, play tic-tac-toe or rock paper scissors, or draw icebreaker question cards.

It is a static site (plain HTML, CSS and JavaScript) that uses **Firebase Firestore** as its live database, so it runs free on **GitHub Pages**.

```
index.html          the page
css/style.css       the night-sky design
js/app.js           matching, chat and games
js/config.js        your Firebase keys (you fill this in)
firestore.rules     database security rules (you paste these into Firebase)
.nojekyll           tells GitHub Pages to serve files as they are
```

## Set up (about 5 minutes)

### 1. Create the database
1. Go to <https://console.firebase.google.com> and click **Add project**. Any name works. You can turn off Google Analytics.
2. In the left menu open **Build > Firestore Database** and click **Create database**.
3. Pick the location closest to your visitors and choose **Start in production mode**.

### 2. Add the security rules
1. In Firestore, open the **Rules** tab.
2. Delete what is there, paste the contents of `firestore.rules`, and click **Publish**.

### 3. Get your keys
1. Click the gear icon, then **Project settings**.
2. Under **Your apps**, click the web icon `</>` and register an app (skip Firebase Hosting).
3. Copy the `firebaseConfig` values into `js/config.js`, replacing the `YOUR_...` placeholders.

### 4. Publish on GitHub Pages
1. Create a repository named `riorosetory` and upload everything from this folder so that `index.html` is at the top level.
2. Open the repository **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**.
4. After a minute the site is live at `https://YOUR-USERNAME.github.io/riorosetory/`.

### 5. Try it
Open the site in two browser tabs (or on two phones) and press **Find a stranger** in both. They pair up, and you can chat and play.

## Optional: automatic cleanup
Messages are deleted when someone leaves, and leftover documents are tagged with an `expireAt` time. To have Firestore purge them automatically, open **Firestore > Indexes > TTL** and add a policy on the field `expireAt` for each of the collection groups `lobby`, `msgs` and `game`.

## Free plan limits
Firestore's free plan allows 50,000 reads and 20,000 writes per day. That is plenty for friends and small crowds. The app keeps reads low (waiting visitors watch the waiting list, people in a room only watch their partner), but a busy public launch can reach the limit. If it does, upgrade the Firebase project to the pay-as-you-go plan and set a budget alert.

## Troubleshooting
- **Button says "Setup needed":** `js/config.js` still has the placeholder keys.
- **Button says "Couldn't load Firebase":** the page could not reach `gstatic.com`. Check the connection or an ad blocker.
- **Nothing happens or "Couldn't join":** the rules were not published. Repeat step 2.
- **You are never paired:** matching needs two people waiting at the same time. Open a second tab.

## Safety note
Anyone can use the site and there are no accounts or moderation. The rules cap message length but do not stop abuse. If you share the link widely, consider adding Firebase App Check and a report button.
