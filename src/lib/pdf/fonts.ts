import "server-only";
import path from "node:path";
import { Font } from "@react-pdf/renderer";

let done = false;
export function registerFonts() {
  if (done) return;
  const dir = path.join(process.cwd(), "src/assets/fonts");
  Font.register({ family: "Big Shoulders", fonts: [{ src: path.join(dir, "BigShoulders-Black.ttf"), fontWeight: 900 }, { src: path.join(dir, "BigShoulders-ExtraBold.ttf"), fontWeight: 800 }] });
  Font.register({
    family: "Schibsted Grotesk",
    fonts: [
      { src: path.join(dir, "SchibstedGrotesk-Regular.ttf"), fontWeight: 400 },
      { src: path.join(dir, "SchibstedGrotesk-Medium.ttf"), fontWeight: 500 },
      { src: path.join(dir, "SchibstedGrotesk-Bold.ttf"), fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((w) => [w]);
  done = true;
}
