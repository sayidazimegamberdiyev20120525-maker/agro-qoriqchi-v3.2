# Agro-Qo'riqchi

A FastAPI + Bootstrap demo for smart irrigation planning and preliminary leaf-image screening.

## Run locally

Use Python 3.10 or newer.

```bash
# 1) Open this project folder
cd agro_qoriqchi

# 2) Create and activate a virtual environment (recommended)
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1

# macOS / Linux:
source .venv/bin/activate

# 3) Install dependencies
python -m pip install -r requirements.txt

# 4) Start the development server
uvicorn main:app --reload
```

Open **http://127.0.0.1:8000** in your browser. API documentation is available at **http://127.0.0.1:8000/docs**.

## API routes

- `GET /api/health` — basic service health check.
- `GET /api/regions` — simulated regional dashboard readings (not live sensor data).
- `POST /api/calculate-water` — daily water estimate and flood-vs-drip comparison.
- `POST /api/analyze-leaf` — preliminary colour/pixel screening of a JPEG, PNG, or WEBP image.

## Important model notes

Water estimates use editable crop, region, soil, and irrigation-efficiency coefficients in `main.py`. They are illustrative mid-season estimates, not exact field prescriptions. For real deployments, calibrate with local weather/ET₀, crop growth stage, water quality, soil tests, and field measurements.

The leaf feature is a basic image-colour heuristic, not a trained computer-vision model. It cannot reliably distinguish specific diseases or confirm salinity. Use it as a UI/API integration demo only; consult an agronomist or plant diagnostic lab before treatment decisions.

The regional dashboard intentionally labels its values as simulated demo data. Connect verified station or sensor feeds before presenting them as real-time measurements.

## Frontend enhancements

- Calculator selections and the latest successful water calculation are saved in browser `localStorage`; the saved result chart is restored on refresh.
- The field journal autosaves locally. Use **Clear saved data** to remove saved calculator state, notes, language/theme preferences, and the mini-game record.
- Language (`UZ` / `RU` / `EN`) and light/dark theme preferences persist between visits.
- Scroll reveal and hero counter animations respect the operating system's reduced-motion setting.
- **Tomchi Tutuvchi** is a browser-only canvas mini-game. Move the sensor bucket with the mouse or ← / → keys; clean drops add points, red drops cost lives, and the high score persists locally.

No new backend routes are required for these frontend features.

## Eco-game and journal troubleshooting

- Open the app through FastAPI at `http://127.0.0.1:8000/` (do not open `templates/index.html` directly as a `file://` page). The journal and game use browser JavaScript and localStorage; the rest of the app's API calls also require the FastAPI server.
- After replacing the project files, hard-refresh the page with `Ctrl + F5`. The app script URL includes a version query string to avoid reusing a stale cached `app.js`.
- The journal autosaves in the current browser profile. Game records are stored separately under the `agro-high-score` localStorage key.
- The **Clear saved data** control clears the saved calculator state, journal notes, language/theme preferences, and high score after confirmation.

## Firebase Authentication and Cloud Sync (v2 frontend)

This frontend uses the Firebase JavaScript **10.12.0 modular SDK** directly from Google's CDN. No Python package or `main.py` change is required.

1. Create a Firebase project and register a Web App.
2. In `static/app.js`, replace `const firebaseConfig = { /* PASTE YOUR CONFIG HERE */ };` with the configuration object shown by Firebase Console.
3. In Firebase Console → Authentication → Sign-in method, enable **Email/Password**. Enable **Google** too if you want the optional Google button.
4. Create a Cloud Firestore database.
5. Add the Firestore rules below, then publish them. They allow each signed-in user to read and write only their own `users/{uid}` document.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, create, update, delete: if request.auth != null
        && request.auth.uid == uid;
    }
  }
}
```

The `users/{uid}` profile stores `fullName`, `region`, `email`, `highScore`, and `lastWaterCalc`, plus server timestamps. The last water calculation also includes the four calculator inputs and a client timestamp so the latest result can be restored on another device. The game high score and calculator result sync while the user is signed in. Journal notes remain in the current browser's local storage.

For deployed hosting, add your site hostname (and `localhost` for local development) to Firebase Authentication → Settings → Authorized domains. Firebase web config values are public client identifiers; never paste a service-account private key into frontend code. Before collecting real users' names/emails, publish an appropriate privacy notice and obtain any consent required for your audience and location.

Run the app as usual:

```bash
uvicorn main:app --reload
```
