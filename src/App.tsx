import { AdminForge } from './app/AdminForge'
import { ClientApp } from './app/ClientApp'
import { isAdminPath, usePathname } from './lib/router'

export default function App() {
  const pathname = usePathname()
  return isAdminPath(pathname) ? <AdminForge /> : <ClientApp />
}
