import React from 'react';
import './globals.css'

export const metadata = {
  title: 'Story Builder',
  description: 'Interactive story builder for kids',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-br from-indigo-50 to-pink-50">
        <main className="container mx-auto p-6">{children}</main>
      </body>
    </html>
  )
}
