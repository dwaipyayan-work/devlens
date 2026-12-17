import { APP_NAME, APP_TAGLINE } from '../shared/lib/appInfo'

export function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2 bg-slate-950 text-slate-100">
      <h1 className="text-4xl font-semibold tracking-tight">{APP_NAME}</h1>
      <p className="text-slate-400">{APP_TAGLINE}</p>
    </main>
  )
}
