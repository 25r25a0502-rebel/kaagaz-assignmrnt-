export interface StudioLocation {
  id: string;
  area: string;
  landmark: string;
  hours: string;
  note: string;
}

export const LOCATIONS: StudioLocation[] = [
  {
    id: 'secunderabad-rathefile',
    area: 'Secunderabad — Rathefile bus stop',
    landmark: 'Rathefile bus stop, Secunderabad',
    hours: 'Pickup time: call to confirm',
    note: 'Pickup timing at this stop changes by day. Call before you come.',
  },
  {
    id: 'uppal-skywalk',
    area: 'Uppal — Skywalk',
    landmark: 'Uppal Skywalk, near the main road',
    hours: 'Pickup time: call to confirm',
    note: 'Pickup timing at this stop changes by day. Call before you come.',
  },
  {
    id: 'gandimisamma',
    area: 'Gandimisamma bus stop',
    landmark: 'Gandimisamma bus stop, Hyderabad',
    hours: 'Pickup time: call to confirm',
    note: 'Pickup timing at this stop changes by day. Call before you come.',
  },
  {
    id: 'idpl',
    area: 'IDPL bus stop',
    landmark: 'IDPL bus stop, Balanagar',
    hours: 'Pickup time: call to confirm',
    note: 'Pickup timing at this stop changes by day. Call before you come.',
  },
  {
    id: 'narayanguda',
    area: 'Narayanguda',
    landmark: 'Narayanguda main road',
    hours: 'Pickup time: call to confirm',
    note: 'Pickup timing at this stop changes by day. Call before you come.',
  },
  {
    id: 'koti',
    area: 'Koti',
    landmark: 'Koti bus stop area',
    hours: 'Pickup time: call to confirm',
    note: 'Pickup timing at this stop changes by day. Call before you come.',
  },
];

export function getLocation(id: string): StudioLocation | undefined {
  return LOCATIONS.find((l) => l.id === id);
}

export const STUDIO = {
  name: 'Kaagaz',
  tagline: 'A handwriting studio in Hyderabad',
  phone: '+91 95155 93460',
  phoneHref: '+919515593460',
  address: 'Hyderabad, Telangana',
};
