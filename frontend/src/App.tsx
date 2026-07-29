import { Navigate, Route, Routes } from "react-router-dom";
import { AdminPage } from "./pages/AdminPage";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { MainLayout } from "./layouts/MainLayout";
import { BuyerDashboardPage } from "./pages/BuyerDashboardPage";
import { CreatorDashboardPage } from "./pages/CreatorDashboardPage";
import { CreatorProfilePage } from "./pages/CreatorProfilePage";
import { EditSkillPage } from "./pages/EditSkillPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { NewSkillRequestPage } from "./pages/NewSkillRequestPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegisterPage } from "./pages/RegisterPage";
import { SkillDetailPage } from "./pages/SkillDetailPage";
import { SkillRequestDetailPage } from "./pages/SkillRequestDetailPage";
import { SkillRequestsPage } from "./pages/SkillRequestsPage";
import { UploadSkillPage } from "./pages/UploadSkillPage";
import { WalletPage } from "./pages/WalletPage";

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="/skills/:id" element={<SkillDetailPage />} />
        <Route
          path="/skills/new"
          element={
            <ProtectedRoute>
              <UploadSkillPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/skills/:id/edit"
          element={
            <ProtectedRoute>
              <EditSkillPage />
            </ProtectedRoute>
          }
        />

        <Route path="/creators/:username" element={<CreatorProfilePage />} />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/wallet"
          element={
            <ProtectedRoute>
              <WalletPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/creator"
          element={
            <ProtectedRoute>
              <CreatorDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/buyer"
          element={
            <ProtectedRoute>
              <BuyerDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path="/requests" element={<SkillRequestsPage />} />
        <Route
          path="/requests/new"
          element={
            <ProtectedRoute>
              <NewSkillRequestPage />
            </ProtectedRoute>
          }
        />
        <Route path="/requests/:id" element={<SkillRequestDetailPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
