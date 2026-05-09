# StudyFlow AI Planner MVP

StudyFlow is a zero-dependency study planner MVP you can build, customize, and sell without paying for a backend or AI API during development.

## What it does

- Collects student inputs like exam date, available study time, session length, and subjects
- Generates a weighted day-by-day study plan
- Increases repetition for weaker or higher-priority subjects
- Includes recovery days, review blocks, and printable output
- Saves plans locally in the browser
- Supports multiple saved student profiles
- Tracks completed study sessions with progress feedback
- Adds topic-level planning with subject difficulty weighting
- Includes milestones, smart rescheduling, and a calendar view
- Supports browser reminders and a built-in focus timer
- Generates revision prompts and tutor-ready text reports
- Exports plans as JSON
- Exports plans as CSV
- Opens a prefilled email draft so the study plan can be mailed to the student

## Files

- `index.html` - app structure and product-facing copy
- `styles.css` - responsive UI styling
- `app.js` - planner logic, persistence, and rendering

## How to run

1. Open `index.html` in a browser.
2. Fill out the planner form.
3. Generate, save, print, or export the plan.

No package install is required.

## Email reminder feature

The app includes an `Email Plan` button.

- Add the student's email address and reminder time in the form.
- Generate the plan.
- Click `Email Plan` to open the default mail app with a prefilled study-plan message.

This is a browser-based free approach, so it creates the email draft for the user to send. It does not auto-send scheduled emails from a server.

## Advanced features included

- Goal presets for JEE, NEET, UPSC, semester prep, board exams, and language learning
- Topic-level study scheduling
- Difficulty-aware subject weighting
- Milestone checkpoints
- Smart rescheduling for missed tasks
- Calendar view
- Progress analytics and streak tracking
- Revision prompt generation
- Browser notification reminders
- Pomodoro-style focus timer
- Tutor report export
- Resource fields for each subject

## How to deploy

This project is now set up for static hosting and includes a GitHub Pages workflow.

1. Push the project to a GitHub repository.
2. Make sure your default branch is `main`.
3. In GitHub, open `Settings -> Pages`.
4. Set the source to `GitHub Actions`.
5. Push to `main` and GitHub will publish the site automatically.

Because the app uses relative asset paths and browser local storage, it works well on static hosts like:

- GitHub Pages
- Cloudflare Pages
- Netlify
- Vercel static hosting

## How to sell it

You can package this MVP in a few ways:

1. Sell it as a downloadable planner on Gumroad or Lemon Squeezy.
2. Deploy it free on Cloudflare Pages or GitHub Pages and sell premium access.
3. Add optional AI later using local Ollama or a bring-your-own-key model.

## Good next upgrades

- Add tutor dashboard
- Add shared cloud sync
- Add WhatsApp or real email automation with a backend
- Add local AI coaching with Ollama

## Notes

This MVP is intentionally free-first:

- No Node.js required
- No paid hosting required
- No database required
- No model billing required
