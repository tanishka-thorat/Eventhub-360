import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import EmployeeForm from "./pages/EmployeeForm";
import EmployeeList from "./pages/EmployeeList";
import EmployeeProfile from "./pages/EmployeeProfile";
import ProtectedRoute from "./components/ProtectedRoute";
import LeaveApplyForm from "./components/LeaveApplyForm";
import LeaveApprovalDashboard from "./pages/LeaveApprovalDashboard";

// New modules
import Layout from "./components/Layout";
import AuditLogs from "./pages/AuditLogs";
import NotificationsList from "./pages/NotificationsList";
import AssetDashboard from "./pages/AssetDashboard";
import AssetList from "./pages/AssetList";
import AssetForm from "./pages/AssetForm";
import AssetDetails from "./pages/AssetDetails";
import AssetAssign from "./pages/AssetAssign";
import AssetReturn from "./pages/AssetReturn";
import WeddingList from "./pages/WeddingList";
import CreateWedding from "./pages/CreateWedding";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        
        {/* Protected Routes - Only accessible if authenticated */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<EmployeeProfile />} />
            <Route path="/employees" element={<EmployeeList />} />
            <Route path="/employees/new" element={<EmployeeForm />} />
            <Route path="/employees/edit/:id" element={<EmployeeForm />} />
            <Route path="/apply-leave" element={<LeaveApplyForm />} />
            <Route path="/leave-approval" element={<LeaveApprovalDashboard />} />
            
            {/* Asset Allocation & Tracking */}
            <Route path="/assets/dashboard" element={<AssetDashboard />} />
            <Route path="/assets" element={<AssetList />} />
            <Route path="/assets/new" element={<AssetForm />} />
            <Route path="/assets/:id/edit" element={<AssetForm />} />
            <Route path="/assets/:id" element={<AssetDetails />} />
            <Route path="/assets/assign" element={<AssetAssign />} />
            <Route path="/assets/return" element={<AssetReturn />} />

            {/* Wedding Management */}
            <Route path="/weddings" element={<WeddingList />} />
            <Route path="/weddings/create" element={<CreateWedding />} />

            {/* Audit Trail & Notifications */}
            <Route path="/audit-logs" element={<AuditLogs />} />
            <Route path="/notifications" element={<NotificationsList />} />
          </Route>
        </Route>

        {/* Fallback for unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;