import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { update, useProgress } from '../store/progress'
import { streak } from '../store/select'

const nav = [
  ['/', 'Dashboard'], ['/learn', 'Roadmap'], ['/practice', 'Question bank'], ['/playground', 'SQL playground'],
  ['/daily', 'Daily challenge'], ['/tests', 'Mock tests'], ['/companies', 'Company prep'],
]

export default function Layout({ children }: { children: ReactNode }) {
  const progress = useProgress()
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const endsAt = progress.active?.endsAt
  // When a test's time runs out elsewhere in the app, go to it so it is submitted.
  useEffect(() => {
    if (!endsAt || pathname === '/tests') return
    const timer = setTimeout(() => navigate('/tests'), Math.max(0, endsAt - Date.now()))
    return () => clearTimeout(timer)
  }, [endsAt, pathname, navigate])
  const theme = progress.theme ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => { if (!progress.theme) update((p) => ({ ...p, theme })) }, [progress.theme, theme])
  useEffect(() => { setMenu(false); window.scrollTo(0, 0) }, [pathname])

  return (
    <div className="min-h-screen lg:flex">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-card px-4 py-2 lg:hidden">
        <Link to="/" className="font-semibold">SQL Mastery</Link>
        <button className="btn" onClick={() => setMenu(!menu)} aria-expanded={menu}>Menu</button>
      </header>
      <aside className={`${menu ? 'block' : 'hidden'} fixed inset-x-0 top-[49px] z-10 border-b border-line bg-card p-3 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-56 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r`}>
        <Link to="/" className="mb-4 hidden px-2 lg:block">
          <span className="block text-lg font-semibold">SQL Mastery</span>
          <span className="block text-xs text-muted">From Zero to Interview Ready</span>
        </Link>
        <nav className="space-y-1">
          {nav.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `block rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-soft text-accent' : 'hover:bg-soft'}`}>
              {label}
              {to === '/tests' && progress.active && <span className="ml-2 text-xs text-bad">in progress</span>}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 space-y-2 lg:mt-auto">
          <p className="px-2 text-sm text-muted">🔥 {streak(progress)}-day streak</p>
          <button className="btn w-full" onClick={() => update((p) => ({ ...p, theme: theme === 'dark' ? 'light' : 'dark' }))}>
            {theme === 'dark' ? 'Light theme' : 'Dark theme'}
          </button>
        </div>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 p-4 lg:p-8">{children}</main>
    </div>
  )
}
