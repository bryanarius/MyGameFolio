// The sign-in cover wall's stand-in: the trending list as it was on 1 Jan 2027,
// used when the live one can't be loaded (the server is asleep, down, or not
// running locally). 20 games, one for each spot on the wall, so the wall is
// full and no game repeats. The covers come from IGDB's image server, which is
// separate from our API, so they load even when the API doesn't. The list
// going stale doesn't matter: it's only ever a backdrop.

const cover = (imageId: string) => `https://images.igdb.com/igdb/image/upload/t_cover_big/${imageId}.jpg`

export const wallFallback: { igdbId: number; title: string; coverUrl: string }[] = [
  { igdbId: 52189, title: 'Grand Theft Auto VI', coverUrl: cover('cocv1v') },
  { igdbId: 347668, title: 'Resident Evil Requiem', coverUrl: cover('cobmj0') },
  { igdbId: 104967, title: 'Valheim', coverUrl: cover('cocygu') },
  { igdbId: 151665, title: 'Palworld', coverUrl: cover('co7n02') },
  { igdbId: 125642, title: 'Path of Exile 2', coverUrl: cover('codxst') },
  { igdbId: 141114, title: '007 First Light', coverUrl: cover('coaoiz') },
  { igdbId: 134612, title: 'Pragmata', coverUrl: cover('cobxnx') },
  { igdbId: 125633, title: 'Crimson Desert Enhanced', coverUrl: cover('cocyjx') },
  { igdbId: 405460, title: 'The Legend of Zelda: Ocarina of Time', coverUrl: cover('cocv5r') },
  { igdbId: 348330, title: 'Forza Horizon 6', coverUrl: cover('cobc5n') },
  { igdbId: 314265, title: 'Reanimal', coverUrl: cover('coc21i') },
  { igdbId: 113360, title: 'Hytale', coverUrl: cover('cobc4t') },
  { igdbId: 405028, title: 'Meccha Chameleon', coverUrl: cover('coc7cr') },
  { igdbId: 248643, title: 'Enshrouded', coverUrl: cover('cod12a') },
  { igdbId: 308535, title: 'NTE: Neverness to Everness', coverUrl: cover('coe1cs') },
  { igdbId: 403310, title: 'Call of Duty: Modern Warfare 4', coverUrl: cover('coc4mu') },
  { igdbId: 194558, title: 'Arknights: Endfield', coverUrl: cover('coe34r') },
  { igdbId: 305157, title: 'Mixtape', coverUrl: cover('coc2wi') },
  { igdbId: 250630, title: 'Marathon', coverUrl: cover('codwbh') },
  { igdbId: 282831, title: 'The Blood of Dawnwalker', coverUrl: cover('cob7ym') },
]
