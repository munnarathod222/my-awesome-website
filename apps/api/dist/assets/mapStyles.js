export const JBC_LIGHT_LOGISTICS_STYLE = [
  // Mute retail, dining, and tourist POIs so your 16 custom pins stand out
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.school', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },

  // Clean neutral canvas
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#f1f5f9' }] },
  // Highlight Industrial Estates / Man-made hubs
  { featureType: 'landscape.man_made', elementType: 'geometry.fill', stylers: [{ color: '#e2e8f0' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry.stroke', stylers: [{ color: '#cbd5e1' }, { weight: 1 }] },

  // Boost National Highways (NH-65, NH-44, NH-50) & ORR
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#f59e0b' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#b45309' }, { weight: 1.5 }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#1e293b' }] },

  // Clear Arterial & State Highways
  { featureType: 'road.arterial', elementType: 'geometry.fill', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road.arterial', elementType: 'geometry.stroke', stylers: [{ color: '#94a3b8' }, { weight: 1 }] },

  // Crisp State Borders (Telangana / Karnataka / Maharashtra)
  { featureType: 'administrative.province', elementType: 'geometry.stroke', stylers: [{ color: '#475569' }, { weight: 1.8 }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#0f172a' }] }
];

export const JBC_DARK_DISPATCH_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#0f172a' }] }, // Matches JBC dark sidebar
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0f172a' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },

  // Mute retail, dining, and tourist POIs
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.school', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },

  // Highlight Industrial Areas in Night Mode
  { featureType: 'landscape.man_made', elementType: 'geometry.fill', stylers: [{ color: '#1e293b' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry.stroke', stylers: [{ color: '#334155' }, { weight: 1 }] },

  // High-contrast Amber/Gold National Highways (NH-65, NH-44, NH-50, ORR)
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#d97706' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#fbbf24' }, { weight: 1.2 }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#fef3c7' }] },

  // Arterial & Local Roads
  { featureType: 'road.arterial', elementType: 'geometry.fill', stylers: [{ color: '#1e293b' }] },
  { featureType: 'road.arterial', elementType: 'geometry.stroke', stylers: [{ color: '#475569' }, { weight: 1 }] },
  { featureType: 'road.local', elementType: 'geometry', stylers: [{ color: '#162032' }] },

  // Water & State Borders
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#020617' }] },
  { featureType: 'administrative.province', elementType: 'geometry.stroke', stylers: [{ color: '#64748b' }, { weight: 1.8 }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#e2e8f0' }] }
];

export const LEAFLET_DISPATCH_THEMES = {
  light: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    bg: '#f1f5f9',
    filter: 'none',
  },
  dark: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    bg: '#0f172a',
    filter: 'invert(100%) hue-rotate(180deg) brightness(92%) contrast(94%) saturate(0.8)',
  },
};

export const LEAFLET_TILE_FALLBACKS = [
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
];
