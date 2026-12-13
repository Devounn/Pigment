export interface SamplePair {
  id: string;
  frame: string;
  title: string;
  note: string;
  beforeSrc: string;
  afterSrc: string;
}

export const SAMPLES: SamplePair[] = [
  {
    id: 'window',
    frame: '01',
    title: 'Holiday Window',
    note: 'Multi-color display, warm highlights',
    beforeSrc: '/samples/window-before.jpg',
    afterSrc: '/samples/window-after.jpg',
  },
  {
    id: 'portrait',
    frame: '02',
    title: 'Kitchen Portrait',
    note: 'Natural skin tones, indoor light',
    beforeSrc: '/samples/portrait-before.jpg',
    afterSrc: '/samples/portrait-after.jpg',
  },
  {
    id: 'kite',
    frame: '03',
    title: 'Star Kite',
    note: 'Open sky, daylight foliage',
    beforeSrc: '/samples/kite-before.jpg',
    afterSrc: '/samples/kite-after.jpg',
  },
];
