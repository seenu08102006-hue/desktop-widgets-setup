# Security and platform status

No software can promise zero viruses, zero vulnerabilities or support for every operating system. This source has not received an independent security audit. Windows is the original platform; macOS and Linux setup paths are provided but require real-device validation. Android/iOS/ChromeOS are not supported as native desktop targets.

Download only from this repository. Review scripts before running them. Use a normal user account, keep OS protection enabled, and never disable Gatekeeper, SmartScreen, antivirus or Electron's sandbox to make installation work. Unsigned builds may trigger warnings: stop and verify the source instead of bypassing protection.

Setup uses npm ci and the committed lockfile. npm installation can execute dependency lifecycle scripts, including the Electron binary download. A lockfile gives reproducibility, not proof that dependencies are safe. Use official Node.js installers, keep dependencies updated and review `npm audit` results before distributing releases. No clean dependency audit or malware scan is claimed for this version.

Renderer sandboxing, context isolation and web security are enabled. Node integration and webviews are disabled; new renderer windows and navigation are denied. OS permission requests are denied by default. The optional local tutor uses the loopback Ollama endpoint and does not execute model-produced commands. External lesson links open in your browser and remain third-party content.

Optional phone sharing can expose study content on your network when you enable it. Enable it only on a trusted network and stop it afterward. Never put credentials or confidential material in shared notes. Backup files contain your study data and should be kept private.

Before a public binary release: build on each target OS, verify timers/progress/restore/window behavior, run dependency review and malware scans, and sign/notarize binaries where applicable. None of these can guarantee immunity from future attacks.

Report suspected issues privately to the repository owner; do not post credentials or personal data in public issues.
