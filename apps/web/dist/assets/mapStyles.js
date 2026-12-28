export const JBC_LIGHT_LOGISTICS_STYLE = [];

export const JBC_DARK_DISPATCH_STYLE = [];

export const LEAFLET_DISPATCH_THEMES = {
  light: {
    url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
    bg: '#e5e3df',
    filter: 'none',
  },
  dark: {
    url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
    bg: '#e5e3df',
    filter: 'none',
  },
};

export const LEAFLET_TILE_FALLBACKS = [
  'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
];
