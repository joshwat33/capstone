import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import CreateTicket from './pages/CreateTicket'
import ServiceCatalogue from './pages/ServiceCatalogue'
import FormDesigner from './pages/FormDesigner'
import TicketDetail from './pages/TicketDetail'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={<Layout title="Customer Portal Dashboard / My Tickets" />}
        >
          <Route index element={<Dashboard />} />
        </Route>

        {/* Tickets list → same Dashboard page */}
        <Route
          path="/tickets"
          element={<Layout title="Customer Portal Dashboard / My Tickets" />}
        >
          <Route index element={<Dashboard />} />
        </Route>

        {/* Ticket Detail */}
        <Route
          path="/tickets/:id"
          element={<Layout title="Customer Ticket Detail" />}
        >
          <Route index element={<TicketDetail />} />
        </Route>

        {/* Create Ticket */}
        <Route
          path="/create-ticket"
          element={<Layout title="Create Ticket" />}
        >
          <Route index element={<CreateTicket />} />
        </Route>

        {/* Service Catalogue */}
        <Route
          path="/service-catalogue"
          element={<Layout title="Service Catalogue" />}
        >
          <Route index element={<ServiceCatalogue />} />
        </Route>

        {/* Form Designer (Settings / Admin) */}
        <Route
          path="/settings"
          element={<Layout title="Dynamic Request Form Designer" />}
        >
          <Route index element={<FormDesigner />} />
        </Route>

        {/* Catch-all → Dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
