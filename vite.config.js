import {
  mkdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const filmEditsPath = fileURLToPath(
  new URL("./src/data/film-edits.json", import.meta.url)
);

const galleryDataPath = fileURLToPath(
  new URL("./src/data/gallery.js", import.meta.url)
);

const filmsDataPath = fileURLToPath(
  new URL("./src/data/films.js", import.meta.url)
);

const seoEditsPath = fileURLToPath(
  new URL("./src/data/seo-edits.json", import.meta.url)
);

const siteSettingsPath = fileURLToPath(
  new URL("./src/data/site-settings.json", import.meta.url)
);

function filmEditsApi() {
  return {
    name: "film-edits-api",
    configureServer(server) {
      server.middlewares.use("/api/film-edits", (request, response, next) => {
        if (request.method !== "POST") {
          next();
          return;
        }

        let body = "";

        request.setEncoding("utf8");
        request.on("data", (chunk) => {
          body += chunk;
        });

        request.on("end", async () => {
          try {
            const edits = JSON.parse(body);
            await writeFile(
              filmEditsPath,
              `${JSON.stringify(edits, null, 2)}\n`,
              "utf8"
            );

            response.statusCode = 200;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: true }));
          } catch (error) {
            console.error("Не удалось сохранить данные фильмов:", error);
            response.statusCode = 500;
            response.setHeader("Content-Type", "application/json");
            response.end(
              JSON.stringify({
                saved: false,
                message: "Не удалось записать film-edits.json",
              })
            );
          }
        });
      });
    },
  };
}

function galleryPosterUploadApi() {
  return {
    name: "gallery-poster-upload-api",
    configureServer(server) {
      server.middlewares.use("/api/gallery-poster", (request, response, next) => {
        if (request.method !== "POST") {
          next();
          return;
        }

        let body = "";

        request.setEncoding("utf8");
        request.on("data", (chunk) => {
          body += chunk;
        });

        request.on("end", async () => {
          try {
            const { exhibitionId, image } = JSON.parse(body);

            if (!/^[a-z0-9-]+$/i.test(exhibitionId ?? "")) {
              throw new Error("Некорректный идентификатор выставки.");
            }

            const dataUrlPrefix = "data:image/webp;base64,";

            if (typeof image !== "string" || !image.startsWith(dataUrlPrefix)) {
              throw new Error("Нужен WebP-файл изображения.");
            }

            const imageBuffer = Buffer.from(
              image.slice(dataUrlPrefix.length),
              "base64"
            );

            const coverPath = `/images/exhibitions/${exhibitionId}/poster.webp`;
            const outputPath = fileURLToPath(
              new URL(`./public${coverPath}`, import.meta.url)
            );

            await mkdir(dirname(outputPath), { recursive: true });
            await writeFile(outputPath, imageBuffer);

            const gallerySource = await readFile(galleryDataPath, "utf8");
            const idPattern = exhibitionId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const coverPattern = new RegExp(
              `(["']?id["']?\\s*:\\s*["']${idPattern}["'][\\s\\S]*?["']?cover["']?\\s*:\\s*["'])[^"']+(["'])`
            );
            if (!coverPattern.test(gallerySource)) {
              throw new Error("Выставка не найдена в gallery.js.");
            }

            const updatedGallerySource = gallerySource.replace(
              coverPattern,
              `$1${coverPath}$2`
            );

            if (updatedGallerySource !== gallerySource) {
              await writeFile(galleryDataPath, updatedGallerySource, "utf8");
            }

            response.statusCode = 200;
            response.setHeader("Content-Type", "application/json");
            response.end(
              JSON.stringify({
                saved: true,
                cover: `${coverPath}?v=${Date.now()}`,
              })
            );
          } catch (error) {
            console.error("Не удалось сохранить афишу:", error);
            response.statusCode = 500;
            response.setHeader("Content-Type", "application/json");
            response.end(
              JSON.stringify({
                saved: false,
                message: error.message ?? "Не удалось сохранить афишу.",
              })
            );
          }
        });
      });
    },
  };
}

