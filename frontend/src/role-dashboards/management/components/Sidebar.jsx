import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, FileText, Users, DollarSign, BarChart2,
  Award, Calendar, Briefcase, UserCheck, CreditCard, Receipt,
  TrendingUp, Package, Truck, Heart, Siren, MessageSquare,
} from 'lucide-react';

const navSections = [
  {
    title: 'Overview',
    items: [
      { icon: LayoutDashboard, label: 'Management Cockpit', to: '/' },
      { icon: FileText, label: 'Executive Summary', to: '/executive-summary' },
    ]
  },
  {
    title: 'Students & Academics',
    items: [
      { icon: Users, label: 'Student Registry & Profiles', to: '/students' },
      { icon: DollarSign, label: 'Fees & Defaulters', to: '/fees' },
      { icon: BarChart2, label: 'Results & Marks', to: '/results' },
      { icon: Award, label: 'TC & Certificates', to: '/certificates' },
      { icon: Calendar, label: 'Timetable & Routine', to: '/timetable' },
    ]
  },
  {
    title: 'Staff & HR',
    items: [
      { icon: Briefcase, label: 'Faculty & Teachers', to: '/faculty' },
      { icon: UserCheck, label: 'Support Staff', to: '/support-staff' },
      { icon: CreditCard, label: 'Payroll & Salary', to: '/payroll' },
    ]
  },
  {
    title: 'Finance & Operations',
    items: [
      { icon: Receipt, label: 'Fee Collection', to: '/fee-collection' },
      { icon: DollarSign, label: 'Bills & Expenditure', to: '/bills' },
      { icon: TrendingUp, label: 'Financial Reports', to: '/financial-reports' },
      { icon: Package, label: 'Inventory', to: '/inventory' },
    ]
  },
  {
    title: 'Campus Safety',
    items: [
      { icon: Truck, label: 'Transport & Fleet', to: '/transport' },
      { icon: Heart, label: 'Medical & Infirmary', to: '/medical' },
      { icon: Siren, label: 'Emergency Services', to: '/emergency' },
    ]
  },
  {
    title: 'Governance',
    items: [
      { icon: MessageSquare, label: 'Parent Inquiries', to: '/parent-inquiries' },
    ]
  }
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? 'show' : ''}`} onClick={onClose} />
      <nav className={`sidebar ${isOpen ? 'open' : ''}`}>
        {navSections.map((section) => (
          <div key={section.title} className="sidebar-section">
            <div className="sidebar-section-title">{section.title}</div>
            {section.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
                onClick={onClose}
              >
                <item.icon size={15} />
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}

        <div className="sidebar-footer">
          <div style={{ fontSize: 10, color: 'var(--gray-400)', marginBottom: 4 }}>
            Institutional Management Portal
          </div>
          <div style={{ fontSize: 11, color: 'var(--primary)', fontWeight: 600 }}>
            🏫 Board ERP v4.2
          </div>
        </div>
      </nav>
    </>
  );
}
