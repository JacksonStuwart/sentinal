'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  FaHome, 
  FaVideo, 
  FaExclamationTriangle, 
  FaUserFriends, 
  FaCog,
  FaShieldAlt
} from 'react-icons/fa';

const navItems = [
  { href: '/', label: 'Dashboard', icon: <FaHome /> },
  { href: '/monitor', label: 'Monitor', icon: <FaVideo /> },
  { href: '/incidents', label: 'Incidents', icon: <FaExclamationTriangle /> },
  { href: '/contacts', label: 'Contacts', icon: <FaUserFriends /> },
  { href: '/settings', label: 'Settings', icon: <FaCog /> },
];

export default function Sidebar() {
  const pathname = usePathname();
  
  return (
    <aside className="sidebar" id="sidebar-nav">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <FaShieldAlt />
        </div>
        <h1>SENTINEL</h1>
      </div>
      
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isActive = pathname === item.href || 
            (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              id={`nav-${item.label.toLowerCase()}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      
      <div className="sidebar-footer">
        <div className="sidebar-status">
          <div className="status-dot"></div>
          <span>System Active</span>
        </div>
      </div>
    </aside>
  );
}
