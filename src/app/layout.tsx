import './globals.css'
export const metadata = { title: 'Barbería Roma', description: 'Agendador Barbería Roma' }
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, background: '#050505' }}>{children}</body>
    </html>
  )
}
