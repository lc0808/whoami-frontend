import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import { AppRoutes } from "./routes/AppRoutes";
import { ErrorBoundary } from "./components/layout/ErrorBoundary";
import { ConnectionStatus } from "./components/ui/ConnectionStatus";
import { RoomRouter } from "./components/layout/RoomRouter";

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <RoomRouter />
        <AppRoutes />
        <ConnectionStatus />
        <Toaster
          position="top-right"
          richColors
          theme="dark"
          expand
          closeButton
        />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
