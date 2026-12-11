import Builder from "./pages/Builder"
import KitchenSink from "./pages/KitchenSink"

function App() {
  // TEMPORARY route: remove with pages/KitchenSink.tsx.
  if (window.location.pathname.replace(/\/$/, "") === "/kitchen-sink") return <KitchenSink />

  return <Builder />
}

export default App
