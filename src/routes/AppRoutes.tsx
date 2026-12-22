import { Routes, Route, Navigate } from "react-router-dom";
import { Home } from "../pages/Home";
import { CreateRoom } from "../pages/CreateRoom";
import { JoinRoom } from "../pages/JoinRoom";
import { Lobby } from "../pages/Lobby";
import { Game } from "../pages/Game";
import { NotFound } from "../pages/NotFound";

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Home />}
      />
      <Route
        path="/create"
        element={<CreateRoom />}
      />
      <Route
        path="/join"
        element={<JoinRoom />}
      />

      <Route path="/lobby/:roomId" element={<Lobby />} />
      <Route path="/game/:roomId" element={<Game />} />

      <Route path="/404" element={<NotFound />} />
      <Route path="*" element={<Navigate to="/404" />} />
    </Routes>
  );
}
