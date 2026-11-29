import { Route, Routes } from 'react-router-dom'
import { PortfolioProvider } from './context/PortfolioContext'
import { DynamicLegalPage } from './pages/DynamicLegalPage'
import { HomePage } from './pages/HomePage'

function App() {
  return (
    <PortfolioProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/:projectSlug/privacy" element={<DynamicLegalPage type="privacy" />} />
        <Route
          path="/:projectSlug/account-deletion"
          element={<DynamicLegalPage type="account-deletion" />}
        />
      </Routes>
    </PortfolioProvider>
  )
}

export default App
