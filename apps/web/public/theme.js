// Sets the saved theme before the page is drawn, so it doesn't flash. See src/storage/theme.ts.
try {
  const { theme } = JSON.parse(localStorage.getItem("namegen.theme")) ?? {};

  if (theme === "light" || theme === "dark") {
    document.documentElement.dataset.theme = theme;
  }
} catch {
  // Blocked or broken storage: follow the system.
}
