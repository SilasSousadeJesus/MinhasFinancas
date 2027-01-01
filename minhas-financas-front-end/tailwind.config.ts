import type { Config } from "tailwindcss"

const tokensDeCor = [
  "fundo",
  "superficie",
  "superficie-suave",
  "linha",
  "linha-forte",
  "tinta",
  "tinta-suave",
  "marca",
  "sobre-marca",
  "marca-suave",
  "profundo",
  "sobre-profundo",
  "sobre-profundo-suave",
  "sol",
  "sobre-sol",
  "entrada",
  "entrada-suave",
  "saida",
  "sobre-saida",
  "saida-suave",
  "investimento",
  "investimento-suave",
  "atencao",
  "atencao-suave",
  "foco",
  "categoria-1",
  "categoria-2",
  "categoria-3",
  "categoria-4",
  "categoria-5",
  "categoria-6",
];

const config = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
	],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        ...Object.fromEntries(
          tokensDeCor.map((nome) => [nome, `hsl(var(--${nome}) / <alpha-value>)`])
        ),
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      fontFamily: {
        sans: ["var(--font-texto)", "Segoe UI", "system-ui", "sans-serif"],
        titulo: ["var(--font-titulo)", "Trebuchet MS", "system-ui", "sans-serif"],
      },
      boxShadow: {
        flutuante: "var(--sombra-flutuante)",
      },
      borderRadius: {
        xl: "16px",
        lg: "var(--radius)",
        md: "var(--radius)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate"), require('tailwindcss-debug-screens')],
} satisfies Config

export default config