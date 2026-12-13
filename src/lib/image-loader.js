// Unsplash images are resized and format-negotiated by Unsplash's own CDN;
// local art is pre-optimised WebP (scripts/prepare-art.mjs), served as-is.
export default function imageLoader({ src, width, quality }) {
  if (src.startsWith("https://images.unsplash.com")) {
    const url = new URL(src);
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", String(quality || 72));
    url.searchParams.set("auto", "format");
    return url.toString();
  }
  return `${src}?w=${width}`;
}
