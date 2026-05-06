import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Subscribe from "./pages/Subscribe";
import Search from "./pages/Search";
import Create from "./pages/Create";
import Library from "./pages/Library";
import Profile from "./pages/Profile";
import Install from "./pages/Install";
import ClientDetails from "./pages/ClientDetails";
import History from "./pages/History";
import Subscriptions from "./pages/Subscriptions";
import ChannelPage from "./pages/ChannelPage";
import SystemReport from "./pages/SystemReport";
import PendingApproval from "./pages/PendingApproval";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import VideoNotification from "./components/VideoNotification";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <VideoNotification />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/assinar" element={<Subscribe />} />
          <Route path="/pending-approval" element={<PendingApproval />} />
          <Route path="/search" element={<Search />} />
          <Route path="/create" element={<Create />} />
          <Route path="/library" element={<Library />} />
          <Route path="/history" element={<History />} />
          <Route path="/subscriptions" element={<Subscriptions />} />
          <Route path="/channel/:channelId" element={<ChannelPage />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/install" element={<Install />} />
          <Route path="/client/:clientId" element={<ClientDetails />} />
          <Route path="/system-report" element={<SystemReport />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
