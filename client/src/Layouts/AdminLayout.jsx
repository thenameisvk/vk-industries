import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import AdminHeader from '../components/AdminHeader';
import DraggableCalculator from '../components/DraggableCalculator';
import '../styles/admin/AdminV2.css';

export default function AdminLayout({ title }) {
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  return (
    <div className="admin-layout payback-admin-shell">
      <AdminHeader />
      <main className="payback-admin-main">
        <Outlet />
      </main>
      <DraggableCalculator />
    </div>
  );
}
