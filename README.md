# Desktop Study Widgets

A Windows desktop study application with eight movable widget windows, daily tasks, timers, notes, resources, projects and progress. The included starting curriculum is AI Engineering: 90 days with five daily sessions totaling three hours.

## Easy setup

1. On GitHub choose **Code → Download ZIP** and extract it into a new folder.
2. Double-click **Setup-Windows.bat**. Internet is needed for the first setup. If Node.js is missing, setup uses Windows Package Manager to install Node LTS; approve Windows prompts when requested. If winget is unavailable, install Node.js LTS from https://nodejs.org and run setup again.
3. Setup downloads the app dependencies, builds the desktop app and opens the widgets. Keep this folder. Run the same setup file to launch it again (it rebuilds).
4. Open the Settings gear to choose your start date, arrange/show windows and export a backup. Study data is local; it is not synced through GitHub.

Rainmeter is **not required**: this app creates its own desktop windows using Electron. Windows 11 is the intended platform. Other operating systems and hardware configurations have not been validated.

## Ask GitHub Copilot to personalize it

Open the extracted folder in VS Code with GitHub Copilot, use Agent mode, and paste:

> Read .github/copilot-instructions.md. Customize this project for my domain. First ask me for my domain, goal, current knowledge, interests, study minutes per day, start date and desired duration. Create a specific curriculum with daily exercises, free resources, projects and assessments. Install required dependencies for my computer, build and open the widgets. Use a separate app identity and profile so my existing desktop setup is unaffected. Explain any installation approvals I need to complete.

Copilot is a separate product and requires your own access. This repository does not install or provide a Copilot subscription. Personalization currently happens through a coding agent changing source files; there is no automatic in-app domain picker. The included AI Engineering content contains generic exercise prompts in places and needs review when personalizing. Do not assume that changing topic names alone creates a complete course.

## Daily use

The baseline sessions are Theory 45 min, Coding 60 min, Exercises 35 min, Project 25 min and Revision 15 min. Open Today, read the lesson, do the exercises and record completion. Opening a lesson does not complete it. Sequential days unlock after required completion; review days also require assessment. Settings includes backup export/import. Back up before changing a curriculum.

## Developer commands

Requires Node.js 22 or newer and npm. Run `npm ci`, `npm run build`, then `npm start`. `npm run check` runs the supplied checks. `npm run installer` builds a Windows installer locally; no installer binary is included in this repository. Large dependencies and build outputs are downloaded/generated locally.

Source directories: `src` contains widgets and course content; `shared` contains schedule and state models; `desktop` contains desktop windows and local storage; `mobile` contains the optional companion; `tests` contains checks. Personal progress, credentials, installed dependencies and machine-specific shortcuts are intentionally excluded.

## Current limitations

The baseline assumes 90 days throughout its progress logic. Other durations require code changes and verification. Progress is stored as local JSON with backup recovery, not SQLite. The built-in assistant is separate from GitHub Copilot and does not install software or rewrite study plans. Free resources can change availability. A clean-PC installation still needs verification by the recipient; setup errors remain visible for troubleshooting.
