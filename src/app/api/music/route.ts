import { siteContent } from "@/lib/entries";
import { unstable_cache } from "next/cache";
type Song = {
  name: string;
  artists: { name: string }[];
  album: { images: { url: string }[] };
  external_urls: { spotify: string };
};
const track = unstable_cache(
  async () => {
    const {
      SPOTIFY_CLIENT_ID: id,
      SPOTIFY_CLIENT_SECRET: secret,
      SPOTIFY_REFRESH_TOKEN: refresh_token,
    } = process.env;
    if (!id || !secret || !refresh_token) return null;
    const token = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization:
          "Basic " + Buffer.from(id + ":" + secret).toString("base64"),
      },
      body: new URLSearchParams({ refresh_token, grant_type: "refresh_token" }),
      signal: AbortSignal.timeout(4000),
    });
    if (!token.ok) return null;
    const headers = {
      Authorization: "Bearer " + (await token.json()).access_token,
    };
    for (const endpoint of ["currently-playing", "recently-played?limit=1"]) {
      const res = await fetch(
        "https://api.spotify.com/v1/me/player/" + endpoint,
        { headers, signal: AbortSignal.timeout(3500) },
      );
      if (res.status === 429) return null;
      if (res.status !== 200) continue;
      const d = await res.json(),
        song: Song = d.is_playing ? d.item : d.items?.[0]?.track;
      if (song?.album)
        return {
          status: d.is_playing ? "Now playing" : "Last played",
          title: song.name,
          artist: song.artists.map((a) => a.name).join(", "),
          image: song.album.images[0]?.url,
          url: song.external_urls.spotify,
        };
    }
    return null;
  },
  ["spotify-nzwn"],
  { revalidate: 45 },
);
export async function GET() {
  const settings = (await siteContent()).find((d) => d.kind === "integration");
  const song =
    settings?.spotify === false ? null : await track().catch(() => null);
  return Response.json(
    song || {
      status: "Player offline",
      title: settings?.track,
      artist: settings?.artist,
      image: settings?.image,
      url: settings?.link,
    },
  );
}
