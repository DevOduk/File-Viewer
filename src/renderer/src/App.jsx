import 'bootstrap-icons/font/bootstrap-icons.css'
import { HashRouter, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import Layout from './components/Layout'
import ImageViewerPage from './pages/ImageViewerPage'
import ImageEditorPage from './pages/ImageEditorPage'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      cacheTime: 1000 * 60 * 10, // 10 minutes
      refetchOnWindowFocus: false,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
    <HashRouter>
      <Routes>
        {/* Layout wraps ALL routes */}
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/main/:active" element={<HomePage />} />
          <Route path="/file/:filename" element={<ImageViewerPage />} />
          <Route path="/edit/file/:filename" element={<ImageEditorPage />} />
        </Route>
      </Routes>
    </HashRouter>
    </QueryClientProvider>
  )
}
