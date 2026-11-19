import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth";
import { AppShell } from "./components/AppShell";
import { GuestRoute, ProtectedRoute } from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MenuMaker from "./pages/MenuMaker";
import MenuPreview from "./pages/MenuPreview";
import NotFound from "./pages/NotFound";
import Onboarding from "./pages/Onboarding";
import Settings from "./pages/Settings";
import Share from "./pages/Share";
import Signup from "./pages/Signup";
import ThemeGallery from "./pages/ThemeGallery";
import ThemeStudio from "./pages/ThemeStudio";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/onboarding" element={<Onboarding />} />
            <Route element={<AppShell />}>
              <Route path="/home" element={<Home />} />
              <Route path="/menu" element={<MenuMaker />} />
              <Route path="/preview" element={<MenuPreview />} />
              <Route path="/themes" element={<ThemeGallery />} />
              <Route path="/themes/studio" element={<ThemeStudio />} />
              <Route path="/share" element={<Share />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
