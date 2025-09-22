import './globals.css'
import { Toaster } from 'sonner'

export const metadata = {
  title: 'Avershine — Toilet Cleaner, Handwash & Home Hygiene Products | India',
  description: 'Avershine offers effective and skin-safe toilet cleaners, liquid handwashes and surface disinfectants. Free shipping over ₹499. Shop now for clean, fresh homes.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <script src="https://checkout.razorpay.com/v1/checkout.js" async></script>
      </head>
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  )
}