function seoEditsApi() {
  return {
    name: "seo-edits-api",
    configureServer(server) {
      server.middlewares.use("/api/seo-edits", (request, response, next) => {
        if (request.method !== "POST") {
          next();
          return;
        }

        let body = "";
        request.setEncoding("utf8");
        request.on("data", (chunk) => {
          body += chunk;
        });

        request.on("end", async () => {
          try {
            const data = JSON.parse(body);
            await writeFile(seoEditsPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");

            response.statusCode = 200;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: true }));
          } catch (error) {
            console.error("Не удалось сохранить SEO-настройки:", error);
            response.statusCode = 500;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: false }));
          }
        });
      });
    },
  };
}

function galleryExhibitionsApi() {
  return {
    name: "gallery-exhibitions-api",
    configureServer(server) {
      server.middlewares.use("/api/gallery-exhibitions", (request, response, next) => {
        if (request.method !== "POST") {
          next();
          return;
        }

        let body = "";
        request.setEncoding("utf8");
        request.on("data", (chunk) => {
          body += chunk;
        });

        request.on("end", async () => {
          try {
            const exhibitions = JSON.parse(body);

            if (!Array.isArray(exhibitions)) {
              throw new Error("Список выставок имеет неверный формат.");
            }

            const normalizedExhibitions = exhibitions.map((exhibition) => ({
              ...exhibition,
              cover: String(exhibition.cover ?? "").split("?")[0],
            }));

            const source = `const gallery = ${JSON.stringify(normalizedExhibitions, null, 2)};\n\nexport default gallery;\n`;
            await writeFile(galleryDataPath, source, "utf8");

            response.statusCode = 200;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: true }));
          } catch (error) {
            console.error("Не удалось сохранить выставки:", error);
            response.statusCode = 500;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: false }));
          }
        });
      });
    },
  };
}

function galleryMaterialsApi() {
  return {
    name: "gallery-materials-api",
    configureServer(server) {
      server.middlewares.use("/api/gallery-materials", async (request, response, next) => {
        if (request.method !== "POST") {
          next();
          return;
        }

        let body = "";
        request.setEncoding("utf8");
        request.on("data", (chunk) => { body += chunk; });
        request.on("end", async () => {
          try {
            const exhibitions = JSON.parse(body);
            if (!Array.isArray(exhibitions)) throw new Error("Неверный список выставок.");

            const normalized = exhibitions.map((exhibition) => ({
              ...exhibition,
              cover: String(exhibition.cover ?? "").split("?")[0],
              photos: (exhibition.photos ?? []).map((photo) => ({
                ...photo,
                src: String(photo.src ?? "").split("?")[0],
              })),
            }));

            await writeFile(galleryDataPath, `const gallery = ${JSON.stringify(normalized, null, 2)};\n\nexport default gallery;\n`, "utf8");
            response.statusCode = 200;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: true }));
          } catch (error) {
            console.error("Не удалось сохранить фотографии:", error);
            response.statusCode = 500;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: false }));
          }
        });
      });

      server.middlewares.use("/api/gallery-photo", (request, response, next) => {
        if (request.method !== "POST") {
          next();
          return;
        }

        let body = "";
        request.setEncoding("utf8");
        request.on("data", (chunk) => { body += chunk; });
        request.on("end", async () => {
          try {
            const { exhibitionId, photoId, image } = JSON.parse(body);
            const isSafe = /^[a-z0-9-]+$/i;
            const prefix = "data:image/webp;base64,";

            if (!isSafe.test(exhibitionId ?? "") || !isSafe.test(photoId ?? "") || !image?.startsWith(prefix)) {
              throw new Error("Некорректный файл фотографии.");
            }

            const source = Buffer.from(image.slice(prefix.length), "base64");
            const sourcePath = fileURLToPath(
              new URL(`./public/images/exhibitions/${exhibitionId}/photos/${photoId}.webp`, import.meta.url)
            );
            await mkdir(dirname(sourcePath), { recursive: true });
            await writeFile(sourcePath, source);

            response.statusCode = 200;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: true, src: `/images/exhibitions/${exhibitionId}/photos/${photoId}.webp?v=${Date.now()}` }));
          } catch (error) {
            console.error("Не удалось загрузить фотографию:", error);
            response.statusCode = 500;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: false, message: error.message }));
          }
        });
      });
    },
  };
}

