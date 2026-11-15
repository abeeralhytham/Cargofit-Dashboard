import type { Metadata } from "next"
import localFont from "next/font/local"
import { ThemeProvider } from "next-themes"

import { Toaster } from "@/components/ui/sonner"

import "./globals.css"

const brand = localFont({
  src: [
    {
      path: "./fonts/thmanyahseriftext-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/thmanyahseriftext-Medium.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/thmanyahseriftext-Bold.otf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-brand",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Cargofit",
  description: "Cargofit admin dashboard",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${brand.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
