import { Routes, Route } from 'react-router'
import Home from './pages/Home'

export default function App() {
  return (
    <Routes>
      {/* one page: also answers when hosted in a sub-folder or as /index.html */}
      <Route path="*" element={<Home />} />
    </Routes>
  )
}