function filmsDataApi() {
  return {
    name: "films-data-api",
    configureServer(server) {
      server.middlewares.use("/api/films-data", (request, response, next) => {
        if (request.method !== "POST") {
          next();
          return;
        }

        let body = "";
        request.setEncoding("utf8");
        request.on("data", (chunk) => { body += chunk; });
        request.on("end", async () => {
          try {
            const films = JSON.parse(body);
            if (!Array.isArray(films)) throw new Error("Неверный список видео.");

            await writeFile(filmsDataPath, `const films = ${JSON.stringify(films, null, 2)};\n\nexport default films;\n`, "utf8");
            response.statusCode = 200;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: true }));
          } catch (error) {
            console.error("Не удалось сохранить видео:", error);
            response.statusCode = 500;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: false }));
          }
        });
      });
    },
  };
}

function youtubeMetadataApi() {
  return {
    name: "youtube-metadata-api",
    configureServer(server) {
      server.middlewares.use("/api/youtube-title", async (request, response, next) => {
        if (request.method !== "GET") {
          next();
          return;
        }

        try {
          const requestUrl = new URL(
            request.url ?? "",
            "http://localhost"
          );
          const videoId = requestUrl.searchParams.get("videoId")?.trim();

          if (!/^[A-Za-z0-9_-]{6,}$/.test(videoId ?? "")) {
            throw new Error("Invalid YouTube video ID.");
          }

          const oembedUrl = new URL("https://www.youtube.com/oembed");
          oembedUrl.searchParams.set(
            "url",
            `https://www.youtube.com/watch?v=${videoId}`
          );
          oembedUrl.searchParams.set("format", "json");

          const youtubeResponse = await fetch(oembedUrl);

          if (!youtubeResponse.ok) {
            throw new Error("YouTube metadata is unavailable.");
          }

          const metadata = await youtubeResponse.json();
          response.statusCode = 200;
          response.setHeader("Content-Type", "application/json");
          response.end(JSON.stringify({ title: String(metadata.title ?? "") }));
        } catch (error) {
          response.statusCode = 502;
          response.setHeader("Content-Type", "application/json");
          response.end(
            JSON.stringify({
              title: "",
              message: error.message ?? "Could not load YouTube title.",
            })
          );
        }
      });
    },
  };
}

function filmCategoryCoverApi() {
  return {
    name: "film-category-cover-api",
    configureServer(server) {
      server.middlewares.use("/api/film-category-cover", (request, response, next) => {
        if (request.method !== "POST") {
          next();
          return;
        }

        let body = "";
        request.setEncoding("utf8");
        request.on("data", (chunk) => { body += chunk; });
        request.on("end", async () => {
          try {
            const { category, image } = JSON.parse(body);
            const allowedCategories = new Set(["art", "beyond", "in-focus"]);
            const prefix = "data:image/webp;base64,";

            if (!allowedCategories.has(category) || !image?.startsWith(prefix)) {
              throw new Error("Invalid film category cover.");
            }

            const coverPath = `/images/films/categories/${category}.webp`;
            const outputPath = fileURLToPath(
              new URL(`./public${coverPath}`, import.meta.url)
            );

            await mkdir(dirname(outputPath), { recursive: true });
            await writeFile(outputPath, Buffer.from(image.slice(prefix.length), "base64"));

            response.statusCode = 200;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: true, cover: `${coverPath}?v=${Date.now()}` }));
          } catch (error) {
            response.statusCode = 500;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: false, message: error.message }));
          }
        });
      });
    },
  };
}

function siteSettingsApi() {
  return {
    name: "site-settings-api",
    configureServer(server) {
      server.middlewares.use("/api/site-settings", (request, response, next) => {
        if (request.method !== "POST") {
          next();
          return;
        }

        let body = "";
        request.setEncoding("utf8");
        request.on("data", (chunk) => { body += chunk; });
        request.on("end", async () => {
          try {
            const settings = JSON.parse(body);
            await writeFile(siteSettingsPath, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
            response.statusCode = 200;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: true }));
          } catch (error) {
            console.error("Could not save site settings:", error);
            response.statusCode = 500;
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify({ saved: false }));
          }
        });
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    filmEditsApi(),
    galleryPosterUploadApi(),
    seoEditsApi(),
    galleryExhibitionsApi(),
    galleryMaterialsApi(),
    filmsDataApi(),
    youtubeMetadataApi(),
    filmCategoryCoverApi(),
    siteSettingsApi(),
  ],
});
