import "@fontsource-variable/manrope";
import "./globals.css";

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#4a8fe8" };

export const metadata = {
  title: "Unemployed on Earth",
  description: "See who dropped by, say why, show what you can build, play while you wait.",
};

// set the theme before first paint so night mode never flashes white
const theme = `try{var t=localStorage.getItem("theme")}catch(e){}document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body>{children}</body>
    </html>
  );
}
