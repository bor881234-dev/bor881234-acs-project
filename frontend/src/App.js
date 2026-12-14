import "@/App.css";
import "leaflet/dist/leaflet.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import Layout from "@/components/Layout";
import ProtectedRoute from "@/components/ProtectedRoute";
import Home from "@/pages/Home";
import Search from "@/pages/Search";
import ListingDetail from "@/pages/ListingDetail";
import BookingConfirmation from "@/pages/BookingConfirmation";
import MyBookings from "@/pages/MyBookings";
import OwnerDashboard from "@/pages/OwnerDashboard";
import ListingEditor from "@/pages/ListingEditor";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import Profile from "@/pages/Profile";
import NotFound from "@/pages/NotFound";

const guard = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/iskanje" element={<Search />} />
            <Route path="/parkirisce/:id" element={<ListingDetail />} />
            <Route path="/prijava" element={<Login />} />
            <Route path="/registracija" element={<Register />} />
            <Route path="/pozabljeno-geslo" element={<ForgotPassword />} />
            <Route path="/ponastavi-geslo" element={<ResetPassword />} />
            <Route path="/rezervacije" element={guard(<MyBookings />)} />
            <Route path="/rezervacije/:id/potrditev" element={guard(<BookingConfirmation />)} />
            <Route path="/lastnik" element={guard(<OwnerDashboard />)} />
            <Route path="/lastnik/novo" element={guard(<ListingEditor />)} />
            <Route path="/lastnik/uredi/:id" element={guard(<ListingEditor />)} />
            <Route path="/profil" element={guard(<Profile />)} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </AuthProvider>
  );
}

export default App;
