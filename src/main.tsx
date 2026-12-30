import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { LessonPage, Roadmap } from './pages/Learn'
import Practice from './pages/Practice'
import QuestionPage from './pages/QuestionPage'
import Playground from './pages/Playground'
import Companies from './pages/Companies'
import Daily from './pages/Daily'
import Tests from './pages/Tests'
import './index.css'

// Charts are only needed on the dashboard, so load them separately.
const Dashboard = lazy(() => import('./pages/Dashboard'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Layout>
        <Suspense fallback={<p>Loading…</p>}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/learn" element={<Roadmap />} />
            <Route path="/learn/:id" element={<LessonPage />} />
            <Route path="/practice" element={<Practice />} />
            <Route path="/question/:id" element={<QuestionPage />} />
            <Route path="/playground" element={<Playground />} />
            <Route path="/companies" element={<Companies />} />
            <Route path="/daily" element={<Daily />} />
            <Route path="/tests" element={<Tests />} />
            <Route path="*" element={<p>Page not found.</p>} />
          </Routes>
        </Suspense>
      </Layout>
    </HashRouter>
  </StrictMode>,
)
