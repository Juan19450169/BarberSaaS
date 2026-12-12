import type { Config } from "tailwindcss";
import { createThemes } from 'tw-colors';
import colors  from 'tailwindcss/colors';


const baseColors = [
  "gray",
  "red",
  "yellow",
  "green",
  "blue",
  "indigo",
  "purple",
  "pink"
];

const shadeMapping = {

  "50": "900",
  "100": "800",
  "200": "700",
  "300": "600",
  "400": "500",
  "500": "400",
  "600": "300",
  "700": "200",
  "800": "100",
  "900": "50"
}

const generateThemeObject = (
  colors: any, 
  mapping: any, 
  invert = false
)=>{
  const theme: any = {};

  baseColors.forEach( (color)=>{
    theme[color] = {}
    Object.entries(mapping).forEach(([key, value]: any)=>{
      const shadeKey = invert ? value: key;
      theme[color][key] = colors [color][shadeKey];
    });
  });
  return theme;
}

const lightTheme = generateThemeObject(colors,shadeMapping);
const darkThemes = generateThemeObject(colors, shadeMapping, true);

const themes ={
  light: {
    ...lightTheme,
    white: "#ffffff"
  },
  dark:{
    ...darkThemes,
    white: colors.gray["900"],
    black: colors.gray["50"]
  }
}

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
    },
  },
  plugins: [
    createThemes(themes)
  ],
}satisfies Config;
export default config;
