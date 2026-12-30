import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AiNotesTest from './pages/AiNotesTest'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AiNotesTest />} />
        <Route path="/ai-notes" element={<AiNotesTest />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
