# SportsPro — Sports Management System

A browser-based volleyball tournament management project built with **HTML, CSS and vanilla JavaScript**, with a separate **Java command-line analytics tool**. The web app stores its data in the current browser profile and can export tournament data as JSON for Java analysis.

[▶ Watch the SportsPro project demo](https://youtu.be/tGzsHugRDc4)

## Screenshots

### Dashboard
![SportsPro dashboard](assets/screenshots/dashboard.png)

### Points table
![SportsPro points table](assets/screenshots/points-table.png)

### Insights and predictions
![SportsPro insights](assets/screenshots/insights.png)

More screenshots: [Teams](assets/screenshots/teams.png) · [Players](assets/screenshots/players.png) · [Matches](assets/screenshots/matches.png) · [Statistics](assets/screenshots/statistics.png) · [Elo progression](assets/screenshots/elo-progression.png)

## Features

- Manage teams and player rosters, including jersey number and roster-size checks.
- Schedule matches manually or generate round-robin fixtures using the circle method.
- Validate best-of-five volleyball set scores, including the 25-point sets, 15-point deciding set, and two-point lead.
- Calculate standings from match outcomes and show league points and tie-break statistics.
- Review Elo ratings, a two-team win-probability estimate, title odds from 5,000 seeded simulations, and an Elo history chart.
- Keep browser data in `localStorage`, load the built-in demo dataset, and export the current tournament as JSON.
- Run `SportsProAnalytics.java` separately on an exported JSON file to print standings, ratings, and title odds.

## Technology

HTML · CSS · JavaScript · Java 11+ · JSON · localStorage · SVG

## Run the web app

1. Download or clone this repository.
2. Keep `index.html`, `style.css`, and `script.js` together in the project root.
3. Open `index.html` in a modern browser.
4. Choose **Load Demo Data** in the sidebar to explore the sample tournament.

The browser demo button loads sample teams, players, and matches. `sample-data.json` is a separate JSON example used by the Java command-line program. Browser records stay local to that browser profile; use **Export JSON** to save them.

## Run the Java analytics

Install Java 11 or later, then from the repository root run:

```bash
javac -d out java/SportsProAnalytics.java java/ScoringTests.java
java -cp out ScoringTests
java -cp out SportsProAnalytics sample-data.json 5000
```

The test source defines 12 scoring and analytics checks. Run the test command locally before presenting or claiming a passing result. To analyze your own tournament, export JSON from the web app and provide that JSON file path to `SportsProAnalytics` instead of `sample-data.json`.

## Current scope and limitations

This is a client-side volleyball prototype. It has no server, shared database, login or user roles. JSON export is available; a JSON import screen is not implemented. The Java program reads an exported file separately and is not connected to the web app through an API. Knockout playoffs and other sports are future work.

## Deploy the web app with GitHub Pages

After pushing the project, open **Settings → Pages** in the repository. Under **Build and deployment**, choose **Deploy from a branch**, select the `main` branch and `/ (root)`, then save. GitHub Pages will publish the static app; add the resulting URL to the **Live demo** section at the top of this README. Since data is stored in `localStorage`, each visitor gets their own browser-local records.

## Project team

Team NetForge: Vikas Singh, Sidharth Murmu, Sudhanshu Rai, and Suraj Singh Aswal.

## Repository layout

```text
SportsPro/
├── index.html
├── style.css
├── script.js
├── sample-data.json
├── java/
│   ├── SportsProAnalytics.java
│   └── ScoringTests.java
├── assets/screenshots/
└── docs/
    ├── SportsPro_Updated_Project_Report.pdf
    └── SportsPro_Presentation.pptx
```
