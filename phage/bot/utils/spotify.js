import SpotifyWebApi from 'spotify-web-api-node';

const spotify = new SpotifyWebApi({
  clientId: process.env.SPOTIFY_CLIENT_ID,
  clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
});

let tokenExpiry = 0;

async function ensureToken() {
  if (Date.now() < tokenExpiry) return;
  const data = await spotify.clientCredentialsGrant();
  spotify.setAccessToken(data.body.access_token);
  tokenExpiry = Date.now() + (data.body.expires_in - 60) * 1000;
}

/**
 * Search Spotify by query string and return track metadata.
 * Falls back gracefully if Spotify credentials are not set.
 */
export async function resolveSpotify(query) {
  if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_CLIENT_SECRET) {
    return null; // No Spotify credentials — caller will search SoundCloud directly
  }

  try {
    await ensureToken();
    const results = await spotify.searchTracks(query, { limit: 1 });
    const track = results.body.tracks?.items?.[0];
    if (!track) return null;

    return {
      title: track.name,
      artist: track.artists.map(a => a.name).join(', '),
      album: track.album.name,
      albumArt: track.album.images[0]?.url ?? null,
      duration: track.duration_ms,
      spotifyUrl: track.external_urls.spotify,
      // This is what we'll search SoundCloud/YouTube for
      searchQuery: `${track.name} ${track.artists[0].name}`,
    };
  } catch (err) {
    console.warn('[Spotify] Metadata fetch failed:', err.message);
    return null;
  }
}
