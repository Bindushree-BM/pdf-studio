# PDF Studio

A modern, fast, and secure purely browser-based PDF Merger and Splitter web application. 

## 🌟 Features
- **PDF Merger:** Combine multiple PDF files, reorder them easily with drag-and-drop, and download the merged file.
- **PDF Splitter:** Extract specific pages or ranges of pages (e.g., "1-3, 5") from a PDF. Export as a single merged PDF or as separate individual PDF files in a ZIP archive.
- **100% Client-Side:** No backend server involved. All processing happens in the browser, ensuring your files never leave your device.
- **Modern UI:** Built with Bootstrap 5, featuring a clean layout, glassmorphism elements, and a Dark Mode toggle.
- **Responsive:** Works seamlessly across desktop, tablet, and mobile devices.

## 🛠️ Technology Stack
- **HTML5 & CSS3**
- **Vanilla JavaScript** (No React/Angular/Vue)
- **Bootstrap 5** (CSS Framework)
- **pdf-lib** (PDF Manipulation)
- **SortableJS** (Drag-and-Drop Reordering)
- **JSZip** (Creating ZIP archives for multiple file downloads)
- **FontAwesome** (Icons)

## 🚀 How to Run Locally
Because this project relies entirely on client-side technologies, you can run it without a complex build process.
1. Clone the repository or download the files.
2. Open `index.html` directly in your browser.
3. *Optional but recommended:* Use a local server (like VS Code's "Live Server" extension) to prevent any potential local CORS restrictions from the browser.

## 🌐 Deployment (GitHub Pages)
This project is fully ready to be deployed as a static site using GitHub Pages.
1. Initialize a Git repository and commit your files:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   ```
2. Create a new repository on GitHub and push your code:
   ```bash
   git branch -M main
   git remote add origin https://github.com/yourusername/your-repo-name.git
   git push -u origin main
   ```
3. In your GitHub repository, go to **Settings** -> **Pages**.
4. Under "Build and deployment", select **Deploy from a branch**.
5. Set the branch to `main` and the folder to `/ (root)`.
6. Click **Save**. Your site will be live at `https://yourusername.github.io/your-repo-name/` within a few minutes!

## 📜 License
MIT License
