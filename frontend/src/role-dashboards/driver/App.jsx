
import React from "react";
import { Routes, Route } from "react-router-dom";

import "./index.css";

import Layout from "./components/Layout";
import DriverCockpit from "./pages/DriverCockpit";
import TripEnd from "./pages/TripEnd";
import RouteWaypoints from "./pages/RouteWaypoints";
import StudentRoster from "./pages/StudentRoster";
import FleetProximity from "./pages/FleetProximity";
import Breakdown from "./pages/Breakdown";
import FuelExpense from "./pages/FuelExpense";
import Incidents from "./pages/Incidents";
import EmergencyHotlines from "./pages/EmergencyHotlines";
import EmergencyAssistance from "./pages/EmergencyAssistance";
import CreateRoute from "./pages/CreateRoute";
import MyRoutes from "./pages/MyRoutes";
import Settings from "./pages/Settings";

export default function App() {
  return (
    <Layout>
      <Routes>
        {/* Main Driver Dashboard */}
        <Route index element={<DriverCockpit />} />

        {/* Trip Management */}
        <Route
          path="trip-end/:tripId"
          element={<TripEnd />}
        />

        {/* Transport Management */}
        <Route
          path="route-waypoints"
          element={<RouteWaypoints />}
        />

        <Route
          path="create-route"
          element={<CreateRoute />}
        />

        <Route
          path="create-route/:id"
          element={<CreateRoute />}
        />

        <Route
          path="my-routes"
          element={<MyRoutes />}
        />

        <Route
          path="student-roster"
          element={<StudentRoster />}
        />

        <Route
          path="fleet-proximity"
          element={<FleetProximity />}
        />

        {/* Vehicle Management */}
        <Route
          path="breakdown"
          element={<Breakdown />}
        />

        <Route
          path="fuel-expense"
          element={<FuelExpense />}
        />

        {/* Safety and Emergency */}
        <Route
          path="incidents"
          element={<Incidents />}
        />

        <Route
          path="emergency-hotlines"
          element={<EmergencyHotlines />}
        />

        <Route
          path="emergency-assistance"
          element={<EmergencyAssistance />}
        />

        <Route
          path="settings"
          element={<Settings />}
        />

        {/* Fallback */}
        <Route
          path="*"
          element={<DriverCockpit />}
        />
      </Routes>
    </Layout>
  );
}
