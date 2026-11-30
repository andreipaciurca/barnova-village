import { MAP_BOUNDARY, MAP_ROADS_MAJOR, MAP_ROADS_MINOR } from '@/lib/map-data';

// Positions are real coordinates (OpenStreetMap), drawn to scale: 1 degree of latitude = 111 km,
// 1 degree of longitude = 75.6 km at this latitude. No external requests.
interface Village { name: string; lat: number; lon: number; note?: string; joke?: string; seat?: boolean; labelLeft?: boolean; labelAbove?: boolean }

const VILLAGES: Village[] = [
  { name: 'Bârnova', lat: 47.0819, lon: 27.6212, seat: true, note: 'Reședința comunei. Aici se află Mănăstirea Bârnova.' },
  { name: 'Cercu', lat: 47.0819, lon: 27.609, labelAbove: true },
  { name: 'Păun', lat: 47.094, lon: 27.6782, labelLeft: true, note: 'Aici se desparte DJ248D de DN24, drumul spre Vaslui.' },
  { name: 'Pietrăria', lat: 47.0866, lon: 27.638, note: 'Aici se află Mănăstirea „Piatra Sfântă”.' },
  { name: 'Todirel', lat: 47.0676, lon: 27.6118 },
  { name: 'Vișan', lat: 47.1132, lon: 27.6091, joke: 'Aici zvonurile ajung mai repede decât asfaltul. Întrebați la primărie și cereți documentele publice.' },
];

const VB = { x: -170, y: -120, w: 900, h: 1140 };
const LON0 = 27.595;
const LAT1 = 47.12;
const PX_LON = 8000;
const PX_LAT = PX_LON / 0.681;
const x = (lon: number) => Math.round((lon - LON0) * PX_LON);
const y = (lat: number) => Math.round((LAT1 - lat) * PX_LAT);

const summary = `Schemă a comunei Bârnova, cu cele ${VILLAGES.length} sate: ${VILLAGES.map((v) => v.name).join(', ')}.`;

/** `sarcastic` adds the tongue-in-cheek lines; they are jokes and never claim facts about anyone. */
export function VillageMap({ sarcastic = false }: { sarcastic?: boolean }) {
  return (
    <div className="map-block">
      <figure className="map">
        <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} role="img" aria-label={summary}>
          <defs>
            <pattern id="grila" width="106" height="106" patternUnits="userSpaceOnUse">
              <path d="M106 0H0V106" fill="none" stroke="var(--line)" strokeWidth="1" opacity="0.6" />
            </pattern>
          </defs>
          <rect x={VB.x} y={VB.y} width={VB.w} height={VB.h} fill="var(--surface)" />
          <rect x={VB.x} y={VB.y} width={VB.w} height={VB.h} fill="url(#grila)" />
          <path d={MAP_BOUNDARY} fill="var(--tint)" stroke="var(--primary)" strokeWidth="3" strokeDasharray="12 8" strokeLinejoin="round" />
          <path d={MAP_ROADS_MINOR} fill="none" stroke="var(--muted)" strokeWidth="2" opacity="0.55" strokeLinecap="round" strokeLinejoin="round" />
          <path d={MAP_ROADS_MAJOR} fill="none" stroke="var(--accent-road, #e0a800)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d={MAP_ROADS_MAJOR} fill="none" stroke="var(--ink)" strokeWidth="1" opacity="0.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* 1 km scale bar */}
          <g transform={`translate(-130 ${VB.y + VB.h - 40})`}>
            <path d={`M0 0H${Math.round(PX_LON / 75.6 * 1)}M0 -6V6M${Math.round(PX_LON / 75.6)} -6V6`} stroke="var(--ink)" strokeWidth="2" fill="none" />
            <text x={Math.round(PX_LON / 75.6) + 10} y="5" fill="var(--ink)" fontSize="18">1 km</text>
          </g>
          {VILLAGES.map((v) => {
            const cx = x(v.lon);
            const cy = y(v.lat);
            const left = v.labelLeft === true;
            const above = v.labelAbove === true;
            return (
              <g key={v.name}>
                {v.seat && <circle cx={cx} cy={cy} r="22" fill="var(--tint)" stroke="var(--primary)" strokeWidth="2" />}
                <circle cx={cx} cy={cy} r={v.seat ? 11 : 8} fill={v.seat ? 'var(--primary)' : 'var(--surface)'} stroke="var(--primary)" strokeWidth="3" />
                <text
                  x={above ? cx : cx + (left ? -18 : 18)}
                  y={above ? cy - 18 : cy + 6}
                  textAnchor={above ? 'middle' : left ? 'end' : 'start'}
                  fill="var(--ink)"
                  fontSize={v.seat ? 26 : 22}
                  fontWeight={v.seat ? 700 : 600}
                  stroke="var(--surface)"
                  strokeWidth="5"
                  paintOrder="stroke"
                >
                  {v.name}
                </text>
              </g>
            );
          })}
          <g transform="translate(670 -60)" fill="var(--ink)" textAnchor="middle">
            <path d="M0 -26L9 0H-9Z" />
            <text y="26" fontSize="18" fontWeight="600">N</text>
          </g>
        </svg>
        <figcaption>
          Poziții după OpenStreetMap, desenate la scară. Linia punctată este limita comunei; liniile groase sunt drumurile principale.{' '}
          <a href="https://www.openstreetmap.org/?mlat=47.0819&mlon=27.6212#map=13/47.0819/27.6212" target="_blank" rel="noopener noreferrer">Deschide harta completă</a>.
        </figcaption>
      </figure>
      <ul className="villages">
        {VILLAGES.map((v) => (
          <li key={v.name}>
            <strong>{v.name}</strong>
            {v.note && <span>{v.note}</span>}
            {sarcastic && v.joke && <span>{v.joke}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
