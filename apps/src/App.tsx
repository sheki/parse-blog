import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import HomePage from "@/pages/Home";
import CoffeeApp from "@/pages/CoffeeApp";
import BusApp from "@/pages/BusApp";
import StretchesApp from "@/pages/StretchesApp";
import FloorPlanApp from "@/pages/FloorPlanApp";
import FeelGoodApp from "@/pages/FeelGoodApp";
import NotFound from "@/pages/NotFound";

const App = () => (
  <TooltipProvider>
    <Router basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/feel-good" element={<FeelGoodApp />} />
        <Route path="/coffee" element={<CoffeeApp />} />
        <Route path="/bus" element={<BusApp />} />
        <Route path="/stretches" element={<StretchesApp />} />
        <Route path="/floor-plan" element={<FloorPlanApp />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  </TooltipProvider>
);

export default App;
