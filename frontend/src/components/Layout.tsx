import { NavLink, Outlet } from 'react-router-dom'
import './Layout.css'

const navItems = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Tickets', to: '/tickets' },
  { label: 'Customers', to: '/customers' },
  { label: 'Service Catalogue', to: '/service-catalogue' },
  { label: 'Knowledge', to: '/knowledge' },
  { label: 'Reports', to: '/reports' },
  { label: 'Settings', to: '/settings' },
]

interface LayoutProps {
  title: string
}

export default function Layout({ title }: LayoutProps) {
  return (
    <div className="app-shell">
      <header className="top-bar">
        <span className="brand">SupportSphere</span>
        <span className="divider">|</span>
        <span className="page-title">{title}</span>
      </header>

      <div className="body-wrap">
        <nav className="sidebar">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive ? 'nav-item active' : 'nav-item'
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
