import { BrowserRouter, Routes, Route } from "react-router-dom";

import Layout from "./components/layout/Layout";

import Home from "./pages/Home";
import Gallery from "./pages/Gallery";
import Exhibition from "./pages/Exhibition";
import Video from "./pages/Video";
import FilmCategory from "./pages/FilmCategory";
import Cooperation from "./pages/Cooperation";
import NotFound from "./pages/NotFound";
import GalleryManager from "./manager/pages/GalleryManager";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route
            path="/"
            element={<Home />}
          />

          <Route
            path="/gallery"
            element={<Gallery />}
          />

          <Route
            path="/gallery/:exhibitionId"
            element={<Exhibition />}
          />

          <Route
            path="/video"
            element={<Video />}
          />

          <Route
            path="/video/:category"
            element={<FilmCategory />}
          />

          <Route
            path="/cooperation"
            element={<Cooperation />}
          />
        </Route>

        <Route
          path="/manager/gallery"
          element={<GalleryManager />}
        />

        <Route
          path="*"
          element={<NotFound />}
        />
      </Routes>
    </BrowserRouter>
  );
}
